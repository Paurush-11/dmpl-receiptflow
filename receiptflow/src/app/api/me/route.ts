import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { ACCOUNT_CATEGORIES, BRANCHES, DEPARTMENTS, SHOWROOMS } from "@/lib/db";

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  return NextResponse.json({
    user,
    accounts: ACCOUNT_CATEGORIES,
    showrooms: SHOWROOMS,
    branches: BRANCHES,
    departments: DEPARTMENTS,
  });
}
