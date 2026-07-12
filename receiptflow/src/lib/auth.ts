import { cookies, headers } from "next/headers";
import { getUser, getUserByToken, type User } from "./db";

// Resolves the signed-in user from either a Bearer token (mobile apps) or the
// httpOnly "uid" cookie (web app). Bearer wins when both are present.
export async function currentUser(): Promise<User | null> {
  const h = await headers();
  const authz = h.get("authorization");
  if (authz?.startsWith("Bearer ")) {
    const token = authz.slice(7).trim();
    const user = token ? getUserByToken(token) : undefined;
    if (user) return user;
  }

  const store = await cookies();
  const uid = store.get("uid")?.value;
  if (!uid) return null;
  return getUser(Number(uid)) ?? null;
}
