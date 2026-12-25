import { lyricsCacheEntrySchema } from "@/lib/lyrics/schemas";
import { SyncedLyrics } from "@/lib/lyrics/types";

const CACHE_VERSION = 1;
const NEGATIVE_TTL_MS = 15 * 60 * 1000;
const memory = new Map<string, { result: SyncedLyrics | null; savedAt: number }>();

const keyFor = (songId: string) => `geet:lyrics:v${CACHE_VERSION}:${songId}`;

const getStorage = (): Storage | null => {
  if (globalThis.window === undefined) return null;
  try {
    return globalThis.window.localStorage;
  } catch {
    return null;
  }
};

export const readLyricsCache = (songId: string): SyncedLyrics | null | undefined => {
  const saved = memory.get(songId);
  if (saved) {
    if (saved.result === null && Date.now() - saved.savedAt > NEGATIVE_TTL_MS) {
      memory.delete(songId);
    } else {
      return saved.result;
    }
  }

  const storage = getStorage();
  if (!storage) return undefined;
  try {
    const raw = storage.getItem(keyFor(songId));
    if (!raw) return undefined;
    const parsed = lyricsCacheEntrySchema.safeParse(JSON.parse(raw));
    if (!parsed.success || parsed.data.v !== CACHE_VERSION) {
      return undefined;
    }
    const entry = parsed.data;
    if (entry.result === null && Date.now() - entry.savedAt > NEGATIVE_TTL_MS) {
      storage.removeItem(keyFor(songId));
      return undefined;
    }
    memory.set(songId, { result: entry.result, savedAt: entry.savedAt });
    return entry.result;
  } catch {
    return undefined;
  }
};

export const writeLyricsCache = (
  songId: string,
  result: SyncedLyrics | null,
): void => {
  const savedAt = Date.now();
  memory.set(songId, { result, savedAt });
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
