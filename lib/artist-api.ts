import { z } from "zod";
import { fetchApiEnvelope } from "@/lib/api-client";
import { artistDetailSchema, type ArtistDetail } from "@/lib/schemas";

const artistResponseSchema = z.object({
  success: z.literal(true),
  data: artistDetailSchema,
});

export async function getArtistDetail({
  id,
  limit = 10,
  signal,
}: {
  id: string;
  limit?: number;
  signal?: AbortSignal;
}): Promise<ArtistDetail> {
  return fetchApiEnvelope({
    url: `/api/artist?id=${encodeURIComponent(id)}&limit=${limit}`,
    schema: artistResponseSchema,
    label: "artist",
    signal,
  });
}
