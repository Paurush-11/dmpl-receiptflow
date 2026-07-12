"use client";

import { useState } from "react";
import LoginForm from "./LoginForm";
import JoinForm from "./JoinForm";

export default function AuthPanel() {
  const [tab, setTab] = useState<"signin" | "join">("signin");

  return (
    <div className="w-full max-w-sm">
      <div className="mb-4 grid grid-cols-2 rounded-lg border border-slate-200 bg-slate-100 p-1 text-sm font-medium">
        <button
          onClick={() => setTab("signin")}
          className={`rounded-md py-1.5 ${
            tab === "signin" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
          }`}
        >
          Sign in
        </button>
        <button
          onClick={() => setTab("join")}
          className={`rounded-md py-1.5 ${
            tab === "join" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
          }`}
        >
          Join with a code
        </button>
      </div>
      {tab === "signin" ? <LoginForm /> : <JoinForm />}
    </div>
  );
}
