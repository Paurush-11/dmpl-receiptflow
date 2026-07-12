import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getLedgerEntries } from "@/lib/db";

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  if (user.role !== "accountant" && user.role !== "approver") {
    return NextResponse.json(
      { error: "Only accountants and approvers can view the books." },
      { status: 403 }
    );
  }
  const entries = getLedgerEntries();
  const totalCents = entries.reduce((sum, e) => sum + e.amount_cents, 0);
  return NextResponse.json({ entries, totalCents });
}
