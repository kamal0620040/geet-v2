import { fetchFromJiosaavn, endpoints } from "@/lib/jiosaavn/client";
import {
  createArtistDetailPayload,
  createArtistMapPayload,
} from "@/lib/jiosaavn/mappers";
import type { Artist } from "@/lib/schemas";
import {
  rawArtistPageDetailsSchema,
  rawArtistSearchResponseSchema,
} from "@/lib/jiosaavn/schemas";
import type {
  ArtistDetail,
  JiosaavnSearchArgs,
} from "@/lib/jiosaavn/types";

export async function searchArtists({
  query,
  page,
  limit,
}: JiosaavnSearchArgs): Promise<{
  total: number;
  start: number;
  results: Artist[];
}> {
  const data = await fetchFromJiosaavn({
    endpoint: endpoints.searchArtists,
    params: {
      q: query,
      p: page,
      n: limit,
    },
    schema: rawArtistSearchResponseSchema,
  });

  return {
    total: data.total,
    start: data.start,
    results: data.results.map(createArtistMapPayload).slice(0, limit),
  };
}

export async function getArtistById({
  id,
  limit,
}: {
  id: string;
  limit: number;
}): Promise<ArtistDetail> {
  const data = await fetchFromJiosaavn({
    endpoint: endpoints.artistDetails,
    params: {
      artistId: id,
      n_songs: limit,
      n_albums: 10,
      n_charts: 10,
    },
    schema: rawArtistPageDetailsSchema,
  });

  return createArtistDetailPayload(data);
}
