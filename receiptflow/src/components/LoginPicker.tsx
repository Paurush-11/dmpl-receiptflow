"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@/lib/db";
import RoleBadge from "./RoleBadge";

const ROLE_BLURBS: Partial<Record<User["role"], string>> = {
  agent: "Submits purchases with a photo of the receipt",
  approver: "Reviews purchases and approves or rejects them",
  accountant: "Records approved receipts in the books of the firm",
};

export default function LoginPicker({ users }: { users: User[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function login(userId: number) {
    setBusyId(userId);
    setError("");
    try {
      const res = await fetch("/api/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Could not sign in.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not sign in. Is the server running?");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="w-full max-w-md space-y-3">
      {users.map((user) => (
        <button
          key={user.id}
          onClick={() => login(user.id)}
          disabled={busyId !== null}
          className="flex w-full items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-indigo-300 hover:shadow disabled:opacity-60"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-base font-bold text-indigo-600">
            {user.name
              .split(" ")
              .map((part) => part[0])
              .join("")}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <span className="font-semibold">{user.name}</span>
              <RoleBadge role={user.role} />
            </span>
            <span className="mt-0.5 block text-sm text-slate-500">
              {ROLE_BLURBS[user.role]}
            </span>
          </span>
          <span className="ml-auto text-slate-300">
            {busyId === user.id ? "…" : "→"}
          </span>
        </button>
      ))}
      {error && <p className="text-center text-sm text-rose-600">{error}</p>}
    </div>
  );
}
