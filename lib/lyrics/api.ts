import { resolveLyricsResponseSchema } from "@/lib/lyrics/schemas";
import { SyncedLyrics } from "@/lib/lyrics/types";

export type LyricsFetchQuery = {
  title: string;
  duration: number;
  artists: string[];
  lyricsId: string | null;
  hasLyrics: boolean;
};

export async function fetchLyrics(
  query: LyricsFetchQuery,
  signal: AbortSignal,
): Promise<SyncedLyrics | null> {
  const params = new URLSearchParams();
  params.set("title", query.title);
  params.set("duration", String(query.duration));
  for (const artist of query.artists) params.append("artist", artist);
  if (query.lyricsId) params.set("lyricsId", query.lyricsId);
  params.set("hasLyrics", String(query.hasLyrics));

  const response = await fetch(`/api/lyrics/resolve?${params.toString()}`, {
    signal,
  });
  if (!response.ok) {
    throw new Error(`Failed to resolve lyrics: ${response.status}`);
  }

  const parsed = resolveLyricsResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Failed to resolve lyrics");
  }
  return parsed.data.data;
}
