import { z } from "zod";
import { fetchApiEnvelope } from "@/lib/api-client";
import {
  playlistCatalogItemSchema,
  playlistDetailSchema,
  type PlaylistCatalogItem,
  type PlaylistDetail,
} from "@/lib/schemas";

const playlistSearchEnvelopeSchema = z.object({
  success: z.literal(true),
  data: z.object({
    total: z.number(),
    start: z.number(),
    results: z.array(playlistCatalogItemSchema),
  }),
});

const playlistDetailEnvelopeSchema = z.object({
  success: z.literal(true),
  data: playlistDetailSchema,
});

export async function searchPlaylists(
  query: string,
  limit = 10,
): Promise<PlaylistCatalogItem[]> {
  const data = await fetchApiEnvelope({
    url: `/api/search/playlists?query=${encodeURIComponent(query)}&limit=${limit}`,
    schema: playlistSearchEnvelopeSchema,
    label: "playlist search",
  });
  return data.results;
}

export async function getPlaylist(
  id: string,
  limit = 50,
): Promise<PlaylistDetail> {
  return fetchApiEnvelope({
    url: `/api/playlist?id=${encodeURIComponent(id)}&limit=${limit}`,
    schema: playlistDetailEnvelopeSchema,
    label: "playlist",
  });
}
