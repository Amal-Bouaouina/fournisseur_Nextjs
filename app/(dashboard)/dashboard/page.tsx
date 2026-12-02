import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MissingQuantityChart, RiskChart, AlertsPieChart, TimelineChart } from "@/components/DashboardCharts";
import { Users, Package, AlertTriangle, RotateCcw } from "lucide-react";

// 1. On isole la récupération des données dans un composant séparé
async function DashboardData() {
  const totalSuppliers = await prisma.supplier.count();
  const totalReceptions = await prisma.reception.count();
  const totalReturns = await prisma.return.count();

  const aggregateReceptions = await prisma.reception.aggregate({
    _sum: { qteCommandee: true, qteRecue: true },
  });

  const totalQteCmd = aggregateReceptions._sum.qteCommandee || 0;
  const totalQteRecue = aggregateReceptions._sum.qteRecue || 0;
  const totalManquante = totalQteCmd - totalQteRecue;
  const tauxRetourGlobal = totalReceptions > 0 ? ((totalReturns / totalReceptions) * 100).toFixed(2) : "0.00";

  // Données Graphique 1
  const suppliers = await prisma.supplier.findMany({ include: { receptions: true } });
  const chartMissingData = suppliers.map((supplier) => {
    let cmd = 0;
    let recue = 0;
    supplier.receptions.forEach((r) => { cmd += r.qteCommandee; recue += r.qteRecue; });
    return { name: supplier.name, manquante: Math.max(0, cmd - recue) };
  })
  .filter(s => s.manquante > 0)
  .sort((a, b) => b.manquante - a.manquante)
  .slice(0, 5);

  // Données Graphique 2
  const chartRiskData = await prisma.supplier.findMany({
    where: { iaTauxRetour: { not: null } },
    orderBy: { iaTauxRetour: "desc" },
    take: 5,
    select: { name: true, iaTauxRetour: true }
  }).then(data => data.map(d => ({ name: d.name, risque: d.iaTauxRetour || 0 })));

  // Données Graphique 3
  const alertsGroup = await prisma.alert.groupBy({
    by: ['severity'],
    _count: { id: true },
    where: { isRead: false }
  });
  const chartAlertsData = alertsGroup.map(a => ({
    name: a.severity === "CRITIQUE" ? "Critique" : a.severity === "HAUTE" ? "Haute" : "Moyenne",
    value: a._count.id
  }));

  // Données Graphique 4
  const allReceptions = await prisma.reception.findMany({ select: { dateCreation: true } });
  const months = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"];
  const timelineMap = new Map<string, number>();
  months.forEach(m => timelineMap.set(m, 0));
  allReceptions.forEach(r => {
    const m = months[new Date(r.dateCreation).getMonth()];
    timelineMap.set(m, (timelineMap.get(m) || 0) + 1);
  });
  const chartTimelineData = Array.from(timelineMap.entries()).map(([mois, receptions]) => ({ mois, receptions }));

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
          <CardContent><div className="text-3xl font-bold text-slate-800">{totalSuppliers}</div></CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Réceptions</CardTitle>
            <Package className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent><div className="text-3xl font-bold text-slate-800">{totalReceptions}</div></CardContent>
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

      {/* Grille des Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Fournisseurs (Manquants)</CardTitle>
            <CardDescription>Les fournisseurs ayant le plus grand écart entre commandé et reçu.</CardDescription>
          </CardHeader>
          <CardContent>
            {chartMissingData.length > 0 ? <MissingQuantityChart data={chartMissingData} /> : <p className="text-center text-slate-500 py-10">Aucune donnée.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top 5 Fournisseurs à Risque (IA)</CardTitle>
            <CardDescription>Fournisseurs avec la plus haute probabilité de retour prédite.</CardDescription>
          </CardHeader>
          <CardContent>
            {chartRiskData.length > 0 ? <RiskChart data={chartRiskData} /> : <p className="text-center text-slate-500 py-10">Aucun risque calculé.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Répartition des Alertes Actives</CardTitle>
            <CardDescription>État de santé global de vos fournisseurs (Alertes non lues).</CardDescription>
          </CardHeader>
          <CardContent>
            {chartAlertsData.length > 0 ? <AlertsPieChart data={chartAlertsData} /> : <p className="text-center text-slate-500 py-10">Aucune alerte active.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Évolution des Réceptions</CardTitle>
            <CardDescription>Nombre de réceptions enregistrées par mois.</CardDescription>
          </CardHeader>
          <CardContent>
            <TimelineChart data={chartTimelineData} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// 2. La page principale (non-async) qui utilise Suspense
export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-slate-500">Chargement du tableau de bord...</div>}>
      <DashboardData />
    </Suspense>
  );
}