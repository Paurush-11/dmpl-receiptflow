import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import {
  ACCOUNT_CATEGORIES,
  getLedgerEntryForPurchase,
  getPurchase,
  type LedgerEntry,
  type Purchase,
} from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";
import NavBar from "@/components/NavBar";
import StatusBadge from "@/components/StatusBadge";
import DecisionPanel from "@/components/DecisionPanel";
import RecordPanel from "@/components/RecordPanel";

export const dynamic = "force-dynamic";

export default async function PurchasePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const purchase = getPurchase(Number(id));
  if (!purchase) notFound();
  if (user.role === "agent" && purchase.agent_id !== user.id) notFound();

  const entry = purchase.status === "recorded" ? getLedgerEntryForPurchase(purchase.id) : undefined;
  const receiptUrl = `/api/uploads/${purchase.receipt_file}`;

  return (
    <>
      <NavBar user={user} />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {purchase.vendor} · {formatMoney(purchase.amount_cents)}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Submitted by {purchase.agent_name} on {formatDateTime(purchase.created_at)}
            </p>
          </div>
          <StatusBadge status={purchase.status} />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px]">
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-700">Receipt</h2>
              <a
                href={receiptUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
              >
                Open full size ↗
              </a>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={receiptUrl}
              alt={`Receipt from ${purchase.vendor}`}
              className="w-full rounded-lg border border-slate-100 bg-slate-50 object-contain"
            />
          </section>

          <aside className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold">Details</h3>
              <dl className="mt-3 space-y-2 text-sm">
                <Row label="Vendor" value={purchase.vendor} />
                <Row label="Amount" value={formatMoney(purchase.amount_cents)} />
                <Row label="Agent" value={purchase.agent_name} />
                <Row label="Showroom" value={purchase.showroom || "—"} />
                <Row label="Branch" value={purchase.branch || "—"} />
                <Row label="Department" value={purchase.department || "—"} />
                <Row
                  label="Description"
                  value={purchase.description || "—"}
                />
              </dl>
            </div>

            <Timeline purchase={purchase} entry={entry} />

            {purchase.decision_note && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold">Approver&apos;s note</h3>
                <p className="mt-2 text-sm text-slate-600">{purchase.decision_note}</p>
              </div>
            )}

            {user.role === "approver" && purchase.status === "pending" && (
              <DecisionPanel purchaseId={purchase.id} />
            )}
            {user.role === "accountant" && purchase.status === "approved" && (
              <RecordPanel purchaseId={purchase.id} accounts={ACCOUNT_CATEGORIES} />
            )}

            {entry && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                <h3 className="font-semibold text-emerald-900">Ledger entry #{entry.id}</h3>
                <dl className="mt-3 space-y-2 text-sm text-emerald-900">
                  <Row label="Account" value={entry.account} />
                  <Row label="Memo" value={entry.memo || "—"} />
                  <Row label="Recorded by" value={entry.accountant_name} />
                  <Row label="Recorded on" value={formatDateTime(entry.recorded_at)} />
                </dl>
              </div>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-slate-400">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function Timeline({ purchase, entry }: { purchase: Purchase; entry?: LedgerEntry }) {
  const rejected = purchase.status === "rejected";
  const approved = purchase.status === "approved" || purchase.status === "recorded";
  const recorded = purchase.status === "recorded";

  const steps = [
    {
      title: "Submitted",
      detail: `${purchase.agent_name} · ${formatDateTime(purchase.created_at)}`,
      state: "done" as const,
    },
    {
      title: rejected ? "Rejected" : approved ? "Approved" : "Approval",
      detail:
        purchase.decided_at && purchase.decider_name
          ? `${purchase.decider_name} · ${formatDateTime(purchase.decided_at)}`
          : "Waiting for the approver",
      state: rejected ? ("failed" as const) : approved ? ("done" as const) : ("waiting" as const),
    },
    {
      title: recorded ? "Recorded in books" : "Books",
      detail: recorded
        ? `${entry?.accountant_name ?? "Accountant"} · entry #${entry?.id ?? "—"}`
        : rejected
          ? "Not applicable"
          : "Waiting for the accountant",
      state: recorded ? ("done" as const) : ("waiting" as const),
    },
  ];

  const DOT = {
    done: "bg-emerald-500",
    failed: "bg-rose-500",
    waiting: "bg-slate-300",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="font-semibold">Progress</h3>
      <ol className="mt-4 space-y-4">
        {steps.map((step) => (
          <li key={step.title} className="flex gap-3">
            <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[step.state]}`} />
            <div>
              <p className="text-sm font-medium leading-tight">{step.title}</p>
              <p className="mt-0.5 text-xs text-slate-400">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
