"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

async function markRead(payload: { id?: string; all?: boolean }) {
  const res = await fetch("/api/alerts/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Impossible de marquer l'alerte comme lue.");
  // Prévient la cloche du header : le compteur se met à jour immédiatement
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
      className="text-sm text-slate-600 hover:text-slate-900 hover:underline disabled:opacity-50"
    >
      {pending ? "Enregistrement..." : "Marquer comme lue"}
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
      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium disabled:opacity-50"
    >
      {pending ? "Enregistrement..." : "Tout marquer comme lu"}
    </button>
  );
}