import type { NextRequest } from "next/server";
import { resolveLyricsQuerySchema } from "@/lib/lyrics/schemas";
import { resolveLyrics } from "@/lib/lyrics/resolver";
import type { LyricsQuerySong } from "@/lib/lyrics/types";
import { jsonData, jsonError } from "@/lib/api-route";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const parsed = resolveLyricsQuerySchema.safeParse({
    title: params.get("title") ?? "",
    duration: params.get("duration") ?? "0",
    artists: params
      .getAll("artist")
      .map((artist) => artist.trim())
      .filter(Boolean),
    lyricsId: params.get("lyricsId") || null,
    hasLyrics: params.get("hasLyrics") === "true",
  });

  if (!parsed.success) return jsonError("Invalid lyrics query", 400);

  const query = parsed.data;
  const song: LyricsQuerySong = {
    id: "resolve",
    name: query.title,
    duration: query.duration,
    hasLyrics: query.hasLyrics,
    lyricsId: query.lyricsId,
    artists: query.artists,
  };

  try {
    const lyrics = await resolveLyrics(song);
    return jsonData(lyrics);
  } catch (error) {
    console.error("Failed to resolve lyrics:", error);
    return jsonError("Failed to resolve lyrics", 502);
  }
}
