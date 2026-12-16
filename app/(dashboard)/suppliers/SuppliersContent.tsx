import { prisma } from "@/lib/prisma";
import Link from "next/link";
import ImportButton from "@/components/ui/ImportButton";
import {
  BrainCircuit, Award, AlertTriangle, ArrowUpRight, ShieldAlert,
  Users, Gauge, Siren,
} from "lucide-react";

const RISK_HIGH = 5;
const RISK_CRITICAL = 8;

const norm = (v: string | null | undefined) => (v ?? "").trim().toUpperCase();
const lineKey = (article: string | null, ordre: string | null, site: string | null) =>
  `${norm(article)}|${norm(ordre)}|${norm(site)}`;
const fmt = (v: number | null | undefined, digits = 2) =>
  v == null || Number.isNaN(v) ? "—" : v.toFixed(digits);

function scoreClass(score: number | null) {
  if (score == null) return "text-slate-400 bg-slate-50 border-slate-200";
  if (score >= 80) return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (score >= 60) return "text-orange-700 bg-orange-50 border-orange-200";
  return "text-red-700 bg-red-50 border-red-200";
}

function riskClass(p: number | null) {
  if (p == null) return "bg-slate-100 text-slate-500 border-slate-200";
  if (p >= RISK_CRITICAL) return "bg-red-100 text-red-800 border-red-200";
  if (p >= RISK_HIGH) return "bg-orange-100 text-orange-800 border-orange-200";
  return "bg-emerald-100 text-emerald-800 border-emerald-200";
}

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

function rankClass(i: number) {
  if (i === 0) return "bg-amber-100 text-amber-700 ring-amber-200";
  if (i === 1) return "bg-slate-200 text-slate-600 ring-slate-300";
  if (i === 2) return "bg-orange-100 text-orange-700 ring-orange-200";
  return "bg-slate-50 text-slate-400 ring-slate-100";
}

export default async function SuppliersContent() {
    const suppliers = await prisma.supplier.findMany({
    orderBy: { scoreGlobal: { sort: "desc", nulls: "last" } },
    include: {
      receptions: { select: { codeArticle: true, ordre: true, site: true, qteCommandee: true, qteRecue: true } },
      returns: { select: { codeArticle: true, ordre: true, site: true, quantiteRetournee: true } },
    },
  });

  const rows = suppliers.map((s) => {
    const returnedKeys = new Set(s.returns.map((r) => lineKey(r.codeArticle, r.ordre, r.site)));
    const nbLignes = s.receptions.length;
    const lignesRetournees = s.receptions.filter((r) => returnedKeys.has(lineKey(r.codeArticle, r.ordre, r.site))).length;
    const qteCmd = s.receptions.reduce((t, r) => t + r.qteCommandee, 0);
    const qteRecue = s.receptions.reduce((t, r) => t + r.qteRecue, 0);
    const qteRetournee = s.returns.reduce((t, r) => t + r.quantiteRetournee, 0);

    return {
      s,
      nbLignes,
      tauxLignes: nbLignes > 0 ? (lignesRetournees / nbLignes) * 100 : null,
      tauxRecep: qteCmd > 0 ? (qteRecue / qteCmd) * 100 : null,
      qteManquante: Math.max(qteCmd - qteRecue, 0),
      tauxQteRetour: qteRecue > 0 ? (qteRetournee / qteRecue) * 100 : null,
    };
  });

  /* Résumé affiché au-dessus du tableau */
  const scored = rows.filter((r) => r.s.scoreGlobal != null);
  const avgScore = scored.length > 0
    ? scored.reduce((t, r) => t + (r.s.scoreGlobal as number), 0) / scored.length
    : null;
  const nbRisque = rows.filter((r) => r.s.iaTauxRetour != null && r.s.iaTauxRetour >= RISK_HIGH).length;

  // ✅ Taille réduite (px-4 py-3 au lieu de px-6 py-4)
  const th = "px-4 py-3 font-semibold whitespace-nowrap";
  const td = "px-4 py-3";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* En-tête */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-blue-100 p-2.5 text-blue-600 ring-1 ring-blue-200">
            <BrainCircuit size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Tableau de Bord IA</h2>
            <p className="mt-1 text-sm text-slate-500">
              Évaluation de la performance globale et des risques prédits par l'Intelligence Artificielle.
            </p>
          </div>
        </div>
        <div className="flex gap-4">
          <ImportButton />
        </div>
      </div>

      {/* Bandeau de résumé */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Fournisseurs analysés", value: rows.length, icon: Users, chip: "bg-blue-50 ring-blue-100 text-blue-600" },
          { label: "Score moyen", value: avgScore != null ? `${avgScore.toFixed(1)} / 100` : "—", icon: Gauge, chip: "bg-emerald-50 ring-emerald-100 text-emerald-600" },
          { label: "À risque élevé (IA)", value: nbRisque, icon: Siren, chip: "bg-red-50 ring-red-100 text-red-600" },
        ].map(({ label, value, icon: Icon, chip }) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
            <div className={`rounded-xl p-2.5 ring-1 ${chip}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
              <p className="text-xl font-extrabold tabular-nums tracking-tight text-slate-800">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Conteneur du tableau */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl transition-shadow duration-300 hover:shadow-2xl">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 pb-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-800">Performance et Recommandations</h3>
            <p className="text-xs text-slate-500">Classement par score de confiance décroissant.</p>
          </div>
          {/* Légende des seuils de risque */}
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700">
              Faible &lt; {RISK_HIGH} %
            </span>
            <span className="rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-orange-700">
              Élevé {RISK_HIGH}–{RISK_CRITICAL} %
            </span>
            <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-red-700">
              Critique ≥ {RISK_CRITICAL} %
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 border-b border-slate-200 bg-slate-50/90 text-[10px] uppercase tracking-wider text-slate-500 backdrop-blur">
              <tr>
                <th className={`${th} w-12 text-center`}>#</th>
                <th className={th}>Fournisseur</th>
                <th className={`${th} text-blue-700`}>Score de confiance</th>
                <th className={`${th} text-center`}>Réceptions</th>
                <th className={th}>Taux récep.</th>
                <th className={`${th} text-center text-orange-600`}>Qté manquante</th>
                <th className={`${th} text-center text-red-600`}>Risque IA</th>
                <th className={`${th} text-center`}>Lignes retournées</th>
                <th className={`${th} text-center`}>Retour en qté</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-3">
                      <div className="rounded-full bg-slate-50 p-3 ring-1 ring-slate-100">
                        <ShieldAlert className="h-6 w-6 text-slate-300" />
                      </div>
                      <p className="text-sm font-medium">Aucun fournisseur. Importez un fichier pour lancer l'analyse.</p>
                    </div>
                  </td>
                </tr>
              )}

              {rows.map(({ s, nbLignes, tauxLignes, tauxRecep, qteManquante, tauxQteRetour }, i) => (
                <tr key={s.id} className="group transition-colors duration-200 hover:bg-blue-50/40">
                  {/* Rang */}
                  <td className={`${td} text-center`}>
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ring-1 ${rankClass(i)}`}>
                      {i + 1}
                    </span>
                  </td>

                  {/* Fournisseur */}
                  <td className={td}>
                    <Link href={`/suppliers/${s.id}`} className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-[10px] font-bold text-white shadow-sm">
                        {initials(s.name)}
                      </span>
                      <span className="flex items-center gap-1 font-bold text-slate-800 transition-colors group-hover:text-blue-600">
                        {s.name}
                        <ArrowUpRight size={12} className="opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                    </Link>
                  </td>

                  {/* Score (Barre supprimée) */}
                  <td className={td}>
                    <div className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-bold shadow-sm ${scoreClass(s.scoreGlobal)}`}>
                      <Award size={13} className={s.scoreGlobal && s.scoreGlobal >= 80 ? "text-emerald-500" : ""} />
                      {s.scoreGlobal != null ? s.scoreGlobal.toFixed(1) : "N/A"}
                      <span className="text-[9px] font-medium opacity-60">/100</span>
                    </div>
                  </td>

                  {/* Réceptions */}
                  <td className={`${td} text-center font-semibold tabular-nums text-slate-600`}>
                    {nbLignes}
                  </td>

                  {/* Taux réception (Barre supprimée) */}
                  <td className={td}>
                    <span className={`font-bold tabular-nums ${tauxRecep && tauxRecep < 100 ? "text-orange-500" : "text-slate-700"}`}>
                      {fmt(tauxRecep)} %
                    </span>
                  </td>

                  {/* Qté manquante */}
                  <td className={`${td} text-center`}>
                    <span className={`font-bold tabular-nums ${qteManquante > 0 ? "text-orange-600" : "text-slate-300"}`}>
                      {qteManquante.toFixed(0)}
                    </span>
                  </td>

                  {/* Risque IA */}
                  <td className={`${td} text-center`}>
                    <Link
                      href={`/suppliers/${s.id}?focus=risque`}
                      className={`inline-flex items-center justify-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums shadow-sm transition-all hover:scale-105 hover:shadow-md ${riskClass(s.iaTauxRetour)}`}
                      title="Cliquez pour voir les lignes les plus à risque"
                    >
                      {s.iaTauxRetour != null && s.iaTauxRetour >= RISK_HIGH && <AlertTriangle size={12} />}
                      {s.iaTauxRetour != null ? `${s.iaTauxRetour.toFixed(2)} %` : "—"}
                    </Link>
                  </td>

                  {/* Lignes retournées */}
                  <td className={`${td} text-center font-medium tabular-nums text-slate-600`}>
                    {fmt(tauxLignes)} %
                  </td>

                  {/* Retour en qté */}
                  <td className={`${td} text-center font-medium tabular-nums text-slate-600`}>
                    {fmt(tauxQteRetour)} %
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pied de tableau */}
        {rows.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-2.5 text-[11px] font-medium text-slate-500">
            <span>{rows.length} fournisseur{rows.length > 1 ? "s" : ""}</span>
            <span>Cliquez sur un fournisseur ou sur son risque pour voir le détail.</span>
          </div>
        )}
      </div>
    </div>
  );
}