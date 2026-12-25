import { NextRequest, NextResponse } from "next/server";
import { resolveLyricsQuerySchema } from "@/lib/lyrics/schemas";
import { resolveLyrics } from "@/lib/lyrics/resolver";
import { LyricsQuerySong } from "@/lib/lyrics/types";

export const dynamic = "force-dynamic";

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

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Invalid lyrics query" },
      { status: 400 },
    );
  }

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
    return NextResponse.json({ success: true, data: lyrics });
  } catch (error) {
    console.error("Failed to resolve lyrics:", error);
    return NextResponse.json(
      { success: false, message: "Failed to resolve lyrics" },
      { status: 502 },
    );
  }
}
