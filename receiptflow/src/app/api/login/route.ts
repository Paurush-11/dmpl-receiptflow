import { NextRequest, NextResponse } from "next/server";
import { authenticate, createSession } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username || !password) {
    return NextResponse.json({ error: "Enter your username and password." }, { status: 400 });
  }

  const user = authenticate(username, password);
  if (!user) {
    return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  // Token for the mobile apps; cookie for the web app. Both are honored by currentUser().
  const token = createSession(user.id);
  const res = NextResponse.json({ ok: true, token, user });
  res.cookies.set("uid", String(user.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return res;
}
