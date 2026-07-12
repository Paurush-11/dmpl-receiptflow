import { NextRequest, NextResponse } from "next/server";
import { getEnrollmentCode } from "@/lib/db";

// Public: reveals the role a code will assign (so the join screen can show it
// the moment a valid code is typed). Does not consume the code.
export async function GET(req: NextRequest) {
  const code = new URL(req.url).searchParams.get("code")?.trim() ?? "";
  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });
  }
  const row = getEnrollmentCode(code);
  if (!row) {
    return NextResponse.json({ error: "That code isn't valid." }, { status: 404 });
  }
  if (row.used_by !== null) {
    return NextResponse.json({ error: "That code has already been used." }, { status: 409 });
  }
  return NextResponse.json({ role: row.role });
}
