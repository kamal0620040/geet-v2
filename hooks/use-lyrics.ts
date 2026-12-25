"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { decodeHtmlEntities } from "@/lib/utils";
import { fetchLyrics } from "@/lib/lyrics/api";
import { readLyricsCache, writeLyricsCache } from "@/lib/lyrics/cache";
import { SyncedLyrics } from "@/lib/lyrics/types";
import { QueueItem } from "@/lib/queue-manager";

export type LyricsStatus = "loading" | "ready" | "error";

type LyricsState = {
  status: LyricsStatus;
  lyrics: SyncedLyrics | null;
  songId: string | null;
};

const LOCAL_PLACEHOLDER_ARTIST = "Local File";

const queryFor = (song: QueueItem) => {
  const title = decodeHtmlEntities(song.name ?? "").trim();
  const artists = (song.artists?.primary ?? [])
    .map((artist) => decodeHtmlEntities(artist.name ?? "").trim())
    .filter((name) => name.length > 0 && name !== LOCAL_PLACEHOLDER_ARTIST);
  return {
    title,
    duration:
      Number.isFinite(song.duration) && song.duration > 0 ? song.duration : 0,
    artists: artists.slice(0, 3),
    lyricsId: song.lyricsId ?? null,
    hasLyrics: Boolean(song.hasLyrics && song.lyricsId),
  };
};

const initialState = (song: QueueItem | undefined): LyricsState => {
  if (!song) return { status: "ready", lyrics: null, songId: null };
  const cached = readLyricsCache(song.id);
  if (cached !== undefined) {
    return { status: "ready", lyrics: cached, songId: song.id };
  }
  return queryFor(song).title
    ? { status: "loading", lyrics: null, songId: song.id }
    : { status: "ready", lyrics: null, songId: song.id };
};

export function useLyrics(song: QueueItem | undefined) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LyricsState>(() => initialState(song));
  const requestIdRef = useRef(0);

  const songId = song?.id ?? null;
  const hasCurrentState = state.songId === songId;

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const controller = new AbortController();

    if (!song) {
      setState({ status: "ready", lyrics: null, songId: null });
      return () => controller.abort();
    }

    const cached = readLyricsCache(song.id);
    if (cached !== undefined) {
      setState({ status: "ready", lyrics: cached, songId: song.id });
      return () => controller.abort();
    }

    const query = queryFor(song);
    if (!query.title) {
      setState({ status: "ready", lyrics: null, songId: song.id });
      return () => controller.abort();
    }

    setState({ status: "loading", lyrics: null, songId: song.id });

    fetchLyrics(query, controller.signal)
      .then((lyrics) => {
        if (requestId !== requestIdRef.current) return;
        writeLyricsCache(song.id, lyrics);
        setState({ status: "ready", lyrics, songId: song.id });
      })
      .catch(() => {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }
        setState({ status: "error", lyrics: null, songId: song.id });
      });

    return () => controller.abort();
    // song metadata is stable per id in the queue; re-run on id change or retry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  // Derive the new song's state during render so a cached song never flashes
  // the loading shimmer, and stale lyrics never survive a song switch.
  if (!hasCurrentState) {
    const current = initialState(song);
    return { status: current.status, lyrics: current.lyrics, retry };
  }

  return { status: state.status, lyrics: state.lyrics, retry };
}
