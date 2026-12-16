"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCheck, Loader2 } from "lucide-react";
import { emitAlertsChanged } from "@/lib/alerts-events";

// ⚠️ Doit correspondre EXACTEMENT au dossier de ta route :
// app/api/alerts/mark-read/route.ts  ->  "/api/alerts/mark-read"
const MARK_READ_URL = "/api/alerts/mark-read";

async function markRead(
  payload: { id: string | number } | { all: true }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(MARK_READ_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) return { ok: true };

    const text = await res.text().catch(() => "");
    console.error("mark-read", res.status, text);
    if (res.status === 404) return { ok: false, error: `Route introuvable (404) : ${MARK_READ_URL}` };
    if (res.status === 401 || res.status === 403) return { ok: false, error: "Accès refusé (auth/proxy)" };
    if (res.status === 400) return { ok: false, error: "Requête refusée (400) : vérifie le type de l'id" };
    return { ok: false, error: `Erreur serveur (${res.status})` };
  } catch (e) {
    console.error("mark-read réseau", e);
    return { ok: false, error: "Erreur réseau" };
  }
}

export function MarkReadButton({ id }: { id: string | number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          const r = await markRead({ id });
          setLoading(false);
          if (r.ok) {
            router.refresh();
            emitAlertsChanged();
          } else {
            setError(r.error ?? "Échec");
          }
        }}
        className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200 transition-colors hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-200 disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        Marquer comme lu
      </button>
      {error && <span className="text-xs font-semibold text-red-600">{error}</span>}
    </>
  );
}

export function MarkAllReadButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          const r = await markRead({ all: true });
          setLoading(false);
          if (r.ok) {
            router.refresh();
            emitAlertsChanged();
          } else {
            setError(r.error ?? "Échec");
          }
        }}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? <Loader2 size={16} className="animate-spin" /> : <CheckCheck size={16} />}
        Tout marquer comme lu
      </button>
      {error && <span className="text-xs font-semibold text-red-600">{error}</span>}
    </div>
  );
}