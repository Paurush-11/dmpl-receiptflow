import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import {
  getLedgerEntries,
  listPurchases,
  listRecentlyDecided,
  type Purchase,
  type User,
} from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";
import NavBar from "@/components/NavBar";
import PurchaseTable from "@/components/PurchaseTable";
import QueueCard from "@/components/QueueCard";
import AdminUsers from "@/components/AdminUsers";
import EnrollmentCodes from "@/components/EnrollmentCodes";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await currentUser();
  if (!user) redirect("/login");

  return (
    <>
      <NavBar user={user} />
      <main className="mx-auto max-w-6xl px-6 py-8">
        {user.role === "agent" && <AgentDashboard user={user} />}
        {user.role === "approver" && <ApproverDashboard />}
        {user.role === "accountant" && <AccountantDashboard />}
        {user.role === "admin" && <AdminDashboard />}
      </main>
    </>
  );
}

function AdminDashboard() {
  return (
    <>
      <h1 className="text-xl font-bold tracking-tight">Users</h1>
      <p className="mt-1 text-sm text-slate-500">
        Create accounts for your team and assign each person a role.
      </p>
      <div className="mt-6">
        <EnrollmentCodes />
      </div>
      <div className="mt-6">
        <AdminUsers />
      </div>
    </>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${accent ?? ""}`}>{value}</p>
    </div>
  );
}

function AgentDashboard({ user }: { user: User }) {
  const purchases = listPurchases({ agentId: user.id });
  const count = (status: Purchase["status"]) =>
    purchases.filter((p) => p.status === status).length;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">My purchases</h1>
          <p className="mt-1 text-sm text-slate-500">
            Submit a purchase with its receipt and track it through approval and the books.
          </p>
        </div>
        <Link
          href="/purchases/new"
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + New purchase
        </Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Awaiting approval" value={String(count("pending"))} accent="text-amber-600" />
        <StatCard label="Approved" value={String(count("approved"))} accent="text-blue-600" />
        <StatCard label="Recorded in books" value={String(count("recorded"))} accent="text-emerald-600" />
        <StatCard label="Rejected" value={String(count("rejected"))} accent="text-rose-600" />
      </div>
      <div className="mt-6">
        <PurchaseTable
          purchases={purchases}
          emptyMessage="No purchases yet — submit your first one."
        />
      </div>
    </>
  );
}

function ApproverDashboard() {
  const pending = listPurchases({ status: "pending" });
  const decided = listRecentlyDecided(8);

  return (
    <>
      <h1 className="text-xl font-bold tracking-tight">Awaiting your approval</h1>
      <p className="mt-1 text-sm text-slate-500">
        Review each receipt, then approve it for the books or reject it.
      </p>
      {pending.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
          All caught up — nothing waiting for approval.
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pending.map((p) => (
            <QueueCard key={p.id} purchase={p} actionLabel="Review receipt" />
          ))}
        </div>
      )}
      <h2 className="mt-10 text-base font-semibold">Recently decided</h2>
      <div className="mt-3">
        <PurchaseTable purchases={decided} showAgent emptyMessage="No decisions yet." />
      </div>
    </>
  );
}

function AccountantDashboard() {
  const toRecord = listPurchases({ status: "approved" });
  const entries = getLedgerEntries();
  const totalCents = entries.reduce((sum, e) => sum + e.amount_cents, 0);

  return (
    <>
      <h1 className="text-xl font-bold tracking-tight">Ready to record</h1>
      <p className="mt-1 text-sm text-slate-500">
        Approved receipts land here — post each one to the firm&apos;s books.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Waiting to record" value={String(toRecord.length)} accent="text-blue-600" />
        <StatCard label="Ledger entries" value={String(entries.length)} />
        <StatCard label="Total recorded" value={formatMoney(totalCents)} accent="text-emerald-600" />
      </div>
      {toRecord.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
          Nothing waiting — approved receipts will appear here.
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {toRecord.map((p) => (
            <QueueCard key={p.id} purchase={p} actionLabel="Record in books" />
          ))}
        </div>
      )}
      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-base font-semibold">Latest ledger entries</h2>
        <Link href="/books" className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
          Open the books →
        </Link>
      </div>
      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {entries.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-400">The ledger is empty.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Entry</th>
                <th className="px-4 py-3 font-semibold">Account</th>
                <th className="px-4 py-3 font-semibold">Vendor</th>
                <th className="px-4 py-3 font-semibold">Recorded</th>
                <th className="px-4 py-3 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {entries.slice(0, 8).map((e) => (
                <tr key={e.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-3 font-medium">#{e.id}</td>
                  <td className="px-4 py-3 text-slate-600">{e.account}</td>
                  <td className="px-4 py-3 text-slate-600">{e.vendor}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                    {formatDateTime(e.recorded_at)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {formatMoney(e.amount_cents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
