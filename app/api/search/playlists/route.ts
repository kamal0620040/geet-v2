import type { NextRequest } from "next/server";
import { searchPlaylists } from "@/lib/jiosaavn";
import { jsonData, jsonError, parseBoundedInt } from "@/lib/api-route";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const query = searchParams.get("query")?.trim() ?? "";
  const limit = parseBoundedInt(searchParams.get("limit"), 10, 1, 50);
  const page = parseBoundedInt(searchParams.get("page"), 0, 0, 10000);

  if (!query) return jsonError("query is required", 400);

  try {
    const data = await searchPlaylists({ query, page, limit });
    return jsonData(data);
  } catch (error) {
    console.error("Failed to search playlists:", error);
    return jsonError("Failed to search playlists", 502);
  }
}