import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { createEnrollmentCode, listEnrollmentCodes, WORKFLOW_ROLES, type Role } from "@/lib/db";

const ISSUABLE_ROLES: Role[] = [...WORKFLOW_ROLES, "admin"];

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admins only." }, { status: 403 });
  return NextResponse.json({ codes: listEnrollmentCodes() });
}

export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admins only." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const role = body?.role as Role;
  if (!ISSUABLE_ROLES.includes(role)) {
    return NextResponse.json({ error: "Pick a valid role." }, { status: 400 });
  }
  const code = createEnrollmentCode(role, user.id);
  return NextResponse.json({ ok: true, code });
}
