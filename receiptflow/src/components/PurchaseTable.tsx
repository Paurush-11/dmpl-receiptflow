import Link from "next/link";
import type { Purchase } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";
import StatusBadge from "./StatusBadge";

export default function PurchaseTable({
  purchases,
  showAgent = false,
  emptyMessage = "No purchases yet.",
}: {
  purchases: Purchase[];
  showAgent?: boolean;
  emptyMessage?: string;
}) {
  if (purchases.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
        {emptyMessage}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-4 py-3 font-semibold">Vendor</th>
            {showAgent && <th className="px-4 py-3 font-semibold">Agent</th>}
            <th className="px-4 py-3 font-semibold">Amount</th>
            <th className="px-4 py-3 font-semibold">Submitted</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {purchases.map((p) => (
            <tr key={p.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
              <td className="px-4 py-3">
                <span className="font-medium">{p.vendor}</span>
                {p.description && (
                  <span className="block max-w-60 truncate text-xs text-slate-400">
                    {p.description}
                  </span>
                )}
              </td>
              {showAgent && <td className="px-4 py-3 text-slate-600">{p.agent_name}</td>}
              <td className="px-4 py-3 font-medium tabular-nums">{formatMoney(p.amount_cents)}</td>
              <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                {formatDateTime(p.created_at)}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={p.status} />
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/purchases/${p.id}`}
                  className="font-medium text-indigo-600 hover:text-indigo-800"
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
