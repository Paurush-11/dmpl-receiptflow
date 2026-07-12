import { NextRequest, NextResponse } from "next/server";
import { deleteSession } from "@/lib/db";

export async function POST(req: NextRequest) {
  const authz = req.headers.get("authorization");
  if (authz?.startsWith("Bearer ")) {
    deleteSession(authz.slice(7).trim());
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set("uid", "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
