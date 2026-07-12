import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { createUser, listAllUsers, WORKFLOW_ROLES, type Role } from "@/lib/db";

const CREATABLE_ROLES: Role[] = [...WORKFLOW_ROLES, "admin"];
const USERNAME_RE = /^[a-zA-Z0-9._-]{3,30}$/;

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }
  return NextResponse.json({ users: listAllUsers() });
}

export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 80) : "";
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const role = body?.role as Role;

  if (!name) return NextResponse.json({ error: "Name is required." }, { status: 400 });
  if (!USERNAME_RE.test(username)) {
    return NextResponse.json(
      { error: "Username must be 3–30 characters: letters, numbers, . _ or -" },
      { status: 400 }
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters." },
      { status: 400 }
    );
  }
  if (!CREATABLE_ROLES.includes(role)) {
    return NextResponse.json({ error: "Pick a valid role." }, { status: 400 });
  }

  try {
    const created = createUser({ name, username, password, role });
    return NextResponse.json({ ok: true, user: created });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not create the user.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
