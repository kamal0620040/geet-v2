import { fetchFromJiosaavn, endpoints } from "@/lib/jiosaavn/client";
import {
  createPlaylistPayload,
  createSearchPlaylistPayload,
} from "@/lib/jiosaavn/mappers";
import {
  rawPlaylistDetailsSchema,
  rawPlaylistSearchResponseSchema,
} from "@/lib/jiosaavn/schemas";
import type {
  JiosaavnSearchArgs,
  PlaylistCatalogItem,
  PlaylistDetail,
} from "@/lib/jiosaavn/types";

export async function searchPlaylists({
  query,
  page,
  limit,
}: JiosaavnSearchArgs): Promise<{
  total: number;
  start: number;
  results: PlaylistCatalogItem[];
}> {
  const data = await fetchFromJiosaavn({
    endpoint: endpoints.searchPlaylists,
    params: {
      q: query,
      p: page,
      n: limit,
    },
    schema: rawPlaylistSearchResponseSchema,
  });

  return {
    total: data.total,
    start: data.start,
    results: data.results.map(createSearchPlaylistPayload).slice(0, limit),
  };
}

export async function getPlaylist({
  id,
  page,
  limit,
}: {
  id: string;
  page: number;
  limit: number;
}): Promise<PlaylistDetail> {
  const data = await fetchFromJiosaavn({
    endpoint: endpoints.playlistDetails,
    params: {
      listid: id,
      n: limit,
      p: page,
    },
    schema: rawPlaylistDetailsSchema,
  });

  return createPlaylistPayload(data, limit);
}
