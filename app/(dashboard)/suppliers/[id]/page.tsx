import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft, Filter, Award, Package, PackageX, ShieldAlert, ShieldCheck,
  AlertTriangle, History, Undo2, LayoutList,
} from "lucide-react";
import { notFound } from "next/navigation";

// Seuils d'affichage : à garder alignés avec l'API (main.py) et le dashboard
const RISK_HIGH = 5;
const RISK_CRITICAL = 8;

const fmt = (v: number | null | undefined, digits = 2) =>
  v == null || Number.isNaN(v) ? "—" : v.toFixed(digits);

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

function riskClass(p: number | null) {
  if (p == null) return "bg-slate-100 text-slate-500 border-slate-200";
  if (p >= RISK_CRITICAL) return "bg-red-100 text-red-800 border-red-200";
  if (p >= RISK_HIGH) return "bg-orange-100 text-orange-800 border-orange-200";
  return "bg-emerald-100 text-emerald-800 border-emerald-200";
}

/* Pastille de statut global affichée dans l'en-tête */
function riskStatus(p: number | null) {
  if (p == null) return { label: "Risque non calculé", cls: "bg-slate-100 text-slate-500 border-slate-200", Icon: ShieldAlert };
  if (p >= RISK_CRITICAL) return { label: "Risque critique", cls: "bg-red-50 text-red-700 border-red-200", Icon: AlertTriangle };
  if (p >= RISK_HIGH) return { label: "Risque élevé", cls: "bg-orange-50 text-orange-700 border-orange-200", Icon: AlertTriangle };
  return { label: "Risque faible", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", Icon: ShieldCheck };
}

type Tone = "blue" | "emerald" | "orange" | "red";

// Classes écrites en entier pour que Tailwind les détecte
const TONES: Record<Tone, { bar: string; chip: string; icon: string; glow: string; value: string }> = {
  blue:    { bar: "from-blue-500 to-sky-400",     chip: "bg-blue-50 ring-blue-100",       icon: "text-blue-600",    glow: "bg-blue-400/10",    value: "text-slate-900" },
  emerald: { bar: "from-emerald-500 to-teal-400", chip: "bg-emerald-50 ring-emerald-100", icon: "text-emerald-600", glow: "bg-emerald-400/10", value: "text-emerald-700" },
  orange:  { bar: "from-orange-500 to-amber-400", chip: "bg-orange-50 ring-orange-100",   icon: "text-orange-600",  glow: "bg-orange-400/10",  value: "text-orange-600" },
  red:     { bar: "from-red-500 to-rose-400",     chip: "bg-red-50 ring-red-100",         icon: "text-red-600",     glow: "bg-red-400/10",     value: "text-red-600" },
};

function KpiCard({
  label, value, hint, icon: Icon, tone,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ElementType;
  tone: Tone;
}) {
  const t = TONES[tone];
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${t.bar}`} />
      <div className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl ${t.glow}`} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
          <p className={`mt-2 text-3xl font-extrabold tabular-nums tracking-tight ${t.value}`}>{value}</p>
          {hint && <p className="mt-1.5 text-[11px] font-medium text-slate-400">{hint}</p>}
        </div>
        <div className={`rounded-xl p-2.5 ring-1 transition-transform duration-300 group-hover:scale-110 ${t.chip}`}>
          <Icon className={`h-5 w-5 ${t.icon}`} />
        </div>
      </div>
    </div>
  );
}

/* En-tête de carte de tableau */
function TableHeader({
  title, subtitle, icon: Icon, chip, iconCls,
}: {
  title: string;
  subtitle?: string;
  icon: React.ElementType;
  chip: string;
  iconCls: string;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 px-6 pb-4 pt-7">
      <div className={`rounded-xl p-2.5 ring-1 ${chip}`}>
        <Icon className={`h-5 w-5 ${iconCls}`} />
      </div>
      <div>
        <h3 className="text-lg font-bold leading-tight text-slate-800">{title}</h3>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Contenu : lit params, searchParams et Prisma (dans le Suspense)     */
/* ------------------------------------------------------------------ */
async function SupplierDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ focus?: string }>;
}) {
  const { id } = await params;
  const { focus } = await searchParams;

  const supplier = await prisma.supplier.findUnique({
    where: { id },
    include: {
      receptions: { orderBy: { dateCreation: "desc" } },
      returns: { orderBy: { dateRetour: "desc" } },
    },
  });

  if (!supplier) {
    notFound();
  }

  const mode = focus === "manquant" || focus === "risque" ? focus : null;
  const all = supplier.receptions;

  // Vue filtrée
  let receptions = all;
  if (mode === "manquant") {
    receptions = all
      .filter((r) => r.qteRecue < r.qteCommandee)
      .sort((a, b) => b.qteCommandee - b.qteRecue - (a.qteCommandee - a.qteRecue));
  } else if (mode === "risque") {
    receptions = all
      .filter((r) => r.riskIA != null)
      .sort((a, b) => (b.riskIA ?? 0) - (a.riskIA ?? 0))
      .slice(0, 10);
  }

  const qteCmd = all.reduce((t, r) => t + r.qteCommandee, 0);
  const qteRecue = all.reduce((t, r) => t + r.qteRecue, 0);
  const qteManquante = Math.max(qteCmd - qteRecue, 0);
  const tauxRecep = qteCmd > 0 ? (qteRecue / qteCmd) * 100 : null;

  const bannerText =
    mode === "manquant"
      ? `Lignes avec une quantité manquante : ${receptions.length} sur ${all.length}, de la plus grave à la moins grave.`
      : mode === "risque"
      ? `Les ${receptions.length} lignes au risque de retour le plus élevé selon le modèle, sur ${all.length} lignes.`
      : null;

  const status = riskStatus(supplier.iaTauxRetour);

  const th = "px-5 py-3.5 text-[11px] uppercase tracking-wider font-semibold text-slate-500 whitespace-nowrap bg-slate-50/90";
  const td = "px-5 py-3.5 text-sm";

  const tabs = [
    { key: null, label: "Tout l'historique", href: `/suppliers/${supplier.id}`, Icon: LayoutList },
    { key: "manquant", label: "Manquants", href: `/suppliers/${supplier.id}?focus=manquant`, Icon: PackageX },
    { key: "risque", label: "Top risque IA", href: `/suppliers/${supplier.id}?focus=risque`, Icon: ShieldAlert },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* En-tête */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/suppliers"
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition-all hover:bg-slate-50 hover:text-blue-600 hover:shadow-md"
            aria-label="Retour à la liste des fournisseurs"
          >
            <ArrowLeft size={20} />
          </Link>
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-lg font-extrabold text-white shadow-md ring-4 ring-blue-50">
            {initials(supplier.name)}
          </span>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">{supplier.name}</h2>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-500">
              Type de fournisseur
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">
                {supplier.type}
              </span>
            </p>
          </div>
        </div>

        <span className={`inline-flex w-fit items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold shadow-sm ${status.cls}`}>
          <status.Icon size={16} />
          {status.label}
        </span>
      </div>

      {/* Indicateurs clés */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Score de confiance"
          value={supplier.scoreGlobal != null ? `${supplier.scoreGlobal.toFixed(1)} / 100` : "N/A"}
          icon={Award}
          tone={supplier.scoreGlobal && supplier.scoreGlobal >= 80 ? "emerald" : supplier.scoreGlobal && supplier.scoreGlobal >= 60 ? "orange" : "blue"}
        />
        <KpiCard
          label="Risque retour (IA)"
          value={supplier.iaTauxRetour != null ? `${supplier.iaTauxRetour.toFixed(2)} %` : "Indisponible"}
          hint="Moyenne du risque de ses lignes"
          icon={ShieldAlert}
          tone={supplier.iaTauxRetour && supplier.iaTauxRetour >= RISK_CRITICAL ? "red" : supplier.iaTauxRetour && supplier.iaTauxRetour >= RISK_HIGH ? "orange" : "emerald"}
        />
        <KpiCard
          label="Taux de réception"
          value={`${fmt(tauxRecep)} %`}
          hint="Calculé sur l'historique"
          icon={Package}
          tone={tauxRecep && tauxRecep < 100 ? "orange" : "emerald"}
        />
        <KpiCard
          label="Qté manquante"
          value={qteManquante.toFixed(0)}
          hint="Unités non reçues"
          icon={PackageX}
          tone="orange"
        />
      </div>

      {/* Onglets de filtre (liens vers ?focus=...) */}
      <nav className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100/70 p-1" aria-label="Filtres">
        {tabs.map(({ key, label, href, Icon }) => {
          const active = mode === key;
          return (
            <Link
              key={label}
              href={href}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                active
                  ? "bg-white text-blue-700 shadow-sm ring-1 ring-slate-200"
                  : "text-slate-500 hover:bg-white/60 hover:text-slate-800"
              }`}
            >
              <Icon size={15} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Bandeau de filtre actif */}
      {bannerText && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/80 px-5 py-3 text-sm text-blue-900 shadow-sm">
          <span className="flex items-center gap-2 font-medium">
            <Filter size={16} className="text-blue-600" /> {bannerText}
          </span>
          <Link
            href={`/suppliers/${supplier.id}`}
            className="rounded-lg bg-blue-100 px-3 py-1 font-bold text-blue-700 transition-colors hover:bg-blue-200 hover:text-blue-900"
          >
            Afficher tout l&apos;historique
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8">
        {/* Tableau des Réceptions */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-500 to-indigo-500" />

          <TableHeader
            title={mode ? `Lignes concernées (${receptions.length})` : `Historique des Réceptions (${all.length})`}
            subtitle={mode ? "Vue filtrée selon votre sélection." : "Toutes les réceptions, de la plus récente à la plus ancienne."}
            icon={History}
            chip="bg-blue-50 ring-blue-100"
            iconCls="text-blue-600"
          />

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 border-b border-slate-200">
                <tr>
                  <th className={th}>Date</th>
                  <th className={th}>N° Réception</th>
                  <th className={th}>Ordre</th>
                  <th className={th}>Code Article</th>
                  <th className={`${th} text-right`}>Qté Cmd</th>
                  <th className={`${th} text-right`}>Qté Reçue</th>
                  <th className={`${th} text-center text-orange-600`}>Manquant</th>
                  <th className={`${th} text-right`}>Coût</th>
                  <th className={`${th} text-center text-red-600`} title="Probabilité de retour de cette ligne, prédite par le modèle">Risque IA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {receptions.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-14 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-3">
                        <div className="rounded-full bg-slate-50 p-4 ring-1 ring-slate-100">
                          <ShieldAlert className="h-7 w-7 text-slate-300" />
                        </div>
                        <p className="text-sm font-medium">
                          {mode === "risque" ? "Aucun risque calculé pour ces lignes." : "Aucune ligne à afficher."}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
                {receptions.map((r) => {
                  const manquant = Math.max(r.qteCommandee - r.qteRecue, 0);
                  return (
                    <tr key={r.id} className="transition-colors hover:bg-blue-50/40">
                      <td className={`${td} whitespace-nowrap text-slate-500`}>{r.dateCreation.toLocaleDateString("fr-FR")}</td>
                      <td className={`${td} font-bold text-slate-800`}>{r.receptionNum}</td>
                      <td className={`${td} text-slate-500`}>{r.ordre}</td>
                      <td className={td}>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                          {r.codeArticle}
                        </span>
                      </td>
                      <td className={`${td} text-right tabular-nums text-slate-600`}>{r.qteCommandee}</td>
                      <td className={`${td} text-right font-bold tabular-nums text-emerald-600`}>{r.qteRecue}</td>
                      <td className={`${td} text-center`}>
                        <span className={`font-bold tabular-nums ${manquant > 0 ? "rounded-md bg-orange-50 px-2.5 py-0.5 text-orange-600 ring-1 ring-orange-100" : "text-slate-300"}`}>
                          {manquant > 0 ? manquant : "—"}
                        </span>
                      </td>
                      <td className={`${td} whitespace-nowrap text-right tabular-nums text-slate-600`}>
                        {r.cout} <span className="text-[10px] font-semibold text-slate-400">{r.devise ?? "TND"}</span>
                      </td>
                      <td className={`${td} text-center`}>
                        <span className={`inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${riskClass(r.riskIA)}`}>
                          {r.riskIA != null ? `${r.riskIA.toFixed(2)} %` : "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tableau des Retours (vue complète uniquement) */}
        {!mode && (
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-rose-500 to-red-500" />

            <TableHeader
              title={`Historique des Retours (${supplier.returns.length})`}
              subtitle="Articles retournés à ce fournisseur."
              icon={Undo2}
              chip="bg-red-50 ring-red-100"
              iconCls="text-red-600"
            />

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200">
                  <tr>
                    <th className={th}>Date Retour</th>
                    <th className={th}>Code Article</th>
                    <th className={th}>Ordre</th>
                    <th className={`${th} text-center`}>Qté Retournée</th>
                    <th className={`${th} text-right`}>Coût Revient</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {supplier.returns.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                        <div className="flex flex-col items-center gap-3">
                          <div className="rounded-full bg-emerald-50 p-4 ring-1 ring-emerald-100">
                            <ShieldCheck className="h-7 w-7 text-emerald-500" />
                          </div>
                          <p className="text-sm font-medium">Aucun retour enregistré pour ce fournisseur.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                  {supplier.returns.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-rose-50/40">
                      <td className={`${td} whitespace-nowrap text-slate-500`}>{r.dateRetour.toLocaleDateString("fr-FR")}</td>
                      <td className={td}>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                          {r.codeArticle}
                        </span>
                      </td>
                      <td className={`${td} text-slate-500`}>{r.ordre}</td>
                      <td className={`${td} text-center`}>
                        <span className="rounded-md bg-red-50 px-2.5 py-0.5 font-bold tabular-nums text-red-600 ring-1 ring-red-100">
                          {r.quantiteRetournee}
                        </span>
                      </td>
                      <td className={`${td} whitespace-nowrap text-right tabular-nums text-slate-600`}>
                        {r.coutRevient} <span className="text-[10px] font-semibold text-slate-400">TND</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page : synchrone, ne lit rien, enveloppe le contenu dans Suspense   */
/* ------------------------------------------------------------------ */
export default function SupplierDetailPage(
  props: Parameters<typeof SupplierDetailContent>[0]
) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl animate-pulse space-y-8">
          <div className="flex items-center gap-4">
            <div className="h-11 w-11 rounded-xl bg-slate-200" />
            <div className="h-14 w-14 rounded-2xl bg-slate-200" />
            <div className="space-y-2">
              <div className="h-8 w-64 rounded-lg bg-slate-200" />
              <div className="h-4 w-40 rounded bg-slate-100" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
          <div className="h-96 rounded-2xl border border-slate-200 bg-white" />
        </div>
      }
    >
      <SupplierDetailContent {...props} />
    </Suspense>
  );
}