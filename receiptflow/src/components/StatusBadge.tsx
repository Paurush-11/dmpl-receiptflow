import type { PurchaseStatus } from "@/lib/db";

const STYLES: Record<PurchaseStatus, { label: string; className: string }> = {
  pending: { label: "Awaiting approval", className: "bg-amber-100 text-amber-800" },
  approved: { label: "Approved · to record", className: "bg-blue-100 text-blue-800" },
  rejected: { label: "Rejected", className: "bg-rose-100 text-rose-700" },
  recorded: { label: "Recorded in books", className: "bg-emerald-100 text-emerald-800" },
};

export default function StatusBadge({ status }: { status: PurchaseStatus }) {
  const { label, className } = STYLES[status];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}
    >
      {label}
    </span>
  );
}
