import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Download } from "lucide-react";

export default function ReportsPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <FileText className="text-blue-600" /> Rapports et Exports
        </h2>
        <p className="text-slate-500 mt-1">Téléchargez vos données d'analyse au format professionnel.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Carte d'export Word */}
        <Card>
          <CardHeader>
            <CardTitle>Rapport Fournisseurs (Word)</CardTitle>
            <CardDescription>
              Générez un document Word professionnel contenant l'analyse complète de vos fournisseurs, avec mise en forme et couleurs d'alerte.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <a 
              href="/api/reports/export" 
              download
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors h-10 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 w-full"
            >
              <Download className="mr-2 h-4 w-4" />
              Télécharger le rapport Word (.docx)
            </a>
          </CardContent>
        </Card>

        {/* Carte PDF (Toujours pour plus tard) */}
        <Card className="opacity-70 bg-slate-50">
          <CardHeader>
            <CardTitle>Rapport Global (PDF)</CardTitle>
            <CardDescription>
              Générez un rapport PDF avec les graphiques du Dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <button 
              disabled
              className="inline-flex items-center justify-center rounded-md text-sm font-medium h-10 px-4 py-2 bg-slate-300 text-slate-500 w-full cursor-not-allowed"
            >
              <Download className="mr-2 h-4 w-4" />
              Bientôt disponible
            </button>
          </CardContent>
        </Card>
        
      </div>
    </div>
  );
}