import { decodeHtmlEntities } from "@/lib/utils";
import type {
  LyricWord,
  PlainLyricLine,
  TimedLyricLine,
} from "@/lib/lyrics/types";

/** Strip decorations that providers don't use, keep version words that change timing. */
export const cleanTitle = (title: string): string =>
  title
    .replace(/\(from\s+["\u201c][^"\u201d]*["\u201d]\)/gi, "")
    .replace(/\[from\s+[^\]]*\]/gi, "")
    .replace(/\((?:feat\.?|ft\.?|with)\s+[^)]*\)/gi, "")
    .replace(/\b(?:feat\.?|ft\.?)\s+.+$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();

const normalizeForMatch = (value: string): string =>
  cleanTitle(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/** 0..1 token-overlap similarity, good enough for title/artist verification. */
export const similarity = (a: string, b: string): number => {
  const left = new Set(normalizeForMatch(a).split(" ").filter(Boolean));
  const right = new Set(normalizeForMatch(b).split(" ").filter(Boolean));
  if (left.size === 0 || right.size === 0) return 0;
  let hits = 0;
  left.forEach((token) => {
    if (right.has(token)) hits += 1;
  });
  return hits / Math.max(left.size, right.size);
};

export const titleMatches = (expected: string, actual: string): boolean => {
  if (!expected || !actual) return false;
  return (
    similarity(expected, actual) >= 0.6 ||
    normalizeForMatch(actual).includes(normalizeForMatch(expected)) ||
    normalizeForMatch(expected).includes(normalizeForMatch(actual))
  );
};

export const artistMatches = (
  expectedArtists: string[],
  actual: string,
): boolean => {
  if (!actual) return true; // some providers omit artist metadata
  return expectedArtists.some(
    (artist) =>
      similarity(artist, actual) >= 0.5 ||
      normalizeForMatch(actual).includes(normalizeForMatch(artist)),
  );
};

/**
 * Distribute a line's duration across its words (weighted by length) so
 * line-synced songs still get a karaoke-style word fill.
 */
export const estimateWords = (
  text: string,
  startMs: number,
  endMs: number,
): LyricWord[] => {
  const parts = text.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return [];
  const totalWeight = parts.reduce(
    (sum, part) => sum + Math.max(2, part.length),
    0,
  );
  const span = Math.max(1, endMs - startMs);
  let cursor = startMs;
  return parts.map((part, index) => {
    const share = (Math.max(2, part.length) / totalWeight) * span;
    const wordStart = cursor;
    const wordEnd = index === parts.length - 1 ? endMs : cursor + share;
    cursor = wordEnd;
    return { text: part, startMs: wordStart, endMs: wordEnd, estimated: true };
  });
};

/** Merge syllable fragments (part-of-word pieces) back into whole words. */
type SyllableFragment = {
  text: string;
  startMs: number;
  endMs: number;
};

export const mergeSyllables = (
  fragments: SyllableFragment[],
): LyricWord[] => {
  const words: LyricWord[] = [];
  for (const fragment of fragments) {
    const raw = fragment.text;
    const endsWithSpace = /\s$/.test(raw);
    const piece = raw.trim();
    if (!piece) continue;
    const previous = words[words.length - 1];
    if (previous && !previous.text.endsWith(" ")) {
      // continuation of the same word
      previous.text =
        previous.text.trimEnd() + piece + (endsWithSpace ? " " : "");
      previous.endMs = Math.max(previous.endMs, fragment.endMs);
    } else {
      words.push({
        text: piece + (endsWithSpace ? " " : ""),
        startMs: fragment.startMs,
        endMs: fragment.endMs,
        estimated: false,
      });
    }
  }
  return words
    .map((word) => ({ ...word, text: word.text.trim() }))
    .filter((word) => word.text.length > 0);
};

/** Parse LRC `[mm:ss.xx]text` (also `[mm:ss]`, multiple stamps per line). */
export const parseLrc = (lrc: string): TimedLyricLine[] => {
  const lines: TimedLyricLine[] = [];
  const stampPattern = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  for (const rawLine of lrc.split("\n")) {
    const stamps = [...rawLine.matchAll(stampPattern)];
    if (stamps.length === 0) continue;
    const text = rawLine.replace(stampPattern, "").trim();
    if (!text) continue;
    for (const stamp of stamps) {
      const minutes = Number(stamp[1]);
      const seconds = Number(stamp[2]);
      const fraction = stamp[3] ? Number(stamp[3].padEnd(3, "0")) : 0;
      lines.push({
        id: "",
        text,
        startMs: minutes * 60_000 + seconds * 1000 + fraction,
        endMs: 0,
        words: [],
        oppositeTurn: false,
        backgroundText: "",
      });
    }
  }
  lines.sort((a, b) => a.startMs - b.startMs);
  return finalizeLines(lines);
};

/** Fill endMs from the next line, estimate words where missing, assign ids. */
export const finalizeLines = (
  lines: TimedLyricLine[],
  songDurationMs?: number,
): TimedLyricLine[] => {
  const sorted = [...lines]
    .filter((line) => line.text.trim().length > 0)
    .sort((a, b) => a.startMs - b.startMs);
  return sorted.map((line, index) => {
    const next = sorted[index + 1];
    let endMs = line.endMs;
    if (!endMs || endMs <= line.startMs) {
      endMs = next ? next.startMs : songDurationMs ?? line.startMs + 4000;
    }
    // a line should not visually run into the next line's start
    if (next && endMs > next.startMs) endMs = next.startMs;
    // LRC lines have no end time; cap very long spans so the word fill
    // does not crawl and instrumental gaps become detectable
    if (endMs - line.startMs > 10_000) endMs = line.startMs + 10_000;
    const words =
      line.words.length > 0
        ? line.words
        : estimateWords(line.text, line.startMs, endMs);
    return { ...line, id: `line-${index}`, endMs, words };
  });
};

/** Plain lyrics from the Geet API: `<br>` separated, blank lines are verses. */
export const parsePlainLyrics = (raw: string): PlainLyricLine[] =>
  decodeHtmlEntities(
    raw
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .split("\n")
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text, index) => ({
      id: `plain-${index}`,
      text,
    }));
