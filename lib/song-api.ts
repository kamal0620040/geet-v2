import { z } from "zod";
import { fetchApiEnvelope } from "@/lib/api-client";
import { songSchema, type Song } from "@/lib/schemas";

const searchSongsEnvelopeSchema = z.object({
  success: z.literal(true),
  data: z.object({
    total: z.number(),
    start: z.number(),
    results: z.array(songSchema),
  }),
});

const suggestionsEnvelopeSchema = z.object({
  success: z.literal(true),
  data: z.array(songSchema),
});

export const DEFAULT_QUERY = "top song";

export async function searchSongs(query: string, limit = 10): Promise<Song[]> {
  const data = await fetchApiEnvelope({
    url: `/api/search/songs?query=${encodeURIComponent(query)}&limit=${limit}`,
    schema: searchSongsEnvelopeSchema,
    label: "song search",
  });
  return data.results;
}

export async function getSongSuggestions(
  songId: string,
  limit = 20,
): Promise<Song[]> {
  return fetchApiEnvelope({
    url: `/api/suggestions?id=${encodeURIComponent(songId)}&limit=${limit}`,
    schema: suggestionsEnvelopeSchema,
    label: "song suggestions",
  });
}
