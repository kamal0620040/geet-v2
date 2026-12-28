import { fetchApiEnvelope } from "@/lib/api-client";
import {
  resolveLyricsResponseSchema,
  type ResolveLyricsQuery,
} from "@/lib/lyrics/schemas";
import type { ResolvedLyrics } from "@/lib/lyrics/types";

export async function fetchLyrics(
  query: ResolveLyricsQuery,
  signal: AbortSignal,
): Promise<ResolvedLyrics | null> {
  const params = new URLSearchParams();
  params.set("title", query.title);
  params.set("duration", String(query.duration));
  for (const artist of query.artists) params.append("artist", artist);
  if (query.lyricsId) params.set("lyricsId", query.lyricsId);
  params.set("hasLyrics", String(query.hasLyrics));

  return fetchApiEnvelope({
    url: `/api/lyrics/resolve?${params.toString()}`,
    schema: resolveLyricsResponseSchema,
    label: "lyrics",
    signal,
  });
}
