"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { LogOut, Loader2 } from "lucide-react";

export default function LogoutButton() {
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        setPending(true);
        signOut({ callbackUrl: "/login" });
      }}
      className="group inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-bold text-red-600 shadow-sm transition-all hover:border-red-300 hover:bg-red-50 hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
      aria-label="Déconnexion"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      )}
      <span className="hidden sm:inline">{pending ? "Déconnexion..." : "Déconnexion"}</span>
    </button>
  );
}