import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { ACCOUNT_CATEGORIES, recordPurchase } from "@/lib/db";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  if (user.role !== "accountant") {
    return NextResponse.json(
      { error: "Only accountants can record entries." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const account = typeof body?.account === "string" ? body.account : "";
  if (!(ACCOUNT_CATEGORIES as readonly string[]).includes(account)) {
    return NextResponse.json({ error: "Pick a valid expense account." }, { status: 400 });
  }
  const memo = typeof body?.memo === "string" ? body.memo.trim().slice(0, 500) : "";

  try {
    const entry = recordPurchase(Number(id), user, account, memo);
    return NextResponse.json({ ok: true, entryId: entry.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not record the entry.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
