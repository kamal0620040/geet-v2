"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { decodeHtmlEntities } from "@/lib/utils";
import { fetchLyrics } from "@/lib/lyrics/api";
import { readLyricsCache, writeLyricsCache } from "@/lib/lyrics/cache";
import type { ResolvedLyrics } from "@/lib/lyrics/types";
import type { QueueItem } from "@/lib/queue-manager";

type StoredLyricsState =
  | { status: "ready"; lyrics: ResolvedLyrics | null; songId: string | null }
  | { status: "loading"; songId: string }
  | { status: "error"; songId: string };

export type LyricsHookResult =
  | { status: "loading"; retry: () => void }
  | { status: "error"; retry: () => void }
  | { status: "ready"; lyrics: ResolvedLyrics | null; retry: () => void };

const LOCAL_PLACEHOLDER_ARTIST = "Local File";

const queryFor = (song: QueueItem) => {
  const title = decodeHtmlEntities(song.name).trim();
  const artists = song.artists.primary
    .map((artist) => decodeHtmlEntities(artist.name).trim())
    .filter(
      (name) => name.length > 0 && name !== LOCAL_PLACEHOLDER_ARTIST,
    );
  return {
    title,
    duration:
      Number.isFinite(song.duration) && song.duration > 0 ? song.duration : 0,
    artists: artists.slice(0, 3),
    lyricsId: song.lyricsId,
    hasLyrics: Boolean(song.hasLyrics && song.lyricsId),
  };
};

const initialState = (song: QueueItem | undefined): StoredLyricsState => {
  if (!song) return { status: "ready", lyrics: null, songId: null };
  const cached = readLyricsCache(song.id);
  if (cached.kind === "hit") {
    return { status: "ready", lyrics: cached.lyrics, songId: song.id };
  }
  return queryFor(song).title
    ? { status: "loading", songId: song.id }
    : { status: "ready", lyrics: null, songId: song.id };
};

export function useLyrics(song: QueueItem | undefined): LyricsHookResult {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<StoredLyricsState>(() => initialState(song));
  const requestIdRef = useRef(0);

  const songId = song?.id ?? null;

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const controller = new AbortController();

    if (!song) {
      setState({ status: "ready", lyrics: null, songId: null });
      return () => controller.abort();
    }

    const cached = readLyricsCache(song.id);
    if (cached.kind === "hit") {
      setState({ status: "ready", lyrics: cached.lyrics, songId: song.id });
      return () => controller.abort();
    }

    const query = queryFor(song);
    if (!query.title) {
      setState({ status: "ready", lyrics: null, songId: song.id });
      return () => controller.abort();
    }

    setState({ status: "loading", songId: song.id });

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
        setState({ status: "error", songId: song.id });
      });

    return () => controller.abort();
    // song metadata is stable per id in the queue; re-run on id change or retry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const current =
    state.songId === songId ? state : initialState(song);

  switch (current.status) {
    case "loading":
      return { status: "loading", retry };
    case "error":
      return { status: "error", retry };
    case "ready":
      return { status: "ready", lyrics: current.lyrics, retry };
    default: {
      const _exhaustive: never = current;
      return _exhaustive;
    }
  }
}
