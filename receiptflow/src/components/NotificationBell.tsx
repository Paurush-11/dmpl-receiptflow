"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { timeAgo } from "@/lib/format";

interface Item {
  id: number;
  purchase_id: number | null;
  message: string;
  read: number;
  created_at: string;
}

export default function NotificationBell() {
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Sequence number so a slow poll response can't overwrite fresher state.
  const seqRef = useRef(0);
  const openRef = useRef(false);
  const router = useRouter();

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (seq !== seqRef.current) return;
      setItems(data.notifications);
      if (openRef.current && data.unread > 0) {
        // The panel is open, so the user is seeing these now — mark them
        // read on the server but keep them highlighted in the open list.
        setUnread(0);
        fetch("/api/notifications/read", { method: "POST" }).catch(() => {});
      } else {
        setUnread(data.unread);
      }
    } catch {
      // network hiccup — next poll will retry
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        openRef.current = false;
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function toggle() {
    const next = !open;
    setOpen(next);
    openRef.current = next;
    if (next) load();
  }

  function openItem(item: Item) {
    setOpen(false);
    openRef.current = false;
    if (item.purchase_id) {
      router.push(`/purchases/${item.purchase_id}`);
      router.refresh();
    }
  }

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        onClick={toggle}
        aria-label="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-30 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 px-4 py-2.5 text-sm font-semibold">
            Notifications
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-slate-400">
                Nothing here yet.
              </li>
            )}
            {items.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => openItem(item)}
                  className={`block w-full border-b border-slate-50 px-4 py-3 text-left text-sm hover:bg-slate-50 ${
                    item.read ? "text-slate-500" : "font-medium text-slate-800"
                  }`}
                >
                  <span className="block">{item.message}</span>
                  <span className="mt-1 block text-xs text-slate-400">
                    {timeAgo(item.created_at)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
