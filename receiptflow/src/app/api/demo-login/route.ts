import { NextRequest, NextResponse } from "next/server";
import { createSession, getUser } from "@/lib/db";

// One-tap login for the seeded demo accounts only (no password). Real accounts
// must go through /api/login with a username + password.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const user = getUser(Number(body?.userId));
  if (!user || !user.is_demo) {
    return NextResponse.json({ error: "Not a demo account." }, { status: 400 });
  }
  const token = createSession(user.id);
  const res = NextResponse.json({ ok: true, token, user });
  res.cookies.set("uid", String(user.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return res;
}
