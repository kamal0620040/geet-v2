import { lyricsCacheEntrySchema } from "@/lib/lyrics/schemas";
import type { ResolvedLyrics } from "@/lib/lyrics/types";

const CACHE_VERSION = 2;
const NEGATIVE_TTL_MS = 15 * 60 * 1000;

type CacheEntry = {
  result: ResolvedLyrics | null;
  savedAt: number;
};

export type LyricsCacheLookup =
  | { kind: "hit"; lyrics: ResolvedLyrics | null }
  | { kind: "miss" };

const memory = new Map<string, CacheEntry>();

const keyFor = (songId: string) => `geet:lyrics:v${CACHE_VERSION}:${songId}`;

const getStorage = (): Storage | null => {
  if (globalThis.window === undefined) return null;
  try {
    return globalThis.window.localStorage;
  } catch {
    return null;
  }
};

const isExpiredNegative = (entry: CacheEntry, now: number): boolean =>
  entry.result === null && now - entry.savedAt > NEGATIVE_TTL_MS;

export const readLyricsCache = (songId: string): LyricsCacheLookup => {
  const saved = memory.get(songId);
  if (saved) {
    if (isExpiredNegative(saved, Date.now())) {
      memory.delete(songId);
    } else {
      return { kind: "hit", lyrics: saved.result };
    }
  }

  const storage = getStorage();
  if (!storage) return { kind: "miss" };
  try {
    const raw = storage.getItem(keyFor(songId));
    if (!raw) return { kind: "miss" };
    const parsed = lyricsCacheEntrySchema.safeParse(JSON.parse(raw));
    if (!parsed.success || parsed.data.v !== CACHE_VERSION) {
      return { kind: "miss" };
    }
    const entry: CacheEntry = parsed.data;
    if (isExpiredNegative(entry, Date.now())) {
      storage.removeItem(keyFor(songId));
      return { kind: "miss" };
    }
    memory.set(songId, entry);
    return { kind: "hit", lyrics: entry.result };
  } catch {
    return { kind: "miss" };
  }
};

export const writeLyricsCache = (
  songId: string,
  result: ResolvedLyrics | null,
): void => {
  const savedAt = Date.now();
  const entry: CacheEntry = { result, savedAt };
  memory.set(songId, entry);
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(
      keyFor(songId),
      JSON.stringify({ v: CACHE_VERSION, savedAt, result }),
    );
  } catch {
    // cache is best-effort; lyrics still show for this session
  }
};
