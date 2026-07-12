import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { BRANCHES, DEPARTMENTS, SHOWROOMS } from "@/lib/db";
import NavBar from "@/components/NavBar";
import NewPurchaseForm from "@/components/NewPurchaseForm";

export const dynamic = "force-dynamic";

export default async function NewPurchasePage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "agent") redirect("/");

  return (
    <>
      <NavBar user={user} />
      <main className="mx-auto max-w-2xl px-6 py-8">
        <h1 className="text-xl font-bold tracking-tight">New purchase</h1>
        <p className="mt-1 text-sm text-slate-500">
          Attach the receipt — it goes to an approver, and once approved the accountant records
          it in the books.
        </p>
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <NewPurchaseForm showrooms={SHOWROOMS} branches={BRANCHES} departments={DEPARTMENTS} />
        </div>
      </main>
    </>
  );
}
