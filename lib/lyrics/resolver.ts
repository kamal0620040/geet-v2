import { z } from "zod";
import { getLyrics } from "@/lib/jiosaavn";
import {
  artistMatches,
  cleanTitle,
  finalizeLines,
  mergeSyllables,
  parseLrc,
  parsePlainLyrics,
  titleMatches,
} from "@/lib/lyrics/normalize";
import {
  lrclibSearchSchema,
  lrclibTrackSchema,
  lyricsPlusResponseSchema,
  type LrclibTrack,
  type LyricsPlusResponse,
} from "@/lib/lyrics/schemas";
import {
  LyricLine,
  LyricsResult,
  LyricsQuerySong,
  SyncedLyrics,
} from "@/lib/lyrics/types";

const TIMEOUT_MS = 6000;
const LRCLIB_HEADERS = {
  "Lrclib-Client": "Geet/1.0.0 (https://geet.vercel.app)",
};

const fetchJson = async <T>(
  url: string,
  schema: z.ZodType<T>,
  headers?: Record<string, string>,
): Promise<T | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers,
      cache: "no-store",
    });
    if (!response.ok) return null;
    const parsed = schema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const primaryArtists = (song: LyricsQuerySong): string[] =>
  song.artists.map((artist) => artist.trim()).filter(Boolean);

/* ---------------- LyricsPlus (Apple Music TTML via lrc.red) ---------------- */

const fetchLyricsPlusVariant = async (
  song: LyricsQuerySong,
  artist: string,
): Promise<SyncedLyrics | null> => {
  const title = cleanTitle(song.name);
  if (!title) return null;
  const params = new URLSearchParams({
    title,
    artist,
    duration: String(Math.round(song.duration * 1000)),
  });
  const data = await fetchJson<LyricsPlusResponse>(
    `https://lyricsplus.binimum.org/v2/lyrics/get?${params.toString()}`,
    lyricsPlusResponseSchema,
  );
  if (
    !data?.lyrics?.length ||
    (data.type !== "Word" && data.type !== "Line")
  ) {
    return null;
  }

  // verify this is actually the same song before showing it
  const metaTitle = data.metadata?.title ?? "";
  const metaArtist = data.metadata?.artist ?? "";
  if (metaTitle && !titleMatches(song.name, metaTitle)) return null;
  if (metaArtist && !artistMatches(primaryArtists(song), metaArtist)) {
    return null;
  }

  const singers = new Set(
    data.lyrics
      .map((line) => line.element?.singer)
      .filter((singer): singer is string => Boolean(singer)),
  );
  const primarySinger = data.lyrics.find(
    (line) => line.element?.singer,
  )?.element?.singer;

  const lines: LyricLine[] = data.lyrics
    .filter((line) => Boolean(line.text?.trim()))
    .map((line) => {
      const text = (line.text ?? "")
        .trim()
        .replace(/\)(?=[A-Za-z])/g, ") ")
        .replace(/([.!?])(?=[A-Z])/g, "$1 ");
      const backgroundText = (
        line.backgroundText ??
        line.background ??
        ""
      ).trim();
      const lyricLine: LyricLine = {
        id: "",
        text,
        startMs: line.time,
        endMs: line.time + (line.duration ?? 0),
        words: line.syllabus?.length
          ? mergeSyllables(
              line.syllabus.map((syllable) => ({
                text: syllable.text,
                startMs: syllable.time,
                endMs: syllable.time + (syllable.duration ?? 0),
              })),
            )
          : [],
        oppositeTurn:
          singers.size > 1 &&
          Boolean(line.element?.singer) &&
          line.element?.singer !== primarySinger,
      };
      if (backgroundText) lyricLine.backgroundText = backgroundText;
      return lyricLine;
    });
  if (lines.length === 0) return null;

  // sanity: lyrics must roughly fit inside the song
  const lastEnd = Math.max(...lines.map((line) => line.endMs));
  if (song.duration > 0 && lastEnd > (song.duration + 15) * 1000) {
    return null;
  }

  const wordSynced =
    data.type === "Word" && lines.some((line) => line.words.length > 1);
  return {
    tier: wordSynced ? "word" : "line",
    lines: finalizeLines(lines, song.duration * 1000),
    source: `Lyrics: ${data.metadata?.source ?? "Apple Music"} via LyricsPlus`,
    songwriters: data.metadata?.songWriters?.join(", ") || undefined,
  };
};

/**
 * The same song can resolve to word-synced or line-synced lyrics depending
 * on which credited artist is queried (e.g. Kesariya: Pritam -> line/Deezer,
 * Arijit Singh -> word/Apple), so try each primary artist and keep the best.
 */
const fetchLyricsPlus = async (
  song: LyricsQuerySong,
): Promise<SyncedLyrics | null> => {
  const artists = primaryArtists(song).slice(0, 3);
  if (artists.length === 0) return null;
  const variants = await Promise.all(
    artists.map((artist) =>
      fetchLyricsPlusVariant(song, artist).catch(() => null),
    ),
  );
  return (
    variants.sort((a, b) => {
      const rank = (result: SyncedLyrics | null) =>
        result === null ? 0 : result.tier === "word" ? 2 : 1;
      return rank(b) - rank(a) || (b?.lines.length ?? 0) - (a?.lines.length ?? 0);
    })[0] ?? null
  );
};

/* ---------------- LRCLib ---------------- */

const lrclibToLyrics = (
  song: LyricsQuerySong,
  track: LrclibTrack | null,
): SyncedLyrics | null => {
  if (!track?.syncedLyrics) return null;
  if (track.trackName && !titleMatches(song.name, track.trackName)) return null;
  if (!artistMatches(primaryArtists(song), track.artistName ?? "")) return null;
  if (
    track.duration &&
    song.duration &&
    Math.abs(track.duration - song.duration) > 8
  ) {
    return null;
  }
  const lines = parseLrc(track.syncedLyrics);
  if (lines.length === 0) return null;
  return { tier: "line", lines, source: "Lyrics: LRCLib" };
};

const fetchLrclib = async (
  song: LyricsQuerySong,
): Promise<SyncedLyrics | null> => {
  const artists = primaryArtists(song);
  if (artists.length === 0) return null;
  const title = cleanTitle(song.name);
  if (!title) return null;
  const artist = artists[0];
  const exactParams = new URLSearchParams({
    track_name: title,
    artist_name: artist,
    duration: String(Math.round(song.duration)),
  });
  const exact = await fetchJson<LrclibTrack>(
    `https://lrclib.net/api/get?${exactParams.toString()}`,
    lrclibTrackSchema,
    LRCLIB_HEADERS,
  );
  const fromExact = lrclibToLyrics(song, exact);
  if (fromExact) return fromExact;

  const searchParams = new URLSearchParams({ q: `${title} ${artist}` });
  const candidates = await fetchJson<LrclibTrack[]>(
    `https://lrclib.net/api/search?${searchParams.toString()}`,
    lrclibSearchSchema,
    LRCLIB_HEADERS,
  );
  if (!candidates?.length) return null;
  const ranked = candidates
    .filter((candidate) => Boolean(candidate.syncedLyrics))
    .sort(
      (a, b) =>
        Math.abs((a.duration ?? 0) - song.duration) -
        Math.abs((b.duration ?? 0) - song.duration),
    );
  for (const candidate of ranked.slice(0, 5)) {
    const result = lrclibToLyrics(song, candidate);
    if (result) return result;
  }
  return null;
};

/* ---------------- Geet plain lyrics ---------------- */

const fetchPlain = async (song: LyricsQuerySong): Promise<SyncedLyrics | null> => {
  if (!song.hasLyrics || !song.lyricsId) return null;
  try {
    const data = await getLyrics(song.lyricsId);
    const lines = parsePlainLyrics(data.lyrics ?? "");
    if (lines.length === 0) return null;
    return { tier: "plain", lines, source: "Lyrics: Geet" };
  } catch {
    return null;
  }
};

/* ---------------- Resolver ---------------- */

const tierRank = (result: SyncedLyrics | null): number =>
  result === null ? 0 : result.tier === "word" ? 3 : result.tier === "line" ? 2 : 1;

export const resolveLyrics = async (
  song: LyricsQuerySong,
): Promise<LyricsResult> => {
  if (!cleanTitle(song.name)) return null;
  const [lyricsPlus, lrclib] = await Promise.all([
    fetchLyricsPlus(song).catch(() => null),
    fetchLrclib(song).catch(() => null),
  ]);

  const best =
    tierRank(lyricsPlus) >= tierRank(lrclib) ? lyricsPlus : lrclib;

  if (!best) {
    return fetchPlain(song).catch(() => null);
  }
  return best;
};
