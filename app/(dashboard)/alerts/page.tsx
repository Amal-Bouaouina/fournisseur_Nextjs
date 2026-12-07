import { prisma } from "@/lib/prisma";
import {
  AlertCircle, AlertTriangle, CheckCircle, Bell, Calendar, ArrowRight,
  BellRing, Siren, Flame, Info, Inbox,
} from "lucide-react";
import Link from "next/link";
import { MarkAllReadButton, MarkReadButton } from "@/components/AlertButtons";

// ✅ SUPPRESSION DE `export const instant = false;`

// Gravité lue dans le champ `severity`
const SEVERITY: Record<
  string,
  { border: string; badge: string; label: string; iconBg: string; iconText: string; glow: string; rank: number }
> = {
  CRITIQUE: { border: "bg-gradient-to-b from-red-500 to-rose-500",     badge: "bg-red-100 text-red-800 ring-red-200",         label: "Critique", iconBg: "bg-red-50",    iconText: "text-red-600",    glow: "bg-red-400/10",    rank: 0 },
  HAUTE:    { border: "bg-gradient-to-b from-orange-500 to-amber-500", badge: "bg-orange-100 text-orange-800 ring-orange-200", label: "Haute",    iconBg: "bg-orange-50", iconText: "text-orange-600", glow: "bg-orange-400/10", rank: 1 },
  MOYENNE:  { border: "bg-gradient-to-b from-yellow-400 to-amber-300", badge: "bg-yellow-100 text-yellow-800 ring-yellow-200", label: "Moyenne",  iconBg: "bg-yellow-50", iconText: "text-yellow-600", glow: "bg-yellow-400/10", rank: 2 },
};

const TYPE_LABEL: Record<string, string> = {
  RISQUE: "Risque de retour",
  QUANTITE: "Quantité manquante",
};

function targetFor(type: string, supplierId: string) {
  if (type === "QUANTITE") return { href: `/alerts/supplier/${supplierId}?type=manquant`, label: "Voir les lignes en manque" };
  if (type === "RISQUE") return { href: `/alerts/supplier/${supplierId}?type=risque`, label: "Voir les lignes à risque" };
  return { href: `/suppliers/${supplierId}`, label: "Voir le fournisseur" };
}

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

export default async function AlertsPage() {
  const rows = await prisma.alert.findMany({
    include: { supplier: true },
    orderBy: { createdAt: "desc" },
  });

  // Non lues d'abord, puis par gravité, puis les plus récentes
  const alerts = [...rows].sort((a, b) => {
    if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
    const ra = (SEVERITY[a.severity] ?? SEVERITY.MOYENNE).rank;
    const rb = (SEVERITY[b.severity] ?? SEVERITY.MOYENNE).rank;
    if (ra !== rb) return ra - rb;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const unread = alerts.filter((a) => !a.isRead);
  const read = alerts.filter((a) => a.isRead);
  const unreadCount = unread.length;

  const countBy = (sev: string) => unread.filter((a) => a.severity === sev).length;
  const stats = [
    { label: "Non lues",  value: unreadCount,          icon: BellRing, chip: "bg-blue-50 ring-blue-100 text-blue-600",       bar: "from-blue-500 to-sky-400" },
    { label: "Critiques", value: countBy("CRITIQUE"),  icon: Siren,    chip: "bg-red-50 ring-red-100 text-red-600",          bar: "from-red-500 to-rose-400" },
    { label: "Hautes",    value: countBy("HAUTE"),     icon: Flame,    chip: "bg-orange-50 ring-orange-100 text-orange-600", bar: "from-orange-500 to-amber-400" },
    { label: "Moyennes",  value: countBy("MOYENNE"),   icon: Info,     chip: "bg-yellow-50 ring-yellow-100 text-yellow-600", bar: "from-yellow-400 to-amber-300" },
  ];

  const renderAlert = (alert: (typeof alerts)[number]) => {
    const sev = SEVERITY[alert.severity] ?? SEVERITY.MOYENNE;
    const target = alert.supplierId ? targetFor(alert.type, alert.supplierId) : null;
    const name = alert.supplier?.name || "Fournisseur inconnu";

    return (
      <div
        key={alert.id}
        className={`group relative overflow-hidden rounded-2xl border bg-white p-5 pl-7 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
          alert.isRead ? "border-slate-200 opacity-60 grayscale-[20%] hover:opacity-100 hover:grayscale-0" : "border-slate-200/80"
        }`}
      >
        {/* Barre de gravité à gauche */}
        <div className={`absolute inset-y-0 left-0 w-1.5 ${alert.isRead ? "bg-slate-200" : sev.border}`} />
        {/* Halo décoratif */}
        {!alert.isRead && (
          <div className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl ${sev.glow}`} />
        )}

        <div className="relative flex items-start gap-4">
          {/* Icône de gravité */}
          <div className={`mt-0.5 shrink-0 rounded-xl p-2.5 ring-1 ring-inset ring-black/5 ${sev.iconBg} ${sev.iconText}`}>
            {alert.type === "RISQUE" ? <AlertTriangle size={20} /> : <AlertCircle size={20} />}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {/* Point bleu si non lu */}
                  {!alert.isRead && <span className="h-2 w-2 animate-pulse rounded-full bg-blue-500" />}

                  {/* Avatar fournisseur + nom */}
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 to-indigo-600 text-[10px] font-bold text-white">
                    {initials(name)}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{name}</h3>

                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset ${sev.badge}`}>
                    {sev.label}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                    {TYPE_LABEL[alert.type] ?? alert.type}
                  </span>
                </div>

                <p className="text-sm font-medium leading-relaxed text-slate-600">{alert.message}</p>
              </div>

              <span className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                <Calendar size={12} />
                {alert.createdAt.toLocaleDateString("fr-FR")}
              </span>
            </div>

            {/* Actions */}
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
              {target && (
                <Link
                  href={target.href}
                  className="group/link inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 ring-1 ring-blue-100 transition-colors hover:bg-blue-100 hover:text-blue-900"
                >
                  {target.label}
                  <ArrowRight size={14} className="transition-transform group-hover/link:translate-x-0.5" />
                </Link>
              )}
              {!alert.isRead && <MarkReadButton id={alert.id} />}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* En-tête */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="relative rounded-xl bg-blue-100 p-3 text-blue-600 ring-1 ring-blue-200">
            <Bell size={28} />
            {unreadCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </div>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Centre de Notifications</h2>
            <p className="mt-1 text-sm font-medium text-slate-500">
              {unreadCount === 0 ? "Vous êtes à jour !" : `Vous avez ${unreadCount} alerte(s) à traiter.`}
            </p>
          </div>
        </div>
        {unreadCount > 0 && <MarkAllReadButton />}
      </div>

      {/* Résumé par gravité */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, chip, bar }) => (
          <div key={label} className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${bar}`} />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                <p className="mt-1.5 text-3xl font-extrabold tabular-nums tracking-tight text-slate-800">{value}</p>
              </div>
              <div className={`rounded-xl p-2.5 ring-1 ${chip}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* État vide */}
      {alerts.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-gradient-to-b from-slate-50 to-white py-20 text-center">
          <div className="mb-4 rounded-full bg-emerald-50 p-5 ring-1 ring-emerald-100">
            <CheckCircle className="h-12 w-12 text-emerald-500" />
          </div>
          <p className="text-lg font-bold text-slate-700">Aucune alerte active</p>
          <p className="mt-1 text-sm text-slate-500">Importez des données pour que l'IA analyse vos fournisseurs.</p>
        </div>
      )}

      {/* Section : À traiter */}
      {unread.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">À traiter</h3>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-700">{unread.length}</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>
          <div className="space-y-4">{unread.map(renderAlert)}</div>
        </section>
      )}

      {/* Section : Déjà traitées */}
      {read.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-400">
              <Inbox size={15} /> Déjà traitées
            </h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-500">{read.length}</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>
          <div className="space-y-4">{read.map(renderAlert)}</div>
        </section>
      )}
    </div>
  );
}