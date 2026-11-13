import { NextResponse } from "next/server";

// In local development NEXT_PUBLIC_API_URL can be the relative "/backend" proxy path, which
// a server-side fetch cannot use: DEV_API_PROXY then holds the real API address.
const API_URL = process.env.DEV_API_PROXY || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const ADMIN_API_KEY = process.env.ADMIN_API_KEY || "";

/**
 * Server-side proxy for global analytics.
 * The admin key stays on the server — never exposed to the client.
 */
export async function GET() {
  if (!ADMIN_API_KEY) {
    return NextResponse.json(
      { error: "Admin endpoint not configured" },
      { status: 503 }
    );
  }

  try {
    const resp = await fetch(`${API_URL}/analytics/global`, {
      headers: { "X-Admin-Key": ADMIN_API_KEY },
      next: { revalidate: 60 }, // cache for 60s
    });

    if (!resp.ok) {
      return NextResponse.json(
        { error: "Failed to fetch analytics" },
        { status: resp.status }
      );
    }

    const data = await resp.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Analytics service unavailable" },
      { status: 503 }
    );
  }
}
