import { redirect } from "next/navigation";
import { getDemoUsers } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import AuthPanel from "@/components/AuthPanel";
import LoginPicker from "@/components/LoginPicker";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await currentUser();
  if (user) redirect("/");
  const demoUsers = getDemoUsers();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white">
          R
        </div>
        <h1 className="text-2xl font-bold tracking-tight">DMPLreceiptflow</h1>
        <p className="mt-2 max-w-sm text-sm text-slate-500">
          Purchases get approved, receipts get recorded — nothing slips through.
        </p>
      </div>

      <AuthPanel />

      <div className="my-7 flex w-full max-w-sm items-center gap-3">
        <span className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
          or try a demo account
        </span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <LoginPicker users={demoUsers} />

      <p className="mt-8 max-w-sm text-center text-xs text-slate-400">
        New accounts are created by an administrator. Admins sign in with their username and
        password, then add users from the Users page.
      </p>
    </main>
  );
}
