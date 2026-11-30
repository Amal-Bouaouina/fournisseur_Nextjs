import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import ImportButton from "@/components/ui/ImportButton";
import { BrainCircuit, Award, AlertTriangle } from "lucide-react";

const RISK_HIGH = 5;
const RISK_CRITICAL = 8;

const norm = (v: string | null | undefined) => (v ?? "").trim().toUpperCase();
const lineKey = (article: string | null, ordre: string | null, site: string | null) =>
  `${norm(article)}|${norm(ordre)}|${norm(site)}`;
const fmt = (v: number | null | undefined, digits = 2) =>
  v == null || Number.isNaN(v) ? "—" : v.toFixed(digits);

function scoreClass(score: number | null) {
  if (score == null) return "text-slate-400";
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-orange-500";
  return "text-red-600";
}

function riskClass(p: number | null) {
  if (p == null) return "bg-slate-100 text-slate-500";
  if (p >= RISK_CRITICAL) return "bg-red-100 text-red-800";
  if (p >= RISK_HIGH) return "bg-orange-100 text-orange-800";
  return "bg-green-100 text-green-800";
}

export default async function SuppliersPage() {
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <BrainCircuit className="text-blue-600" /> Tableau de Bord IA
        </h2>
        <div className="flex gap-4">
          <ImportButton />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Performance et Recommandations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-500">
              <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                <tr>
                  <th className="px-4 py-3">Fournisseur</th>
                  <th className="px-4 py-3 text-blue-700">Score de confiance</th>
                  <th className="px-4 py-3">Réceptions</th>
                  <th className="px-4 py-3">Taux de réception</th>
                  <th className="px-4 py-3 text-orange-600">Qté manquante</th>
                  <th className="px-4 py-3 text-red-600">Risque retour (IA)</th>
                  <th className="px-4 py-3">Lignes retournées (réel)</th>
                  <th className="px-4 py-3">Retour en qté (réel)</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      Aucun fournisseur. Importez un fichier de réceptions pour lancer l'analyse.
                    </td>
                  </tr>
                )}
                {rows.map(({ s, nbLignes, tauxLignes, tauxRecep, qteManquante, tauxQteRetour }) => (
                  <tr key={s.id} className="bg-white border-b hover:bg-slate-50">
                    <td className="px-4 py-4 font-medium text-blue-600 hover:underline">
                      <Link href={`/suppliers/${s.id}`}>{s.name}</Link>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`flex items-center gap-1 font-bold text-lg ${scoreClass(s.scoreGlobal)}`}>
                        <Award className="text-yellow-500" size={18} />
                        {s.scoreGlobal != null ? s.scoreGlobal.toFixed(1) : "N/A"}
                        <span className="text-xs font-normal text-slate-400">/ 100</span>
                      </span>
                    </td>
                    <td className="px-4 py-4">{nbLignes}</td>
                    <td className="px-4 py-4 font-bold">{fmt(tauxRecep)} %</td>
                    <td className="px-4 py-4 font-bold text-orange-600">{qteManquante.toFixed(0)}</td>
                    <td className="px-4 py-4">
                      <Link
                        href={`/suppliers/${s.id}?focus=risque`}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1 w-fit hover:opacity-80 ${riskClass(s.iaTauxRetour)}`}
                      >
                        {s.iaTauxRetour != null && s.iaTauxRetour >= RISK_HIGH && <AlertTriangle size={14} />}
                        {s.iaTauxRetour != null ? `${s.iaTauxRetour.toFixed(2)} %` : "Indisponible"}
                      </Link>
                    </td>
                    <td className="px-4 py-4 font-bold text-slate-700">{fmt(tauxLignes)} %</td>
                    <td className="px-4 py-4">{fmt(tauxQteRetour)} %</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}