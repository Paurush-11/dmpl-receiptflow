import type { Role } from "@/lib/db";

const STYLES: Record<Role, string> = {
  agent: "bg-sky-100 text-sky-700",
  approver: "bg-violet-100 text-violet-700",
  accountant: "bg-emerald-100 text-emerald-700",
  admin: "bg-slate-200 text-slate-700",
};

export default function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STYLES[role]}`}
    >
      {role}
    </span>
  );
}
