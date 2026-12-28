import type { NextRequest } from "next/server";
import { getPlaylist } from "@/lib/jiosaavn";
import { jsonData, jsonError, parseBoundedInt } from "@/lib/api-route";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const id = searchParams.get("id")?.trim() ?? "";
  const limit = parseBoundedInt(searchParams.get("limit"), 50, 1, 100);
  const page = parseBoundedInt(searchParams.get("page"), 0, 0, 10000);

  if (!id) return jsonError("id is required", 400);

  try {
    const data = await getPlaylist({ id, page, limit });
    return jsonData(data);
  } catch (error) {
    console.error("Failed to fetch playlist:", error);
    return jsonError("Failed to fetch playlist", 502);
  }
}