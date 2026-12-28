import type { NextRequest } from "next/server";
import { getArtistById } from "@/lib/jiosaavn";
import { jsonData, jsonError, parseBoundedInt } from "@/lib/api-route";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const id = searchParams.get("id")?.trim() ?? "";
  const limit = parseBoundedInt(searchParams.get("limit"), 10, 1, 50);

  if (!id) return jsonError("id is required", 400);

  try {
    const data = await getArtistById({ id, limit });
    return jsonData(data);
  } catch (error) {
    console.error("Failed to fetch artist:", error);
    return jsonError("Failed to fetch artist", 502);
  }
}