"use client";

import { useCallback, useEffect, useState } from "react";
import RoleBadge from "./RoleBadge";
import type { Role } from "@/lib/db";

interface CodeRow {
  code: string;
  role: Role;
  created_at: string;
  used_by: number | null;
  used_at: string | null;
  used_by_name: string | null;
}

const ROLES: Role[] = ["agent", "approver", "accountant", "admin"];

export default function EnrollmentCodes() {
  const [codes, setCodes] = useState<CodeRow[]>([]);
  const [role, setRole] = useState<Role>("agent");
  const [latest, setLatest] = useState<CodeRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/codes", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setCodes(data.codes);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Could not generate a code.");
        return;
      }
      setLatest(data.code);
      load();
    } catch {
      setError("Could not generate a code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="font-semibold">Enrollment codes</h3>
      <p className="mt-1 text-sm text-slate-500">
        Generate a 6-digit code for a role and share it. Whoever enters it joins with that role.
      </p>

      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium text-slate-700">
          Role
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm capitalize focus:border-indigo-400 focus:outline-none"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={generate}
          disabled={busy}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {busy ? "Generating…" : "Generate code"}
        </button>
      </div>

      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}

      {latest && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-indigo-500">
              New {latest.role} code
            </p>
            <p className="font-mono text-2xl font-bold tracking-widest text-indigo-700">
              {latest.code}
            </p>
          </div>
          <span className="text-xs text-indigo-500">Share this once — it works a single time.</span>
        </div>
      )}

      {codes.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 text-sm">
          {codes.map((c) => (
            <li key={c.code} className="flex items-center justify-between py-2">
              <span className="font-mono text-base font-semibold tracking-widest text-slate-700">
                {c.code}
              </span>
              <span className="flex items-center gap-3">
                <RoleBadge role={c.role} />
                {c.used_by ? (
                  <span className="text-xs text-slate-400">used by {c.used_by_name}</span>
                ) : (
                  <span className="text-xs font-medium text-emerald-600">available</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
