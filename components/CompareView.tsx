"use client";

import { useState, useEffect, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ScatterChart, Scatter, ZAxis, Cell,
} from "recharts";
import {
  Download, RefreshCw, SlidersHorizontal, Star, Trophy, Package, Users,
  ChevronDown, X, Plus, Target, BarChart3, Sparkles, Layers,
} from "lucide-react";

type Supplier = {
  id: string;
  name: string;
  scoreGlobal: number | null;
  iaTauxRetour: number | null;
  iaTauxManquant: number | null;
  iaTauxReception: number | null;
  qteManquante: number | null;
  iaDelaiMoyen: number | null;
};

type Article = {
  codeArticle: string;
  nbFournisseurs: number;
};

type ArticleStat = {
  supplierId: string;
  supplierName: string;
  lignes: number;
  prix: number | null;
  tauxReception: number | null;
  qteManquante: number;
  delaiMoyen: number | null;
  tauxRetourQte: number | null;
  risqueIA: number | null;
};

type PythonTopsis = {
  "Code article": string;
  fournisseur_recommande: string;
  score_topsis: number;
  taux_retour: number;
  taux_manquant: number;
  prix_median: number;
  nb_pareto: number;
};

const COLORS = ["#2563eb", "#9333ea", "#ea580c", "#16a34a", "#db2777"];

const fmt = (v: number | null | undefined, digits = 2) =>
  v == null || Number.isNaN(v) ? "—" : v.toFixed(digits);

const AXIS_TICK = { fontSize: 12, fill: "#94a3b8", fontWeight: 500 };
const GRID_STROKE = "#e2e8f0";

const selectCls =
  "w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-4 pr-11 text-sm font-medium text-slate-800 shadow-sm transition-all cursor-pointer hover:border-slate-300 hover:bg-white focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10";

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

function Panel({
  title, subtitle, icon: Icon, chip = "bg-blue-50 ring-blue-100 text-blue-600",
  bar = "from-blue-500 via-indigo-500 to-purple-500", children, className = "",
}: {
  title?: string;
  subtitle?: string;
  icon?: React.ElementType;
  chip?: string;
  bar?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl ${className}`}>
      <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${bar}`} />
      {title && (
        <header className="flex items-center gap-3 border-b border-slate-100 px-6 pb-4 pt-7">
          {Icon && (
            <div className={`rounded-xl p-2.5 ring-1 ${chip}`}>
              <Icon size={18} />
            </div>
          )}
          <div>
            <h3 className="text-lg font-bold leading-tight text-slate-800">{title}</h3>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
        </header>
      )}
      <div className={title ? "p-6" : "p-6 pt-7"}>{children}</div>
    </section>
  );
}

function EmptyHint({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-gradient-to-b from-slate-50 to-white px-6 py-16 text-center">
      <div className="mb-4 rounded-full bg-blue-50 p-4 ring-1 ring-blue-100">
        <Icon className="h-9 w-9 text-blue-500" />
      </div>
      <p className="text-base font-bold text-slate-700">{title}</p>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">{text}</p>
    </div>
  );
}

const SERIES_COLOR: Record<string, string> = { prix: "#2563eb", risqueIA: "#ef4444" };

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-sm">
      {label && (
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      )}
      <div className="space-y-1">
        {payload.map((p: any) => (
          <div key={p.dataKey} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: SERIES_COLOR[p.dataKey] ?? "#64748b" }} />
            <span className="text-sm text-slate-500">{p.name}</span>
            <span className="ml-2 text-sm font-bold tabular-nums text-slate-900">
              {typeof p.value === "number" ? p.value.toLocaleString("fr-FR", { maximumFractionDigits: 2 }) : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ParetoTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload ?? {};
  const name = p.fournisseur ?? p.name ?? p.supplierName;
  const rows = [
    { label: "Prix", value: `${fmt(p.prix_median)} TND` },
    { label: "Risque IA", value: `${fmt(p.taux_retour)} %` },
    { label: "Taux manquant", value: `${fmt(p.taux_manquant)} %` },
  ];
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-sm">
      {name && <p className="mb-1.5 text-sm font-bold text-slate-800">{name}</p>}
      <div className="space-y-1">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-6 text-sm">
            <span className="text-slate-500">{r.label}</span>
            <span className="font-bold tabular-nums text-slate-900">{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CompareView({
  suppliers,
  articles,
}: {
  suppliers: Supplier[];
  articles: Article[];
}) {
  const [activeTab, setActiveTab] = useState<"article" | "global">("article");

  const [selectedArticle, setSelectedArticle] = useState<string>("");
  const [articleData, setArticleData] = useState<ArticleStat[]>([]);
  const [loadingArticle, setLoadingArticle] = useState(false);

  const [pythonTopsis, setPythonTopsis] = useState<PythonTopsis | null>(null);
  const [loadingTopsis, setLoadingTopsis] = useState(false);

  const [paretoData, setParetoData] = useState<any[]>([]);

  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>(["", ""]);

  const [poidsRisque, setPoidsRisque] = useState(40);
  const [poidsManquant, setPoidsManquant] = useState(30);
  const [poidsScore, setPoidsScore] = useState(30);

  useEffect(() => {
    if (!selectedArticle) {
      setArticleData([]);
      setPythonTopsis(null);
      setParetoData([]);
      return;
    }

    setLoadingArticle(true);
    fetch(`/api/compare/article?code=${encodeURIComponent(selectedArticle)}`)
      .then((res) => res.json())
      .then((data) => setArticleData(data))
      .catch((err) => console.error(err))
      .finally(() => setLoadingArticle(false));

    setLoadingTopsis(true);
    fetch(`/api/ml/topsis/${encodeURIComponent(selectedArticle)}`)
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (data && !data.error) setPythonTopsis(data);
        else setPythonTopsis(null);
      })
      .catch(() => setPythonTopsis(null))
      .finally(() => setLoadingTopsis(false));

    fetch(`/api/ml/pareto/${encodeURIComponent(selectedArticle)}`)
      .then((res) => res.ok ? res.json() : [])
      .then((data) => setParetoData(data))
      .catch(() => setParetoData([]));

  }, [selectedArticle]);

  const exportCSV = () => {
    if (!articleData.length) return;
    const headers = ["Fournisseur", "Prix (TND)", "Taux Réception (%)", "Qté Manquante", "Délai (j)", "Taux Retour (%)", "Risque IA (%)"];
    const rows = articleData.map((s) =>
      [s.supplierName, s.prix ?? "", s.tauxReception ?? "", s.qteManquante, s.delaiMoyen ?? "", s.tauxRetourQte ?? "", s.risqueIA ?? ""].join(";")
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(";"), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `comparaison_${selectedArticle}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeSuppliersGlobal = useMemo(
    () => selectedSuppliers.map((id) => suppliers.find((s) => s.id === id)).filter((s): s is Supplier => Boolean(s)),
    [selectedSuppliers, suppliers]
  );

  const updateSupplierSelect = (index: number, id: string) => {
    const newSelection = [...selectedSuppliers];
    newSelection[index] = id;
    setSelectedSuppliers(newSelection);
  };

  const addSupplierSelect = () => {
    if (selectedSuppliers.length < 5) setSelectedSuppliers([...selectedSuppliers, ""]);
  };

  const removeSupplierSelect = (index: number) => {
    if (selectedSuppliers.length > 2) setSelectedSuppliers(selectedSuppliers.filter((_, i) => i !== index));
  };

  const topsisWinner: Supplier | null = useMemo(() => {
    if (activeSuppliersGlobal.length < 2) return null;

    const totalPoids = poidsRisque + poidsManquant + poidsScore || 1;
    const wR = poidsRisque / totalPoids;
    const wM = poidsManquant / totalPoids;
    const wS = poidsScore / totalPoids;

    const maxR = Math.max(...activeSuppliersGlobal.map(s => s.iaTauxRetour || 0), 0.1);
    const maxM = Math.max(...activeSuppliersGlobal.map(s => s.iaTauxManquant || 0), 0.1);

    let bestSupplier: Supplier = activeSuppliersGlobal[0];
    let bestCost = Infinity;

    for (let i = 0; i < activeSuppliersGlobal.length; i++) {
      const s = activeSuppliersGlobal[i];
      const nR = (s.iaTauxRetour || 0) / maxR;
      const nM = (s.iaTauxManquant || 0) / maxM;
      const nS = 1 - ((s.scoreGlobal || 0) / 100);

      const cost = (nR * wR) + (nM * wM) + (nS * wS);

      if (cost < bestCost) {
        bestCost = cost;
        bestSupplier = s;
      }
    }

    return bestSupplier;
  }, [activeSuppliersGlobal, poidsRisque, poidsManquant, poidsScore]);

  const totalPoidsAffiche = poidsRisque + poidsManquant + poidsScore || 1;
  const pct = (v: number) => Math.round((v / totalPoidsAffiche) * 100);

  const sliders = [
    { label: "Minimiser le Risque IA", value: poidsRisque, set: setPoidsRisque, accent: "accent-red-600", text: "text-red-600", chip: "bg-red-50 text-red-700 ring-red-200", box: "border-red-100 bg-red-50/40" },
    { label: "Minimiser les Manquants", value: poidsManquant, set: setPoidsManquant, accent: "accent-orange-600", text: "text-orange-600", chip: "bg-orange-50 text-orange-700 ring-orange-200", box: "border-orange-100 bg-orange-50/40" },
    { label: "Maximiser le Score Global", value: poidsScore, set: setPoidsScore, accent: "accent-blue-600", text: "text-blue-600", chip: "bg-blue-50 text-blue-700 ring-blue-200", box: "border-blue-100 bg-blue-50/40" },
  ];

  const tabs = [
    { id: "article", label: "Par article", icon: Package },
    { id: "global", label: "Vue globale (Fournisseurs)", icon: Users },
  ] as const;

  const th = "px-5 py-3.5 text-[11px] uppercase tracking-wider font-semibold text-slate-500 whitespace-nowrap bg-slate-50/90";
  const td = "px-5 py-3.5 text-sm";

  return (
    <div className="space-y-8">
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100/70 p-1" role="tablist">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-all ${
              activeTab === id
                ? "bg-white text-blue-600 shadow-sm ring-1 ring-slate-200"
                : "text-slate-500 hover:bg-white/60 hover:text-slate-800"
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === "article" && (
        <div className="space-y-8">
          <Panel>
            <div className="flex flex-col items-end gap-4 md:flex-row">
              <div className="w-full flex-1">
                <label htmlFor="article-select" className="mb-2 block text-sm font-bold text-slate-700">
                  Sélectionnez un article
                </label>
                <div className="relative">
                  <select
                    id="article-select"
                    className={selectCls}
                    value={selectedArticle}
                    onChange={(e) => setSelectedArticle(e.target.value)}
                  >
                    <option value="">-- Choisir un article --</option>
                    {articles.map((a) => (
                      <option key={a.codeArticle} value={a.codeArticle}>
                        {a.codeArticle} ({a.nbFournisseurs} fournisseurs)
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
              {articleData.length > 0 && (
                <button
                  onClick={exportCSV}
                  className="flex h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/30 active:translate-y-0 active:scale-95 md:w-auto"
                >
                  <Download size={18} /> Exporter CSV
                </button>
              )}
            </div>
          </Panel>

          {!selectedArticle && (
            <EmptyHint
              icon={Package}
              title="Choisissez un article pour commencer"
              text="Comparez les fournisseurs d'un même article : prix, livraison, retours et recommandation de l'IA."
            />
          )}

          {loadingArticle && (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-14 text-sm font-semibold text-slate-500 shadow-sm">
              <RefreshCw className="animate-spin text-blue-500" size={20} /> Chargement des données...
            </div>
          )}

          {/* ✅ AFFICHAGE DU VRAI TOPSIS (PYTHON) - DESIGN VERT CLAIR (PASTEL) */}
          {pythonTopsis && (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-100 via-teal-100 to-green-50 p-6 text-emerald-950 shadow-sm border border-emerald-200 sm:p-8">
              <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-emerald-300/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-teal-200/30 blur-3xl" />

              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-white/70 p-3.5 shadow-sm ring-1 ring-emerald-200 backdrop-blur-sm">
                    <Star size={30} className="fill-yellow-400 text-yellow-500" />
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      <Sparkles size={13} /> Recommandation officielle · Algorithme TOPSIS
                    </p>
                    <p className="mt-2 text-3xl font-extrabold tracking-tight text-emerald-900">{pythonTopsis.fournisseur_recommande}</p>
                    <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-emerald-800">
                      D&apos;après le calcul multi-critères de notre Intelligence Artificielle, c&apos;est le meilleur fournisseur pour l&apos;article{" "}
                      <strong className="font-extrabold text-emerald-950">{selectedArticle}</strong>.
                    </p>
                  </div>
                </div>

                <div className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
                  {[
                    { label: "Score TOPSIS", value: pythonTopsis.score_topsis.toFixed(3) },
                    { label: "Prix médian", value: `${pythonTopsis.prix_median.toFixed(2)} TND` },
                    { label: "Risque retour", value: `${fmt(pythonTopsis.taux_retour)} %` },
                    { label: "Taux manquant", value: `${fmt(pythonTopsis.taux_manquant)} %` },
                  ].map((m) => (
                    <div key={m.label} className="rounded-xl bg-white/80 px-4 py-3 shadow-sm ring-1 ring-emerald-200 backdrop-blur-sm">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">{m.label}</p>
                      <p className="mt-1 text-lg font-extrabold text-emerald-950 tabular-nums">{m.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!loadingArticle && articleData.length > 0 && (
            <div className="space-y-8">
              <Panel
                title={`Détails de la comparaison pour ${selectedArticle}`}
                subtitle={`${articleData.length} fournisseur${articleData.length > 1 ? "s" : ""} comparé${articleData.length > 1 ? "s" : ""}.`}
                icon={Layers}
                className="!p-0"
              >
                <div className="-m-6 overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="border-b border-slate-200">
                      <tr>
                        <th className={th}>Fournisseur</th>
                        <th className={`${th} text-right`}>Prix Unitaire (TND)</th>
                        <th className={`${th} min-w-[150px]`}>Taux Réception</th>
                        <th className={`${th} text-center`}>Qté Manquante</th>
                        <th className={`${th} text-right`}>Délai Moyen</th>
                        <th className={`${th} text-right`}>Taux Retour Historique</th>
                        <th className={`${th} text-center text-red-600`}>Risque Retour (IA)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {articleData.map((s) => {
                        const recommended = pythonTopsis?.fournisseur_recommande === s.supplierName;
                        const risky = !!(s.risqueIA && s.risqueIA >= 5);
                        const w = s.tauxReception == null ? 0 : Math.max(0, Math.min(100, s.tauxReception));
                        return (
                          <tr key={s.supplierId} className={`transition-colors hover:bg-emerald-50/30 ${recommended ? "bg-emerald-50/40" : ""}`}>
                            <td className={td}>
                              <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-xs font-bold text-white shadow-sm">
                                  {initials(s.supplierName)}
                                </span>
                                <div>
                                  <p className="font-bold text-slate-800">{s.supplierName}</p>
                                  {recommended && (
                                    <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                      <Star size={10} className="fill-emerald-500 text-emerald-500" /> Recommandé
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className={`${td} text-right font-bold tabular-nums text-slate-800`}>{fmt(s.prix)}</td>
                            <td className={td}>
                              <div className="flex flex-col gap-1.5">
                                <span className="font-semibold tabular-nums text-slate-700">{fmt(s.tauxReception)} %</span>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className={`h-full rounded-full ${w < 100 ? "bg-orange-400" : "bg-emerald-500"}`}
                                    style={{ width: `${w}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className={`${td} text-center`}>
                              <span className={`font-bold tabular-nums ${s.qteManquante > 0 ? "rounded-md bg-orange-50 px-2.5 py-0.5 text-orange-600 ring-1 ring-orange-100" : "text-slate-300"}`}>
                                {s.qteManquante}
                              </span>
                            </td>
                            <td className={`${td} text-right tabular-nums text-slate-600`}>{fmt(s.delaiMoyen, 1)} j</td>
                            <td className={`${td} text-right tabular-nums text-slate-600`}>{fmt(s.tauxRetourQte)} %</td>
                            <td className={`${td} text-center`}>
                              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                                risky ? "border-red-200 bg-red-100 text-red-800" : "border-emerald-200 bg-emerald-100 text-emerald-800"
                              }`}>
                                {fmt(s.risqueIA)} %
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Panel>

              <Panel
                title="Prix Unitaire vs Risque de Retour (IA)"
                subtitle="Axe gauche : prix en TND. Axe droit : risque de retour en %."
                icon={BarChart3}
              >
                <div className="h-[320px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={articleData} margin={{ top: 16, right: 8, left: -8, bottom: 0 }} barGap={6}>
                      <defs>
                        <linearGradient id="gradPrix" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#60a5fa" />
                          <stop offset="100%" stopColor="#2563eb" stopOpacity={0.8} />
                        </linearGradient>
                        <linearGradient id="gradRisqueCmp" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f87171" />
                          <stop offset="100%" stopColor="#ef4444" stopOpacity={0.8} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={GRID_STROKE} />
                      <XAxis dataKey="supplierName" tick={AXIS_TICK} axisLine={false} tickLine={false} dy={8} />
                      <YAxis yAxisId="left" orientation="left" tick={{ ...AXIS_TICK, fill: "#2563eb" }} axisLine={false} tickLine={false} width={48} />
                      <YAxis yAxisId="right" orientation="right" tick={{ ...AXIS_TICK, fill: "#ef4444" }} axisLine={false} tickLine={false} width={48} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f8fafc", radius: 8 }} />
                      <Legend iconType="circle" iconSize={9} wrapperStyle={{ paddingTop: 12, fontSize: 13, fontWeight: 600 }} />
                      <Bar yAxisId="left" dataKey="prix" name="Prix (TND)" fill="url(#gradPrix)" radius={[8, 8, 0, 0]} maxBarSize={44} />
                      <Bar yAxisId="right" dataKey="risqueIA" name="Risque IA (%)" fill="url(#gradRisqueCmp)" radius={[8, 8, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

                          {/* Analyse Multi-Objectif (NSGA-II) - Version simplifiée */}
              {paretoData.length > 0 && (
                <Panel
                  title="Analyse des compromis (Prix vs Risque)"
                  subtitle="Ce graphique montre les fournisseurs qui offrent le meilleur équilibre. La taille de la bulle indique le volume de marchandises manquantes."
                  icon={Target}
                  chip="bg-indigo-50 ring-indigo-100 text-indigo-600"
                  bar="from-indigo-500 to-purple-500"
                >
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-indigo-700">
                      <span className="h-2 w-2 rounded-full bg-indigo-600" /> Risque faible (≤ 5%)
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-red-700">
                      <span className="h-2 w-2 rounded-full bg-red-500" /> Risque élevé (&gt; 5%)
                    </span>
                  </div>
                  
                  <div className="h-[360px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 10 }}>
                        <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} />
                        <XAxis type="number" dataKey="prix_median" name="Prix" unit=" TND" domain={['auto', 'auto']} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                        <YAxis type="number" dataKey="taux_retour" name="Risque IA" unit=" %" domain={['auto', 'auto']} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                        <ZAxis type="number" dataKey="taux_manquant" range={[100, 500]} name="Taux manquant" />
                        
                        {/* ✅ AJOUT DU TOOLTIP POUR VOIR LE NOM */}
                        <Tooltip content={<ParetoTooltip />} cursor={{ strokeDasharray: '4 4', stroke: "#a5b4fc" }} />
                        
                        {/* ✅ AJOUT DES ÉTIQUETTES (NOMS) SUR LES POINTS */}
                       <Scatter 
  name="Fournisseurs" 
  data={paretoData} 
  fill="#4f46e5" 
  fillOpacity={0.8}
  label={(props: any) => {
    const { x, y, payload } = props;
    // ✅ On cherche le nom dans payload (l'objet complet du fournisseur)
    const nom = payload?.fournisseur || payload?.Fournisseur || payload?.name || "—";
    return (
      <text x={x} y={y - 10} textAnchor="middle" fill="#475569" fontSize={11} fontWeight="bold">
        {nom}
      </text>
    );
  }}
>
  {paretoData.map((entry, index) => (
    <Cell key={`cell-${index}`} fill={entry.taux_retour > 5 ? "#ef4444" : "#4f46e5"} />
  ))}
</Scatter>
    
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === "global" && (
        <div className="space-y-8">
          <Panel
            title="Choisissez les fournisseurs à comparer"
            subtitle="De 2 à 5 fournisseurs."
            icon={Users}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {selectedSuppliers.map((id, index) => (
                <div key={index} className="flex items-end gap-2">
                  <div className="flex-1">
                    <label htmlFor={`supplier-${index}`} className="mb-1.5 flex items-center gap-2 text-sm font-bold text-slate-700">
                      <span
                        className="flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-bold text-white"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      >
                        {index + 1}
                      </span>
                      Fournisseur {index + 1}
                    </label>
                    <div className="relative">
                      <select
                        id={`supplier-${index}`}
                        className={selectCls}
                        value={id}
                        onChange={(e) => updateSupplierSelect(index, e.target.value)}
                      >
                        <option value="">-- Choisir --</option>
                        {suppliers.map((s) => (
                          <option key={s.id} value={s.id} disabled={selectedSuppliers.includes(s.id) && s.id !== id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>
                  {index >= 2 && (
                    <button
                      onClick={() => removeSupplierSelect(index)}
                      className="mb-[3px] rounded-xl border border-red-100 bg-red-50 p-3 text-red-500 transition-colors hover:bg-red-100 hover:text-red-700"
                      aria-label={`Retirer le fournisseur ${index + 1}`}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {selectedSuppliers.length < 5 && (
              <button
                onClick={addSupplierSelect}
                className="mt-5 inline-flex items-center gap-2 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-4 py-2.5 text-sm font-bold text-blue-600 transition-colors hover:border-blue-300 hover:bg-blue-50"
              >
                <Plus size={16} /> Ajouter un fournisseur
              </button>
            )}
          </Panel>

          {activeSuppliersGlobal.length < 2 && (
            <EmptyHint
              icon={Users}
              title="Sélectionnez au moins deux fournisseurs"
              text="Le tableau comparatif et le simulateur de décision apparaîtront dès que deux fournisseurs sont choisis."
            />
          )}

          {activeSuppliersGlobal.length >= 2 && (
            <div className="space-y-8">
              <Panel
                title="Simulateur de Décision"
                subtitle="Ajustez l'importance de chaque critère pour voir quel fournisseur est le meilleur selon vos priorités."
                icon={SlidersHorizontal}
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {sliders.map((sl) => (
                    <div key={sl.label} className={`rounded-xl border p-4 ${sl.box}`}>
                      <div className="flex items-start justify-between gap-2">
                        <label htmlFor={sl.label} className={`text-sm font-bold ${sl.text}`}>{sl.label}</label>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ring-1 ${sl.chip}`}>
                          {sl.value}%
                        </span>
                      </div>
                      <input
                        id={sl.label}
                        type="range"
                        min="0"
                        max="100"
                        value={sl.value}
                        onChange={(e) => sl.set(Number(e.target.value))}
                        className={`mt-4 h-2 w-full cursor-pointer ${sl.accent}`}
                      />
                      <p className="mt-2 text-[11px] font-semibold text-slate-400">
                        Poids effectif : <span className="tabular-nums text-slate-600">{pct(sl.value)} %</span>
                      </p>
                    </div>
                  ))}
                </div>

                {topsisWinner && (
                  <div className="relative mt-6 flex items-center gap-4 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-5">
                    <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-300/20 blur-2xl" />
                    <div className="relative rounded-xl bg-white p-3 shadow-sm ring-1 ring-emerald-100">
                      <Trophy size={26} className="text-yellow-500" />
                    </div>
                    <div className="relative">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Meilleur choix selon vos critères</p>
                      <p className="text-xl font-extrabold text-emerald-900">{topsisWinner.name}</p>
                      <p className="mt-0.5 text-sm text-emerald-800/80">
                        Ce fournisseur offre le meilleur compromis compte tenu des priorités définies.
                      </p>
                    </div>
                  </div>
                )}
              </Panel>

              <Panel
                title="Tableau comparatif global"
                subtitle="Les indicateurs clés de chaque fournisseur sélectionné."
                icon={Layers}
                className="!p-0"
              >
                <div className="-m-6 overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="border-b border-slate-200">
                      <tr>
                        <th className={th}>Critère</th>
                        {activeSuppliersGlobal.map((s, i) => (
                          <th key={s.id} className={`${th} text-center`}>
                            <div className="flex flex-col items-center gap-1.5">
                              <span
                                className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                                style={{ backgroundColor: COLORS[i % COLORS.length] }}
                              >
                                {initials(s.name)}
                              </span>
                              <span className="text-xs normal-case tracking-normal text-slate-700">{s.name}</span>
                              {topsisWinner?.id === s.id && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal text-yellow-700">
                                  <Trophy size={10} /> Meilleur choix
                                </span>
                              )}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr className="transition-colors hover:bg-blue-50/40">
                        <td className={`${td} font-semibold text-slate-700`}>Score global</td>
                        {activeSuppliersGlobal.map((s) => (
                          <td key={s.id} className={`${td} text-center font-extrabold tabular-nums text-blue-600`}>
                            {s.scoreGlobal?.toFixed(1) ?? "—"} <span className="text-[10px] font-medium text-slate-400">/ 100</span>
                          </td>
                        ))}
                      </tr>
                      <tr className="transition-colors hover:bg-blue-50/40">
                        <td className={`${td} font-semibold text-slate-700`}>Taux de réception</td>
                        {activeSuppliersGlobal.map((s) => (
                          <td key={s.id} className={`${td} text-center font-semibold tabular-nums text-slate-700`}>{fmt(s.iaTauxReception)} %</td>
                        ))}
                      </tr>
                      <tr className="bg-red-50/30 transition-colors hover:bg-red-50/60">
                        <td className={`${td} font-semibold text-red-600`}>Risque Retour (IA)</td>
                        {activeSuppliersGlobal.map((s) => (
                          <td key={s.id} className={`${td} text-center font-bold tabular-nums text-red-600`}>{fmt(s.iaTauxRetour)} %</td>
                        ))}
                      </tr>
                      <tr className="bg-orange-50/30 transition-colors hover:bg-orange-50/60">
                        <td className={`${td} font-semibold text-orange-600`}>Manquants</td>
                        {activeSuppliersGlobal.map((s) => (
                          <td key={s.id} className={`${td} text-center font-bold tabular-nums text-orange-600`}>{fmt(s.qteManquante, 0)}</td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </Panel>
            </div>
          )}
        </div>
      )}
    </div>
  );
}