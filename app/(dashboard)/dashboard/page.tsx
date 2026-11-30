import { prisma } from "@/lib/prisma"; // ✅ AJOUTER
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import DashboardChart from "@/components/DashboardChart";
import { Users, Package, AlertTriangle, RotateCcw } from "lucide-react";


export default async function DashboardPage() {
  // ... le reste de votre code reste identique
  const totalSuppliers = await prisma.supplier.count();

  // 2. Récupérer le nombre total de réceptions et de retours
  const totalReceptions = await prisma.reception.count();
  const totalReturns = await prisma.return.count();

  // 3. Calculer les totaux de quantités (commandées et reçues)
  const aggregateReceptions = await prisma.reception.aggregate({
    _sum: {
      qteCommandee: true,
      qteRecue: true,
    },
  });

  const totalQteCmd = aggregateReceptions._sum.qteCommandee || 0;
  const totalQteRecue = aggregateReceptions._sum.qteRecue || 0;
  const totalManquante = totalQteCmd - totalQteRecue;
  
  // Calcul du taux de retour global (approximatif basé sur le nombre de retours vs réceptions)
  // Pour un vrai taux de retour sur quantité, il faudrait lier les retours aux quantités reçues
  const tauxRetourGlobal = totalReceptions > 0 ? ((totalReturns / totalReceptions) * 100).toFixed(2) : "0.00";

  // 4. Récupérer les données pour le graphique (Top 5 fournisseurs avec le plus de quantités manquantes)
  const suppliers = await prisma.supplier.findMany({
    include: {
      receptions: true,
    },
  });

  const chartData = suppliers.map((supplier) => {
    let cmd = 0;
    let recue = 0;
    supplier.receptions.forEach((r) => {
      cmd += r.qteCommandee;
      recue += r.qteRecue;
    });
    return {
      name: supplier.name,
      manquante: Math.max(0, cmd - recue), // On évite les nombres négatifs
    };
  })
  .filter(s => s.manquante > 0) // On ne garde que ceux qui ont des manquants
  .sort((a, b) => b.manquante - a.manquante) // On trie du plus grand au plus petit
  .slice(0, 5); // On garde le Top 5

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Vue d'ensemble</h2>
      </div>
      
      {/* Cartes KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Fournisseurs</CardTitle>
            <Users className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{totalSuppliers}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Réceptions</CardTitle>
            <Package className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{totalReceptions}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Quantités Manquantes</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">
              {new Intl.NumberFormat('fr-FR').format(totalManquante)}
            </div>
            <p className="text-xs text-slate-500 mt-1">Sur {new Intl.NumberFormat('fr-FR').format(totalQteCmd)} commandées</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Retours</CardTitle>
            <RotateCcw className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{totalReturns}</div>
            <p className="text-xs text-slate-500 mt-1">Taux global : {tauxRetourGlobal} %</p>
          </CardContent>
        </Card>
      </div>

      {/* Graphique */}
      <Card>
        <CardHeader>
          <CardTitle>Top 5 Fournisseurs (Quantités Manquantes)</CardTitle>
          <CardDescription>
            Les fournisseurs ayant le plus grand écart entre les quantités commandées et reçues.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length > 0 ? (
            <DashboardChart data={chartData} />
          ) : (
            <div className="text-center py-10 text-slate-500">Aucune quantité manquante à afficher.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}