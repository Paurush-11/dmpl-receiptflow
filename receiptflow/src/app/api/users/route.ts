import { NextResponse } from "next/server";
import { getDemoUsers } from "@/lib/db";

// Public: the one-tap demo login picker (web + mobile) needs the seeded users.
// Admin-created accounts are never exposed here.
export async function GET() {
  return NextResponse.json({ users: getDemoUsers() });
}
