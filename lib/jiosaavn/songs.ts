import type { Song } from "@/lib/schemas";
import { fetchFromJiosaavn, endpoints } from "@/lib/jiosaavn/client";
import { createSongPayload } from "@/lib/jiosaavn/mappers";
import {
  rawSearchResponseSchema,
  rawSuggestionsResponseSchema,
} from "@/lib/jiosaavn/schemas";
import type {
  JiosaavnSearchArgs,
  JiosaavnSearchResult,
} from "@/lib/jiosaavn/types";

export async function searchSongs({
  query,
  page,
  limit,
}: JiosaavnSearchArgs): Promise<JiosaavnSearchResult> {
  const data = await fetchFromJiosaavn({
    endpoint: endpoints.search,
    params: {
      q: query,
      p: page,
      n: limit,
    },
    schema: rawSearchResponseSchema,
  });

  return {
    total: data.total,
    start: data.start,
    results: data.results.map(createSongPayload).slice(0, limit),
  };
}

export async function getSongSuggestions({
  songId,
  limit,
}: {
  songId: string;
  limit: number;
}): Promise<Song[]> {
  const data = await fetchFromJiosaavn({
    endpoint: endpoints.songSuggestions,
    params: {
      pid: songId,
      n: limit,
    },
    schema: rawSuggestionsResponseSchema,
    ctx: "android",
  });

  return (data[songId] ?? []).map(createSongPayload).slice(0, limit);
}
