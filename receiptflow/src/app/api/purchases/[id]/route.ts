import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getLedgerEntryForPurchase, getPurchase } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const { id } = await params;
  const purchase = getPurchase(Number(id));
  if (!purchase) {
    return NextResponse.json({ error: "Purchase not found." }, { status: 404 });
  }
  // Agents may only see their own purchases.
  if (user.role === "agent" && purchase.agent_id !== user.id) {
    return NextResponse.json({ error: "Purchase not found." }, { status: 404 });
  }

  const entry =
    purchase.status === "recorded" ? getLedgerEntryForPurchase(purchase.id) ?? null : null;
  return NextResponse.json({ purchase, entry });
}
