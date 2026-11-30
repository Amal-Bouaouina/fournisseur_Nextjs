"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Bell, AlertTriangle, CheckCircle } from "lucide-react";

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchData = async () => {
    try {
      const [countRes, latestRes] = await Promise.all([
        fetch("/api/alerts/unread-count", { cache: "no-store" }),
        fetch("/api/alerts/latest", { cache: "no-store" })
      ]);
      if (countRes.ok) {
        const data = await countRes.json();
        setUnread(data.unread);
      }
      if (latestRes.ok) {
        setAlerts(await latestRes.json());
      }
    } catch {}
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    window.addEventListener("alerts:changed", fetchData);
    window.addEventListener("focus", fetchData);
    return () => {
      clearInterval(interval);
      window.removeEventListener("alerts:changed", fetchData);
      window.removeEventListener("focus", fetchData);
    };
  }, []);

  // Fermer le menu si on clique à côté
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bouton Cloche */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative rounded-full p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      >
        <Bell size={22} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-bold text-white bg-red-600">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {/* Menu déroulant */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg border border-slate-200 z-50 overflow-hidden">
          <div className="p-3 bg-slate-50 border-b flex justify-between items-center">
            <h3 className="font-bold text-slate-800">Notifications</h3>
            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">{unread} non lues</span>
          </div>
          
          <div className="max-h-[300px] overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="p-4 text-center text-slate-500 text-sm flex flex-col items-center">
                <CheckCircle className="text-green-500 mb-2" size={24} />
                Aucune alerte pour le moment.
              </div>
            ) : (
              alerts.map((alert) => (
                <Link
                  key={alert.id}
                  href={`/suppliers/${alert.supplierId}?focus=${alert.type === "QUANTITE" ? "manquant" : "risque"}`}
                  onClick={() => setIsOpen(false)}
                  className="block p-3 border-b hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className={`mt-0.5 shrink-0 ${alert.severity === "CRITIQUE" ? "text-red-500" : "text-orange-500"}`} size={16} />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{alert.supplier?.name}</p>
                      <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{alert.message}</p>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>

          <Link
            href="/alerts"
            onClick={() => setIsOpen(false)}
            className="block p-3 text-center text-sm text-blue-600 font-medium bg-slate-50 hover:bg-slate-100 border-t"
          >
            Voir tout le centre de notifications
          </Link>
        </div>
      )}
    </div>
  );
}