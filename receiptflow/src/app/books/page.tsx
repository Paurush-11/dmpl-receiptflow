import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getLedgerEntries } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";
import NavBar from "@/components/NavBar";

export const dynamic = "force-dynamic";

export default async function BooksPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "accountant" && user.role !== "approver") redirect("/");

  const entries = getLedgerEntries();
  const totalCents = entries.reduce((sum, e) => sum + e.amount_cents, 0);

  return (
    <>
      <NavBar user={user} />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Books of the firm</h1>
            <p className="mt-1 text-sm text-slate-500">
              Every approved receipt, posted to the ledger.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-right shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Total recorded
            </p>
            <p className="text-xl font-bold tabular-nums text-emerald-600">
              {formatMoney(totalCents)}
            </p>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {entries.length === 0 ? (
            <p className="p-12 text-center text-sm text-slate-400">
              The ledger is empty — record an approved receipt to make the first entry.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Entry</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Account</th>
                  <th className="px-4 py-3 font-semibold">Vendor / memo</th>
                  <th className="px-4 py-3 font-semibold">Branch / dept</th>
                  <th className="px-4 py-3 font-semibold">Agent</th>
                  <th className="px-4 py-3 font-semibold">Receipt</th>
                  <th className="px-4 py-3 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium">#{e.id}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {formatDateTime(e.recorded_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {e.account}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium">{e.vendor}</span>
                      <span className="block max-w-64 truncate text-xs text-slate-400">
                        {e.memo || e.description}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {e.branch || "—"}
                      <span className="block text-xs text-slate-400">{e.department || ""}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{e.agent_name}</td>
                    <td className="px-4 py-3">
                      <a
                        href={`/api/uploads/${e.receipt_file}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-indigo-600 hover:text-indigo-800"
                      >
                        View ↗
                      </a>
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">
                      {formatMoney(e.amount_cents)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50">
                  <td colSpan={7} className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Total
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">
                    {formatMoney(totalCents)}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </main>
    </>
  );
}
