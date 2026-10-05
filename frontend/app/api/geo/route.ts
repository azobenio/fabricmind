import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Visitor country from Vercel's edge geolocation header (ISO 3166-1 alpha-2). Nothing is stored here. */
export function GET(req: NextRequest) {
  const raw = req.headers.get("x-vercel-ip-country") ?? "";
  const country = /^[A-Z]{2}$/.test(raw) ? raw : null;
  return NextResponse.json({ country }, { headers: { "Cache-Control": "no-store" } });
}
