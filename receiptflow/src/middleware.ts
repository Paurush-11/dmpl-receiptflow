import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Native apps don't enforce CORS, but this lets Expo web (and any future browser
// client) call the API cross-origin. Auth is via Bearer token, not cookies, so a
// wildcard origin is safe here.
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
};

export function middleware(req: NextRequest) {
  if (req.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: CORS });
  }
  const res = NextResponse.next();
  for (const [key, value] of Object.entries(CORS)) {
    res.headers.set(key, value);
  }
  return res;
}

export const config = { matcher: "/api/:path*" };
