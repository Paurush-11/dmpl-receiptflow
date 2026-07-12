import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { listNotifications, unreadCount } from "@/lib/db";

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  return NextResponse.json({
    notifications: listNotifications(user.id),
    unread: unreadCount(user.id),
  });
}
