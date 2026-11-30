import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { ArrowLeft, Filter } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

// Seuils d'affichage : à garder alignés avec l'API (main.py) et le dashboard
const RISK_HIGH = 5;
const RISK_CRITICAL = 8;

const fmt = (v: number | null | undefined, digits = 2) =>
  v == null || Number.isNaN(v) ? "—" : v.toFixed(digits);

function riskClass(p: number | null) {
  if (p == null) return "bg-slate-100 text-slate-500";
  if (p >= RISK_CRITICAL) return "bg-red-100 text-red-800";
  if (p >= RISK_HIGH) return "bg-orange-100 text-orange-800";
  return "bg-green-100 text-green-800";
}

function Kpi({ label, value, hint, tone = "text-slate-800" }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default async function SupplierDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ focus?: string }>;
}) {
  await connection(); // Force le rendu dynamique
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

  // Vue filtrée : arrivée depuis une alerte ou depuis le risque IA du dashboard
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

  return (
    <div className="space-y-6">
      {/* En-tête avec bouton retour */}
      <div className="flex items-center gap-4">
        <Link href="/suppliers" className="p-2 bg-slate-200 rounded-full hover:bg-slate-300 transition">
          <ArrowLeft size={20} className="text-slate-700" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Détails : {supplier.name}</h2>
          <p className="text-sm text-slate-500">Type : {supplier.type}</p>
        </div>
      </div>

      {/* Indicateurs clés */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi
          label="Score de confiance"
          value={supplier.scoreGlobal != null ? `${supplier.scoreGlobal.toFixed(1)} / 100` : "N/A"}
        />
        <Kpi
          label="Risque retour (IA)"
          value={supplier.iaTauxRetour != null ? `${supplier.iaTauxRetour.toFixed(2)} %` : "Indisponible"}
          hint="Moyenne du risque de ses lignes"
          tone={
            supplier.iaTauxRetour == null
              ? "text-slate-400"
              : supplier.iaTauxRetour >= RISK_CRITICAL
              ? "text-red-600"
              : supplier.iaTauxRetour >= RISK_HIGH
              ? "text-orange-500"
              : "text-green-600"
          }
        />
        <Kpi label="Taux de réception" value={`${fmt(tauxRecep)} %`} hint="Historique" />
        <Kpi label="Qté manquante" value={qteManquante.toFixed(0)} hint="Historique" tone="text-orange-600" />
      </div>

      {bannerText && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          <span className="flex items-center gap-2">
            <Filter size={16} /> {bannerText}
          </span>
          <Link href={`/suppliers/${supplier.id}`} className="font-medium text-blue-700 hover:underline">
            Afficher tout l'historique
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {/* Tableau des Réceptions */}
        <Card>
          <CardHeader>
            <CardTitle>
              {mode ? `Lignes concernées (${receptions.length})` : `Historique des Réceptions (${all.length})`}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-500">
                <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">N° Réception</th>
                    <th className="px-4 py-3">Ordre</th>
                    <th className="px-4 py-3">Code Article</th>
                    <th className="px-4 py-3">Qté Cmd</th>
                    <th className="px-4 py-3">Qté Reçue</th>
                    <th className="px-4 py-3 text-orange-600">Manquant</th>
                    <th className="px-4 py-3">Coût</th>
                    <th className="px-4 py-3 text-red-600" title="Probabilité de retour de cette ligne, prédite par le modèle">Risque IA</th>
                  </tr>
                </thead>
                <tbody>
                  {receptions.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                        {mode === "risque"
                          ? "Aucun risque calculé pour ces lignes : lancez un recalcul (POST /api/ml/recompute)."
                          : "Aucune ligne à afficher."}
                      </td>
                    </tr>
                  )}
                  {receptions.map((r) => {
                    const manquant = Math.max(r.qteCommandee - r.qteRecue, 0);
                    return (
                      <tr key={r.id} className="bg-white border-b hover:bg-slate-50">
                        <td className="px-4 py-3">{r.dateCreation.toLocaleDateString("fr-FR")}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{r.receptionNum}</td>
                        <td className="px-4 py-3">{r.ordre}</td>
                        <td className="px-4 py-3">{r.codeArticle}</td>
                        <td className="px-4 py-3">{r.qteCommandee}</td>
                        <td className="px-4 py-3 font-bold text-green-600">{r.qteRecue}</td>
                        <td className={`px-4 py-3 font-bold ${manquant > 0 ? "text-orange-600" : "text-slate-300"}`}>
                          {manquant > 0 ? manquant : "—"}
                        </td>
                        <td className="px-4 py-3">
                          {r.cout} {r.devise ?? "TND"}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${riskClass(r.riskIA)}`}>
                            {r.riskIA != null ? `${r.riskIA.toFixed(2)} %` : "—"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Tableau des Retours (vue complète uniquement) */}
        {!mode && (
          <Card>
            <CardHeader>
              <CardTitle>Historique des Retours ({supplier.returns.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-500">
                  <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                    <tr>
                      <th className="px-4 py-3">Date Retour</th>
                      <th className="px-4 py-3">Code Article</th>
                      <th className="px-4 py-3">Ordre</th>
                      <th className="px-4 py-3">Qté Retournée</th>
                      <th className="px-4 py-3">Coût Revient</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supplier.returns.map((r) => (
                      <tr key={r.id} className="bg-white border-b hover:bg-slate-50">
                        <td className="px-4 py-3">{r.dateRetour.toLocaleDateString("fr-FR")}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{r.codeArticle}</td>
                        <td className="px-4 py-3">{r.ordre}</td>
                        <td className="px-4 py-3 font-bold text-red-600">{r.quantiteRetournee}</td>
                        <td className="px-4 py-3">{r.coutRevient} TND</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}