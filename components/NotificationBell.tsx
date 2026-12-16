"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, ArrowRight, AlertCircle, AlertTriangle } from "lucide-react";
import { useAlerts } from "@/components/AlertsProvider";

const DOT: Record<string, string> = {
  CRITIQUE: "bg-red-500",
  HAUTE: "bg-orange-500",
  MOYENNE: "bg-yellow-400",
};

const timeAgo = (iso: string) => {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "À l'instant";
  if (m < 60) return `Il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h} h`;
  return `Il y a ${Math.floor(h / 24)} j`;
};

export default function NotificationBell() {
  const { unread, urgent, latest, hasNew, clearNew } = useAlerts();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const badgeColor = urgent > 0 ? "bg-red-500" : "bg-blue-500";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => {
          setOpen((o) => !o);
          clearNew();
        }}
        aria-label="Notifications"
        className="relative rounded-xl p-2.5 text-slate-600 ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
      >
        <Bell size={20} className={hasNew ? "animate-bounce" : ""} />
        {unread > 0 && (
          <span
            className={`absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ring-2 ring-white ${badgeColor}`}
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
        {urgent > 0 && (
          <span className="absolute -right-1.5 -top-1.5 h-5 min-w-5 animate-ping rounded-full bg-red-400/60" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-3 w-96 max-w-[92vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-bold text-slate-900">Notifications</p>
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">
              {unread} non lue(s)
            </span>
          </div>

          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
            {latest.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-slate-400">Aucune alerte</p>
            )}
            {latest.map((a) => (
              <Link
                key={a.id}
                href="/alerts"
                onClick={() => setOpen(false)}
                className={`flex gap-3 px-4 py-3 transition-colors hover:bg-slate-50 ${
                  a.isRead ? "opacity-60" : ""
                }`}
              >
                <span
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                    a.isRead ? "bg-slate-300" : DOT[a.severity] ?? "bg-yellow-400"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {a.type === "RISQUE" ? (
                      <AlertTriangle size={13} className="text-slate-400" />
                    ) : (
                      <AlertCircle size={13} className="text-slate-400" />
                    )}
                    <p className="truncate text-sm font-bold text-slate-800">
                      {a.supplier?.name ?? "Fournisseur inconnu"}
                    </p>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{a.message}</p>
                  <p className="mt-1 text-[11px] font-semibold text-slate-400">{timeAgo(a.createdAt)}</p>
                </div>
              </Link>
            ))}
          </div>

          <Link
            href="/alerts"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50 px-4 py-3 text-xs font-bold text-blue-700 hover:bg-blue-50"
          >
            Voir toutes les alertes <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </div>
  );
}