import { fetchFromJiosaavn, endpoints } from "@/lib/jiosaavn/client";
import { rawLyricsResponseSchema } from "@/lib/jiosaavn/schemas";
import type { SongLyrics } from "@/lib/jiosaavn/types";

export async function getLyrics(lyricsId: string): Promise<SongLyrics> {
  const data = await fetchFromJiosaavn({
    endpoint: endpoints.lyrics,
    params: {
      lyrics_id: lyricsId,
    },
    schema: rawLyricsResponseSchema,
  });

  return {
    lyrics: data.lyrics,
    snippet: data.snippet,
  };
}
