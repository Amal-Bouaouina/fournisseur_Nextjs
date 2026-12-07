"use client";

import { useState } from "react";
import {
  FileText, Download, BarChart3, AlertTriangle, ShieldCheck, Settings2,
  ChevronDown, FileType2, CheckCircle2, Gauge, ShieldAlert, PackageX, Package,
} from "lucide-react";

type Supplier = { id: string; name: string; scoreGlobal: number | null; iaTauxRetour: number | null; iaTauxManquant: number | null };
type Article = { codeArticle: string; nbFournisseurs: number };

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

const selectCls =
  "w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-4 pr-11 text-sm font-medium text-slate-800 shadow-sm transition-all cursor-pointer hover:border-slate-300 hover:bg-white focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10";

export default function ReportsClient({ suppliers, articles }: { suppliers: Supplier[], articles: Article[] }) {
  const [reportType, setReportType] = useState<"general" | "supplier" | "article">("general");
  const [selectedSupplier, setSelectedSupplier] = useState<string>("");
  const [selectedArticle, setSelectedArticle] = useState<string>("");

  const activeSupplierData = suppliers.find(s => s.id === selectedSupplier);

  const getDownloadUrl = () => {
    if (reportType === "supplier" && selectedSupplier) return `/api/reports/export?type=supplier&id=${selectedSupplier}`;
    if (reportType === "article" && selectedArticle) return `/api/reports/export?type=article&code=${selectedArticle}`;
    return `/api/reports/export?type=general`;
  };

  const isDownloadDisabled = (reportType === "supplier" && !selectedSupplier) || (reportType === "article" && !selectedArticle);

  const tabs = [
    { id: "general", label: "Général", icon: BarChart3 },
    { id: "supplier", label: "Par Fournisseur", icon: ShieldCheck },
    { id: "article", label: "Par Article", icon: AlertTriangle },
  ];

  /* Texte récapitulatif affiché dans le panneau de téléchargement */
  const summary =
    reportType === "general"
      ? { title: "Rapport global", detail: "Tous les fournisseurs" }
      : reportType === "supplier"
      ? { title: "Rapport fournisseur", detail: activeSupplierData?.name ?? "Aucun fournisseur choisi" }
      : { title: "Rapport article", detail: selectedArticle || "Aucun article choisi" };

  const riskHigh = !!(activeSupplierData?.iaTauxRetour && activeSupplierData.iaTauxRetour > 5);
  const scoreVal = activeSupplierData?.scoreGlobal ?? null;

  return (
    <div className="mx-auto max-w-5xl space-y-8">

      {/* En-tête */}
      <div className="flex items-center gap-4">
        <div className="rounded-xl bg-blue-100 p-3 text-blue-600 ring-1 ring-blue-200">
          <FileText size={28} />
        </div>
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Rapports et Exports</h2>
          <p className="mt-1 text-sm font-medium text-slate-500">Configurez et téléchargez vos analyses au format Word.</p>
        </div>
      </div>

      {/* Onglets de sélection */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100/70 p-1" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={reportType === tab.id}
            onClick={() => setReportType(tab.id as any)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-all ${
              reportType === tab.id
                ? "bg-white text-blue-600 shadow-sm ring-1 ring-slate-200"
                : "text-slate-500 hover:bg-white/60 hover:text-slate-800"
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">

        {/* Zone de configuration */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl md:col-span-2">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

          <div className="flex items-center gap-3 border-b border-slate-100 px-6 pb-4 pt-7">
            <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-100">
              <Settings2 size={18} className="text-slate-500" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight text-slate-800">Configuration du rapport</h3>
              <p className="text-sm text-slate-500">Choisissez le contenu à exporter.</p>
            </div>
          </div>

          <div className="space-y-6 p-6">

            {reportType === "general" && (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-gradient-to-b from-slate-50 to-white p-10 text-center">
                <div className="mb-4 rounded-full bg-blue-50 p-4 ring-1 ring-blue-100">
                  <BarChart3 className="h-9 w-9 text-blue-500" />
                </div>
                <p className="text-base font-bold text-slate-700">Rapport Global Complet</p>
                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
                  Ce document contiendra la liste exhaustive des fournisseurs, leurs scores de confiance et les risques associés.
                </p>
              </div>
            )}

            {reportType === "supplier" && (
              <div className="space-y-6">
                <div>
                  <label htmlFor="supplier-select" className="mb-2 block text-sm font-bold text-slate-700">
                    Choisir un fournisseur
                  </label>
                  <div className="relative">
                    <select
                      id="supplier-select"
                      className={selectCls}
                      value={selectedSupplier}
                      onChange={(e) => setSelectedSupplier(e.target.value)}
                    >
                      <option value="">-- Sélectionner un partenaire --</option>
                      {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {activeSupplierData && (
                  <div className="space-y-4">
                    {/* Fournisseur sélectionné */}
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-sm">
                        {initials(activeSupplierData.name)}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{activeSupplierData.name}</p>
                        <p className="text-xs font-medium text-slate-500">Aperçu des indicateurs</p>
                      </div>
                    </div>

                    {/* Indicateurs */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Score</p>
                          <Gauge size={16} className="text-blue-400" />
                        </div>
                        <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-blue-700">
                          {activeSupplierData.scoreGlobal?.toFixed(1) || "N/A"}
                        </p>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-blue-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-600"
                            style={{ width: `${Math.max(0, Math.min(100, scoreVal ?? 0))}%` }}
                          />
                        </div>
                      </div>

                      <div className={`rounded-xl border p-4 ${riskHigh ? "border-red-200 bg-red-50" : "border-emerald-200 bg-emerald-50"}`}>
                        <div className="flex items-center justify-between">
                          <p className={`text-[10px] font-bold uppercase tracking-wider ${riskHigh ? "text-red-500" : "text-emerald-500"}`}>Risque IA</p>
                          <ShieldAlert size={16} className={riskHigh ? "text-red-400" : "text-emerald-400"} />
                        </div>
                        <p className={`mt-1.5 text-2xl font-extrabold tabular-nums ${riskHigh ? "text-red-700" : "text-emerald-700"}`}>
                          {activeSupplierData.iaTauxRetour ? `${activeSupplierData.iaTauxRetour.toFixed(2)}%` : "-"}
                        </p>
                        <p className={`mt-2 text-[11px] font-semibold ${riskHigh ? "text-red-500" : "text-emerald-600"}`}>
                          {riskHigh ? "Au-dessus du seuil" : "Dans la norme"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-orange-500">Manquants</p>
                          <PackageX size={16} className="text-orange-400" />
                        </div>
                        <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-orange-700">
                          {activeSupplierData.iaTauxManquant?.toFixed(2) || "-"}%
                        </p>
                        <p className="mt-2 text-[11px] font-semibold text-orange-500">Taux prédit</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {reportType === "article" && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="article-select" className="mb-2 block text-sm font-bold text-slate-700">
                    Choisir un article
                  </label>
                  <div className="relative">
                    <select
                      id="article-select"
                      className={selectCls}
                      value={selectedArticle}
                      onChange={(e) => setSelectedArticle(e.target.value)}
                    >
                      <option value="">-- Sélectionner un article --</option>
                      {articles.map(a => <option key={a.codeArticle} value={a.codeArticle}>{a.codeArticle} ({a.nbFournisseurs} fournisseurs)</option>)}
                    </select>
                    <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50/60 p-4">
                  <div className="rounded-lg bg-orange-100 p-1.5">
                    <Package className="h-4 w-4 text-orange-600" />
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600">
                    Le rapport générera un tableau comparatif complet des fournisseurs pour cet article, incluant les prix, les risques et les taux de réception.
                  </p>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Zone de téléchargement (design sombre premium) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 p-6 shadow-xl ring-1 ring-white/5">
          {/* Halos décoratifs */}
          <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative">
            <h3 className="flex items-center gap-2 text-lg font-bold text-white">
              <Download size={18} className="text-blue-400" /> Téléchargement
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Le document Word généré contiendra l&apos;ensemble des graphiques et tableaux d&apos;analyse.
            </p>

            {/* Récapitulatif de la sélection */}
            <div className="mt-5 space-y-3 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <FileType2 size={13} className="text-blue-400" /> Format : Word (.docx)
              </div>
              <div>
                <p className="text-sm font-bold text-white">{summary.title}</p>
                <p className={`mt-0.5 truncate text-xs font-medium ${isDownloadDisabled ? "text-orange-300" : "text-slate-300"}`}>
                  {summary.detail}
                </p>
              </div>
              {!isDownloadDisabled && (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                  <CheckCircle2 size={13} /> Prêt à être généré
                </div>
              )}
            </div>
          </div>

          <a
            href={isDownloadDisabled ? "#" : getDownloadUrl()}
            download
            aria-disabled={isDownloadDisabled}
            onClick={(e) => { if (isDownloadDisabled) e.preventDefault(); }}
            className={`group relative mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-xl px-4 font-bold transition-all duration-300 ${
              isDownloadDisabled
                ? "cursor-not-allowed bg-slate-800 text-slate-500 ring-1 ring-white/5"
                : "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-500/40 active:scale-95"
            }`}
          >
            <Download size={18} className={isDownloadDisabled ? "" : "group-hover:animate-bounce"} />
            {isDownloadDisabled ? "Sélectionnez une option" : "Générer le rapport"}
          </a>
        </div>
      </div>
    </div>
  );
}