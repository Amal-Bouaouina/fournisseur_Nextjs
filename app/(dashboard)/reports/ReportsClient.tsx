"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Download, BarChart3, AlertTriangle, ShieldCheck } from "lucide-react";

type Supplier = { id: string; name: string; scoreGlobal: number | null; iaTauxRetour: number | null; iaTauxManquant: number | null };
type Article = { codeArticle: string; nbFournisseurs: number };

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

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <FileText className="text-blue-600" /> Rapports et Exports
        </h2>
        <p className="text-slate-500 mt-1">Configurez et téléchargez vos analyses au format Word.</p>
      </div>

      {/* Onglets de sélection */}
      <div className="flex space-x-4 border-b">
        <button onClick={() => setReportType("general")} className={`pb-2 font-medium ${reportType === "general" ? "border-b-2 border-blue-600 text-blue-600" : "text-slate-500"}`}>Général</button>
        <button onClick={() => setReportType("supplier")} className={`pb-2 font-medium ${reportType === "supplier" ? "border-b-2 border-blue-600 text-blue-600" : "text-slate-500"}`}>Par Fournisseur</button>
        <button onClick={() => setReportType("article")} className={`pb-2 font-medium ${reportType === "article" ? "border-b-2 border-blue-600 text-blue-600" : "text-slate-500"}`}>Par Article</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Zone de configuration et d'aperçu */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Configuration du rapport</CardTitle>
            <CardDescription>Sélectionnez les éléments à inclure.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {reportType === "general" && (
              <div className="p-4 bg-slate-50 rounded text-center text-slate-600">
                Ce rapport contiendra la liste complète des fournisseurs avec leurs scores et risques.
              </div>
            )}

            {reportType === "supplier" && (
              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700">Choisir un fournisseur :</label>
                <select className="w-full border p-2 rounded-md" value={selectedSupplier} onChange={(e) => setSelectedSupplier(e.target.value)}>
                  <option value="">-- Sélectionner --</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>

                {activeSupplierData && (
                  <div className="mt-4 p-4 border rounded-lg bg-blue-50 border-blue-200 grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-xs text-slate-500 uppercase">Score</p>
                      <p className="text-xl font-bold text-blue-700">{activeSupplierData.scoreGlobal?.toFixed(1) || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase">Risque IA</p>
                      <p className={`text-xl font-bold ${activeSupplierData.iaTauxRetour && activeSupplierData.iaTauxRetour > 5 ? "text-red-600" : "text-green-600"}`}>
                        {activeSupplierData.iaTauxRetour ? `${activeSupplierData.iaTauxRetour.toFixed(2)} %` : "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase">Manquants</p>
                      <p className="text-xl font-bold text-orange-600">{activeSupplierData.iaTauxManquant?.toFixed(2) || "-"} %</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {reportType === "article" && (
              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700">Choisir un article :</label>
                <select className="w-full border p-2 rounded-md" value={selectedArticle} onChange={(e) => setSelectedArticle(e.target.value)}>
                  <option value="">-- Sélectionner --</option>
                  {articles.map(a => <option key={a.codeArticle} value={a.codeArticle}>{a.codeArticle} ({a.nbFournisseurs} fournisseurs)</option>)}
                </select>
                <div className="p-4 bg-slate-50 rounded text-sm text-slate-600">
                  Le rapport inclura une comparaison des fournisseurs de cet article (Prix, Risque, Taux de réception).
                </div>
              </div>
            )}

          </CardContent>
        </Card>

        {/* Zone de téléchargement */}
        <Card className="flex flex-col justify-between bg-slate-50">
          <CardHeader>
            <CardTitle className="text-lg">Téléchargement</CardTitle>
          </CardHeader>
          <CardContent>
            <a 
              href={isDownloadDisabled ? "#" : getDownloadUrl()}
              download
              className={`flex items-center justify-center rounded-md h-12 px-4 text-white font-medium w-full transition-colors ${
                isDownloadDisabled ? "bg-slate-300 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              <Download className="mr-2 h-5 w-5" /> 
              {isDownloadDisabled ? "Sélectionnez une option" : "Télécharger le rapport Word"}
            </a>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}