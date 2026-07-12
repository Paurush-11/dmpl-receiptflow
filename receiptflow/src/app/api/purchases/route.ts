import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { currentUser } from "@/lib/auth";
import {
  BRANCHES,
  createPurchase,
  DEPARTMENTS,
  listPurchases,
  listRecentlyDecided,
  SHOWROOMS,
  uploadsDir,
  type PurchaseStatus,
} from "@/lib/db";

const EXTENSIONS: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};
const MAX_SIZE = 8 * 1024 * 1024;
const STATUSES: PurchaseStatus[] = ["pending", "approved", "rejected", "recorded"];

// Role-scoped listing for the mobile app.
//   ?status=pending         filter by status
//   ?view=decided           recently-decided (approver/accountant queues)
// Agents are always restricted to their own purchases.
export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const view = searchParams.get("view");
  const statusParam = searchParams.get("status");
  const status = STATUSES.includes(statusParam as PurchaseStatus)
    ? (statusParam as PurchaseStatus)
    : undefined;

  if (view === "decided" && user.role !== "agent") {
    return NextResponse.json({ purchases: listRecentlyDecided(50) });
  }

  const filter = user.role === "agent" ? { agentId: user.id, status } : { status };
  return NextResponse.json({ purchases: listPurchases(filter) });
}

export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  if (user.role !== "agent") {
    return NextResponse.json({ error: "Only agents can submit purchases." }, { status: 403 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
  }

  const vendor = String(form.get("vendor") ?? "").trim().slice(0, 120);
  const description = String(form.get("description") ?? "").trim().slice(0, 1000);
  const amountRaw = String(form.get("amount") ?? "").trim();
  const showroom = String(form.get("showroom") ?? "");
  const branch = String(form.get("branch") ?? "");
  const department = String(form.get("department") ?? "");
  const receipt = form.get("receipt");

  if (!vendor) {
    return NextResponse.json({ error: "Vendor is required." }, { status: 400 });
  }
  if (!(SHOWROOMS as readonly string[]).includes(showroom)) {
    return NextResponse.json({ error: "Pick a valid showroom." }, { status: 400 });
  }
  if (!(BRANCHES as readonly string[]).includes(branch)) {
    return NextResponse.json({ error: "Pick a valid branch." }, { status: 400 });
  }
  if (!(DEPARTMENTS as readonly string[]).includes(department)) {
    return NextResponse.json({ error: "Pick a valid department." }, { status: 400 });
  }
  // Whole rupees capped at 9 digits so amount_cents always stays a safe integer.
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(amountRaw)) {
    return NextResponse.json(
      { error: "Enter a valid amount greater than zero, with at most 2 decimal places." },
      { status: 400 }
    );
  }
  const amountCents = Math.round(Number(amountRaw) * 100);
  if (amountCents <= 0) {
    return NextResponse.json(
      { error: "Enter a valid amount greater than zero." },
      { status: 400 }
    );
  }
  if (!(receipt instanceof File) || receipt.size === 0) {
    return NextResponse.json({ error: "Attach a photo of the receipt." }, { status: 400 });
  }
  const ext = EXTENSIONS[receipt.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Receipt must be a PNG, JPEG, or WebP image." },
      { status: 400 }
    );
  }
  if (receipt.size > MAX_SIZE) {
    return NextResponse.json({ error: "Receipt image must be under 8 MB." }, { status: 400 });
  }

  const filename = `${crypto.randomUUID()}${ext}`;
  await fs.promises.writeFile(
    path.join(uploadsDir, filename),
    Buffer.from(await receipt.arrayBuffer())
  );

  const purchase = createPurchase({
    agentId: user.id,
    vendor,
    description,
    amountCents,
    receiptFile: filename,
    showroom,
    branch,
    department,
  });
  return NextResponse.json({ id: purchase.id });
}
