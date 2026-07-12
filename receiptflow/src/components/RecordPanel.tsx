"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RecordPanel({
  purchaseId,
  accounts,
}: {
  purchaseId: number;
  accounts: readonly string[];
}) {
  const router = useRouter();
  const [account, setAccount] = useState(accounts[0]);
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function record() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/purchases/${purchaseId}/record`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, memo }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong.");
        setBusy(false);
        return;
      }
      // Stay disabled until router.refresh() swaps this panel out —
      // re-enabling here lets a double click hit the 409 guard.
      router.refresh();
    } catch {
      setError("Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="font-semibold">Record in the books</h3>
      <p className="mt-1 text-sm text-slate-500">
        Post this approved receipt to the firm&apos;s ledger.
      </p>
      <label className="mt-3 block text-sm font-medium text-slate-700">
        Expense account
        <select
          value={account}
          onChange={(e) => setAccount(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
        >
          {accounts.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-3 block text-sm font-medium text-slate-700">
        Memo
        <input
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="Optional memo for the ledger…"
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
        />
      </label>
      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      <button
        onClick={record}
        disabled={busy}
        className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {busy ? "Recording…" : "Record entry"}
      </button>
    </div>
  );
}
