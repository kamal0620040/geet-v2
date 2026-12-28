import { NextResponse } from "next/server";

const SUCCESS_CACHE_CONTROL =
  "public, max-age=60, s-maxage=300, stale-while-revalidate=600";

export function jsonData<T>(data: T): NextResponse {
  return NextResponse.json(
    { success: true, data },
    { headers: { "Cache-Control": SUCCESS_CACHE_CONTROL } },
  );
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json(
    { success: false, message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function parseBoundedInt(
  value: string | null,
  fallback: number,
  min: number,
  max: number,
): number {
  const parsed = Number(value);
  const resolved = Number.isFinite(parsed) ? parsed : fallback;
  return Math.min(Math.max(resolved, min), max);
}
