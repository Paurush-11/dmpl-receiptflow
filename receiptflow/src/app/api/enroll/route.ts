import { NextRequest, NextResponse } from "next/server";
import { createSession, enrollWithCode } from "@/lib/db";

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,30}$/;

// Public: redeem a 6-digit code to create an account with the code's role and
// sign in immediately.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 80) : "";
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });
  }
  if (!name) return NextResponse.json({ error: "Enter your name." }, { status: 400 });
  if (!USERNAME_RE.test(username)) {
    return NextResponse.json(
      { error: "Username must be 3–30 characters: letters, numbers, . _ or -" },
      { status: 400 }
    );
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }

  try {
    const user = enrollWithCode({ code, name, username, password });
    const token = createSession(user.id);
    const res = NextResponse.json({ ok: true, token, user });
    res.cookies.set("uid", String(user.id), { httpOnly: true, sameSite: "lax", path: "/" });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not complete enrollment.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
