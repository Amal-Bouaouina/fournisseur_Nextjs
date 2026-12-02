"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ScatterChart, Scatter, ZAxis, Cell // ✅ Ajout de Cell
} from "recharts";
import { Download, RefreshCw, SlidersHorizontal, Star, Trophy } from "lucide-react";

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

export default function CompareView({
  suppliers,
  articles,
}: {
  suppliers: Supplier[];
  articles: Article[];
}) {
  const [activeTab, setActiveTab] = useState<"article" | "global">("article");

  // --- ÉTATS ONGLET ARTICLE ---
  const [selectedArticle, setSelectedArticle] = useState<string>("");
  const [articleData, setArticleData] = useState<ArticleStat[]>([]);
  const [loadingArticle, setLoadingArticle] = useState(false);
  
  // --- ÉTAT POUR LE VRAI TOPSIS PYTHON ---
  const [pythonTopsis, setPythonTopsis] = useState<PythonTopsis | null>(null);
  const [loadingTopsis, setLoadingTopsis] = useState(false);

  // --- ÉTAT POUR LE FRONT DE PARETO (✅ Déplacé à l'intérieur du composant) ---
  const [paretoData, setParetoData] = useState<any[]>([]);

  // --- ÉTATS ONGLET GLOBAL ---
  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>(["", ""]);

  // --- ÉTATS SIMULATEUR TOPSIS (JS) ---
  const [poidsRisque, setPoidsRisque] = useState(40);
  const [poidsManquant, setPoidsManquant] = useState(30);
  const [poidsScore, setPoidsScore] = useState(30);

  // --- LOGIQUE ONGLET ARTICLE ---
  useEffect(() => {
    if (!selectedArticle) {
      setArticleData([]);
      setPythonTopsis(null);
      setParetoData([]);
      return;
    }
    
    // 1. Chargement des données de l'article (Next.js API)
    setLoadingArticle(true);
    fetch(`/api/compare/article?code=${encodeURIComponent(selectedArticle)}`)
      .then((res) => res.json())
      .then((data) => setArticleData(data))
      .catch((err) => console.error(err))
      .finally(() => setLoadingArticle(false));

    // 2. Chargement de la recommandation TOPSIS (Python API)
    setLoadingTopsis(true);
    fetch(`/api/ml/topsis/${encodeURIComponent(selectedArticle)}`)
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (data && !data.error) setPythonTopsis(data);
        else setPythonTopsis(null);
      })
      .catch(() => setPythonTopsis(null))
      .finally(() => setLoadingTopsis(false));

    // 3. Chargement du Front de Pareto (Python API)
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

  // --- LOGIQUE ONGLET GLOBAL ---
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

  // --- CALCUL DU GAGNANT TOPSIS SIMULATEUR (JS) ---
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


  return (
    <div className="space-y-6">
      {/* BOUTONS ONGLETS */}
      <div className="flex space-x-2 border-b">
        <button
          onClick={() => setActiveTab("article")}
          className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
            activeTab === "article" ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Par article
        </button>
        <button
          onClick={() => setActiveTab("global")}
          className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
            activeTab === "global" ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Vue globale (Fournisseurs)
        </button>
      </div>

      {/* ======================================================== */}
      {/* ONGLET 1 : PAR ARTICLE */}
      {/* ======================================================== */}
      {activeTab === "article" && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4 items-end">
                <div className="flex-1 w-full">
                  <label className="block text-sm font-bold text-slate-700 mb-2">Sélectionnez un article</label>
                  <select
                    className="w-full border p-2 rounded-md bg-white"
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
                </div>
                {articleData.length > 0 && (
                  <button
                    onClick={exportCSV}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium"
                  >
                    <Download size={18} /> Exporter CSV
                  </button>
                )}
              </div>
            </CardContent>
          </Card>

          {loadingArticle && <div className="text-center py-10 text-slate-500"><RefreshCw className="animate-spin inline mr-2" /> Chargement des données...</div>}

          {/* AFFICHAGE DU VRAI TOPSIS (PYTHON) */}
          {pythonTopsis && (
            <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 shadow-sm">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="bg-white p-3 rounded-full shadow-sm">
                  <Star size={28} className="text-yellow-500 fill-yellow-500" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Recommandation Officielle (Algorithme TOPSIS)</h3>
                  <p className="text-sm text-slate-600">
                    D'après le calcul multi-critères de notre Intelligence Artificielle, le meilleur fournisseur pour l'article <strong>{selectedArticle}</strong> est :
                  </p>
                  <div className="mt-2 flex items-center gap-4 text-sm font-semibold">
                    <span className="text-xl text-blue-700">{pythonTopsis.fournisseur_recommande}</span>
                    <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded">Score TOPSIS : {pythonTopsis.score_topsis.toFixed(3)}</span>
                    <span className="text-slate-500">Prix : {pythonTopsis.prix_median.toFixed(2)} TND</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {!loadingArticle && articleData.length > 0 && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Détails de la comparaison pour {selectedArticle}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-100 border-b">
                          <th className="px-4 py-3 text-left">Fournisseur</th>
                          <th className="px-4 py-3 text-center">Prix Unitaire (TND)</th>
                          <th className="px-4 py-3 text-center">Taux Réception</th>
                          <th className="px-4 py-3 text-center">Qté Manquante</th>
                          <th className="px-4 py-3 text-center">Délai Moyen</th>
                          <th className="px-4 py-3 text-center">Taux Retour Historique</th>
                          <th className="px-4 py-3 text-center text-red-600">Risque Retour (IA)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {articleData.map((s) => (
                          <tr key={s.supplierId} className="border-b hover:bg-slate-50">
                            <td className="px-4 py-3 font-bold text-slate-800">{s.supplierName}</td>
                            <td className="px-4 py-3 text-center font-semibold">{fmt(s.prix)}</td>
                            <td className="px-4 py-3 text-center">{fmt(s.tauxReception)} %</td>
                            <td className="px-4 py-3 text-center text-orange-600">{s.qteManquante}</td>
                            <td className="px-4 py-3 text-center">{fmt(s.delaiMoyen, 1)} j</td>
                            <td className="px-4 py-3 text-center">{fmt(s.tauxRetourQte)} %</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2 py-1 rounded text-xs font-bold ${s.risqueIA && s.risqueIA >= 5 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                {fmt(s.risqueIA)} %
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Graphique Barres pour l'article */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-center">Prix Unitaire vs Risque de Retour (IA)</CardTitle>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={articleData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="supplierName" />
                      <YAxis yAxisId="left" orientation="left" stroke="#2563eb" />
                      <YAxis yAxisId="right" orientation="right" stroke="#ef4444" />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="left" dataKey="prix" name="Prix (TND)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                      <Bar yAxisId="right" dataKey="risqueIA" name="Risque IA (%)" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* NOUVEAU GRAPHIQUE : Front de Pareto (✅ Placé au bon endroit) */}
              {paretoData.length > 0 && (
                <Card className="border-indigo-200 shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-center text-indigo-700">Analyse Multi-Objectif (NSGA-II)</CardTitle>
                    <CardDescription className="text-center">
                      Ce graphique montre les fournisseurs "non-dominés" (Front de Pareto). 
                      Taille de la bulle = Taux de manquant.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" dataKey="prix_median" name="Prix" unit=" TND" domain={['auto', 'auto']} />
                        <YAxis type="number" dataKey="taux_retour" name="Risque IA" unit=" %" domain={['auto', 'auto']} />
                        <ZAxis type="number" dataKey="taux_manquant" range={[100, 500]} name="Taux manquant" />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                        <Legend />
                        <Scatter name="Fournisseurs Pareto" data={paretoData} fill="#4f46e5">
                          {paretoData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.taux_retour > 5 ? "#ef4444" : "#4f46e5"} />
                          ))}
                        </Scatter>
                      </ScatterChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* ONGLET 2 : VUE GLOBALE */}
      {/* ======================================================== */}
      {activeTab === "global" && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedSuppliers.map((id, index) => (
                  <div key={index} className="flex gap-2 items-end">
                    <div className="flex-1">
                      <label className="block text-sm font-bold text-slate-700 mb-1">Fournisseur {index + 1}</label>
                      <select
                        className="w-full border p-2 rounded-md bg-white"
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
                    </div>
                    {index >= 2 && (
                      <button onClick={() => removeSupplierSelect(index)} className="p-2 mb-[2px] text-red-500 hover:bg-red-50 rounded">
                        X
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {selectedSuppliers.length < 5 && (
                <button onClick={addSupplierSelect} className="text-sm text-blue-600 font-medium hover:underline">
                  + Ajouter un fournisseur
                </button>
              )}
            </CardContent>
          </Card>

          {activeSuppliersGlobal.length >= 2 && (
            <div className="space-y-6">
              
              {/* 🎛️ SIMULATEUR TOPSIS */}
              <Card className="bg-slate-50 border-blue-200">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <SlidersHorizontal size={20} className="text-blue-600" /> Simulateur de Décision
                  </CardTitle>
                  <CardDescription>Ajustez l'importance de chaque critère pour voir quel fournisseur est le meilleur selon vos priorités.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Slider Risque */}
                    <div>
                      <label className="text-sm font-bold text-red-600 flex justify-between">
                        <span>Minimiser le Risque IA</span> <span>{poidsRisque}%</span>
                      </label>
                      <input type="range" min="0" max="100" value={poidsRisque} onChange={(e) => setPoidsRisque(Number(e.target.value))} className="w-full accent-red-600 mt-2" />
                    </div>
                    {/* Slider Manquant */}
                    <div>
                      <label className="text-sm font-bold text-orange-600 flex justify-between">
                        <span>Minimiser les Manquants</span> <span>{poidsManquant}%</span>
                      </label>
                      <input type="range" min="0" max="100" value={poidsManquant} onChange={(e) => setPoidsManquant(Number(e.target.value))} className="w-full accent-orange-600 mt-2" />
                    </div>
                    {/* Slider Score */}
                    <div>
                      <label className="text-sm font-bold text-blue-600 flex justify-between">
                        <span>Maximiser le Score Global</span> <span>{poidsScore}%</span>
                      </label>
                      <input type="range" min="0" max="100" value={poidsScore} onChange={(e) => setPoidsScore(Number(e.target.value))} className="w-full accent-blue-600 mt-2" />
                    </div>
                  </div>

                  {/* Bandeau du Gagnant */}
                  {topsisWinner && (
                    <div className="mt-6 flex items-center gap-3 rounded-lg border border-green-300 bg-green-100 px-4 py-3 text-green-900">
                      <Trophy size={24} className="text-yellow-600 shrink-0" />
                      <div>
                        <p className="font-bold text-lg">Meilleur choix selon vos critères : {topsisWinner.name}</p>
                        <p className="text-sm">Ce fournisseur offre le meilleur compromis compte tenu des priorités définies.</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Tableau Global */}
              <div className="text-center py-10 text-slate-500 bg-slate-50 rounded-lg border-2 border-dashed">
                <p className="font-medium text-lg text-slate-700 mb-4">Tableau comparatif global</p>
                <div className="max-w-3xl mx-auto overflow-x-auto bg-white rounded border">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="px-4 py-3">Critère</th>
                        {activeSuppliersGlobal.map((s) => (
                          <th key={s.id} className="px-4 py-3 text-center">{s.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b">
                        <td className="px-4 py-3 font-medium">Score global</td>
                        {activeSuppliersGlobal.map((s) => (
                          <td key={s.id} className="px-4 py-3 text-center font-bold text-blue-600">
                            {s.scoreGlobal?.toFixed(1) ?? "—"} / 100
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b">
                        <td className="px-4 py-3 font-medium">Taux de réception</td>
                        {activeSuppliersGlobal.map((s) => (
                          <td key={s.id} className="px-4 py-3 text-center">{fmt(s.iaTauxReception)} %</td>
                        ))}
                      </tr>
                      <tr className="border-b">
                        <td className="px-4 py-3 font-medium text-red-600">Risque Retour (IA)</td>
                        {activeSuppliersGlobal.map((s) => (
                          <td key={s.id} className="px-4 py-3 text-center text-red-600">{fmt(s.iaTauxRetour)} %</td>
                        ))}
                      </tr>
                      <tr className="border-b">
                        <td className="px-4 py-3 font-medium text-orange-600">Manquants</td>
                        {activeSuppliersGlobal.map((s) => (
                          <td key={s.id} className="px-4 py-3 text-center text-orange-600">{fmt(s.qteManquante, 0)}</td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}