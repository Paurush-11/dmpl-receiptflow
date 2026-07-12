import Link from "next/link";
import type { User } from "@/lib/db";
import NotificationBell from "./NotificationBell";
import LogoutButton from "./LogoutButton";
import RoleBadge from "./RoleBadge";

const LINKS: Record<User["role"], { href: string; label: string }[]> = {
  agent: [
    { href: "/", label: "My purchases" },
    { href: "/purchases/new", label: "New purchase" },
  ],
  approver: [
    { href: "/", label: "Approvals" },
    { href: "/books", label: "Books" },
  ],
  accountant: [
    { href: "/", label: "To record" },
    { href: "/books", label: "Books" },
  ],
  admin: [{ href: "/", label: "Users" }],
};

export default function NavBar({ user }: { user: User }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm text-white">
              D
            </span>
            DMPLreceiptflow
          </Link>
          <nav className="flex items-center gap-1">
            {LINKS[user.role].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell />
          <div className="hidden items-center gap-2 sm:flex">
            <span className="text-sm font-medium">{user.name}</span>
            <RoleBadge role={user.role} />
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
