"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Download, Check, Trophy, Search, RefreshCw } from "lucide-react";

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

  // --- ÉTATS ONGLET GLOBAL ---
  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>(["", ""]);

  // --- LOGIQUE ONGLET ARTICLE ---
  useEffect(() => {
    if (!selectedArticle) {
      setArticleData([]);
      return;
    }
    setLoadingArticle(true);
    fetch(`/api/compare/article?code=${encodeURIComponent(selectedArticle)}`)
      .then((res) => res.json())
      .then((data) => setArticleData(data))
      .catch((err) => console.error(err))
      .finally(() => setLoadingArticle(false));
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

          {loadingArticle && <div className="text-center py-10 text-slate-500"><RefreshCw className="animate-spin inline mr-2" /> Chargement...</div>}

          {!loadingArticle && articleData.length > 0 && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Comparaison pour l'article {selectedArticle}</CardTitle>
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

              {/* Graphique pour l'article */}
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
             <div className="text-center py-10 text-slate-500 bg-slate-50 rounded-lg border-2 border-dashed">
             {/* Tableau Global simplifié pour l'exemple */}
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
                 </tbody>
               </table>
             </div>
           </div>
          )}
        </div>
      )}
    </div>
  );
}