"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RoleBadge from "./RoleBadge";
import type { Role } from "@/lib/db";

export default function JoinForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [codeError, setCodeError] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // As soon as a full 6-digit code is entered, reveal the role it assigns.
  useEffect(() => {
    setRole(null);
    setCodeError("");
    if (!/^\d{6}$/.test(code)) return;
    const controller = new AbortController();
    fetch(`/api/enroll/check?code=${code}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (res.ok) setRole(data.role);
        else setCodeError(data?.error ?? "That code isn't valid.");
      })
      .catch(() => {});
    return () => controller.abort();
  }, [code]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!role) {
      setError("Enter a valid 6-digit code first.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name, username, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Could not complete enrollment.");
        setBusy(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not complete enrollment.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-3">
      <label className="block text-sm font-medium text-slate-700">
        Enrollment code
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          placeholder="6-digit code"
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-center font-mono text-lg tracking-widest focus:border-indigo-400 focus:outline-none"
        />
      </label>
      {codeError && <p className="text-sm text-rose-600">{codeError}</p>}
      {role && (
        <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          You&apos;ll join as <RoleBadge role={role} />
        </p>
      )}

      <label className="block text-sm font-medium text-slate-700">
        Full name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none"
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Choose a username
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoCapitalize="none"
          placeholder="username"
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none"
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Choose a password
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          placeholder="at least 6 characters"
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none"
        />
      </label>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <button
        type="submit"
        disabled={busy || !role}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {busy ? "Joining…" : "Join"}
      </button>
    </form>
  );
}
