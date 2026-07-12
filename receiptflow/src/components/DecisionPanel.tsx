"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DecisionPanel({ purchaseId }: { purchaseId: number }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState("");

  async function decide(action: "approve" | "reject") {
    if (action === "reject" && !note.trim()) {
      setError("Add a note so the agent knows why it was rejected.");
      return;
    }
    setBusy(action);
    setError("");
    try {
      const res = await fetch(`/api/purchases/${purchaseId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong.");
        setBusy(null);
        return;
      }
      // Stay disabled until router.refresh() swaps this panel out —
      // re-enabling here lets a double click hit the 409 guard.
      router.refresh();
    } catch {
      setError("Something went wrong.");
      setBusy(null);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="font-semibold">Your decision</h3>
      <p className="mt-1 text-sm text-slate-500">
        Check the receipt against the purchase details, then approve or reject.
      </p>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note for the agent (required when rejecting)…"
        rows={2}
        className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
      />
      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      <div className="mt-3 flex gap-3">
        <button
          onClick={() => decide("approve")}
          disabled={busy !== null}
          className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {busy === "approve" ? "Approving…" : "Approve"}
        </button>
        <button
          onClick={() => decide("reject")}
          disabled={busy !== null}
          className="flex-1 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
        >
          {busy === "reject" ? "Rejecting…" : "Reject"}
        </button>
      </div>
    </div>
  );
}
