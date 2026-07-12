import Link from "next/link";
import type { Purchase } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";

export default function QueueCard({
  purchase,
  actionLabel,
}: {
  purchase: Purchase;
  actionLabel: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/uploads/${purchase.receipt_file}`}
        alt={`Receipt from ${purchase.vendor}`}
        className="h-40 w-full border-b border-slate-100 bg-slate-100 object-cover"
      />
      <div className="p-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate font-semibold">{purchase.vendor}</span>
          <span className="shrink-0 font-semibold tabular-nums">
            {formatMoney(purchase.amount_cents)}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 min-h-10 text-sm text-slate-500">
          {purchase.description || "No description provided."}
        </p>
        <p className="mt-2 text-xs text-slate-400">
          {purchase.agent_name} · {formatDateTime(purchase.created_at)}
        </p>
        <Link
          href={`/purchases/${purchase.id}`}
          className="mt-3 block rounded-lg bg-indigo-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-indigo-700"
        >
          {actionLabel}
        </Link>
      </div>
    </div>
  );
}
