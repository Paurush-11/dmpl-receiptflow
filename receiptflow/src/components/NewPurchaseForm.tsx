"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

export default function NewPurchaseForm({
  showrooms,
  branches,
  departments,
}: {
  showrooms: readonly string[];
  branches: readonly string[];
  departments: readonly string[];
}) {
  const router = useRouter();
  const [vendor, setVendor] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [showroom, setShowroom] = useState(showrooms[0]);
  const [branch, setBranch] = useState(branches[0]);
  const [department, setDepartment] = useState(departments[0]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.files?.[0] ?? null;
    setError("");
    if (next && !ALLOWED_TYPES.includes(next.type)) {
      setError("Receipt must be a PNG, JPEG, or WebP image.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const amountNumber = Number(amount);
    if (!vendor.trim()) {
      setError("Vendor is required.");
      return;
    }
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(amount.trim()) || amountNumber <= 0) {
      setError("Enter a valid amount greater than zero, with at most 2 decimal places.");
      return;
    }
    if (!file) {
      setError("Attach a photo of the receipt.");
      return;
    }
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append("vendor", vendor.trim());
      form.append("amount", amount);
      form.append("description", description.trim());
      form.append("showroom", showroom);
      form.append("branch", branch);
      form.append("department", department);
      form.append("receipt", file);
      const res = await fetch("/api/purchases", { method: "POST", body: form });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong.");
        setSubmitting(false);
        return;
      }
      // Stay disabled until navigation unmounts the form — re-enabling here
      // would let a second click create a duplicate purchase.
      router.push(`/purchases/${data.id}`);
      router.refresh();
    } catch {
      setError("Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Vendor
          <input
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            placeholder="e.g. Croma Electronics"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Amount (₹)
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
          />
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-700">
        What was purchased?
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="Short description of the purchase…"
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
        />
      </label>
      <div className="grid gap-5 sm:grid-cols-3">
        <label className="block text-sm font-medium text-slate-700">
          Showroom
          <select
            value={showroom}
            onChange={(e) => setShowroom(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
          >
            {showrooms.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Branch
          <select
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
          >
            {branches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Department
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div>
        <span className="block text-sm font-medium text-slate-700">Receipt photo</span>
        <label
          htmlFor="receipt-input"
          className="mt-1 flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 text-center hover:border-indigo-400"
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Receipt preview"
              className="max-h-64 rounded-lg object-contain"
            />
          ) : (
            <>
              <span className="text-3xl">🧾</span>
              <span className="mt-2 text-sm font-medium text-slate-600">
                Click to attach the receipt image
              </span>
              <span className="mt-1 text-xs text-slate-400">PNG, JPEG or WebP · max 8 MB</span>
            </>
          )}
        </label>
        <input
          id="receipt-input"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={onFileChange}
          className="sr-only"
        />
        {file && (
          <p className="mt-1.5 text-xs text-slate-500">
            Attached: {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
          </p>
        )}
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 sm:w-auto sm:px-8"
      >
        {submitting ? "Submitting…" : "Submit for approval"}
      </button>
    </form>
  );
}
