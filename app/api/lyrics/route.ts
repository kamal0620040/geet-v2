import type { NextRequest } from "next/server";
import { getLyrics } from "@/lib/jiosaavn";
import { jsonData, jsonError } from "@/lib/api-route";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const id = searchParams.get("id")?.trim() ?? "";

  if (!id) return jsonError("id is required", 400);

  try {
    const data = await getLyrics(id);
    return jsonData(data);
  } catch (error) {
    console.error("Failed to fetch lyrics:", error);
    return jsonError("Failed to fetch lyrics", 502);
  }
}