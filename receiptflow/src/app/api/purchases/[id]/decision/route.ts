import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { decidePurchase } from "@/lib/db";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  if (user.role !== "approver") {
    return NextResponse.json(
      { error: "Only approvers can decide purchases." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const action = body?.action;
  if (action !== "approve" && action !== "reject") {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : "";
  if (action === "reject" && !note) {
    return NextResponse.json(
      { error: "Add a note so the agent knows why it was rejected." },
      { status: 400 }
    );
  }

  try {
    const purchase = decidePurchase(Number(id), user, action, note);
    return NextResponse.json({ ok: true, status: purchase.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not update the purchase.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
