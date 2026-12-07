"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCheck, Loader2 } from "lucide-react";

async function markRead(payload: { id?: string; all?: boolean }) {
  const res = await fetch("/api/alerts/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Impossible de marquer l'alerte comme lue.");
  window.dispatchEvent(new Event("alerts:changed"));
}

export function MarkReadButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await markRead({ id });
          router.refresh();
        })
      }
      className="group inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition-all hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? (
        <Loader2 size={14} className="animate-spin text-slate-400" />
      ) : (
        <Check size={14} className="text-slate-400 transition-colors group-hover:text-emerald-600" />
      )}
      {pending ? "En cours..." : "Marquer comme lue"}
    </button>
  );
}

export function MarkAllReadButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await markRead({ all: true });
          router.refresh();
        })
      }
      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/30 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      {pending ? <Loader2 size={16} className="animate-spin" /> : <CheckCheck size={16} />}
      {pending ? "Enregistrement..." : "Tout marquer comme lu"}
    </button>
  );
}