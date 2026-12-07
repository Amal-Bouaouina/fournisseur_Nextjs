import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { MissingQuantityChart, RiskChart, AlertsPieChart, TimelineChart } from "@/components/DashboardCharts";
import {
  Users, Package, AlertTriangle, RotateCcw,
  PackageX, ShieldAlert, BellRing, Activity, Inbox,
} from "lucide-react";

type Tone = "blue" | "emerald" | "orange" | "red";

const TONES: Record<Tone, { bar: string; chip: string; icon: string; glow: string; value: string; border: string }> = {
  blue:    { bar: "from-blue-500 to-sky-400",       chip: "bg-blue-50 ring-blue-100",       icon: "text-blue-600",    glow: "bg-blue-400/10",    value: "text-slate-900", border: "border-b-blue-500" },
  emerald: { bar: "from-emerald-500 to-teal-400",   chip: "bg-emerald-50 ring-emerald-100", icon: "text-emerald-600", glow: "bg-emerald-400/10", value: "text-slate-900", border: "border-b-emerald-500" },
  orange:  { bar: "from-orange-500 to-amber-400",   chip: "bg-orange-50 ring-orange-100",   icon: "text-orange-600",  glow: "bg-orange-400/10",  value: "text-orange-600", border: "border-b-orange-500" },
  red:     { bar: "from-red-500 to-rose-400",       chip: "bg-red-50 ring-red-100",         icon: "text-red-600",     glow: "bg-red-400/10",     value: "text-slate-900", border: "border-b-red-500" },
};

function KpiCard({ label, value, icon: Icon, tone, footer }: { label: string; value: React.ReactNode; icon: React.ElementType; tone: Tone; footer: React.ReactNode; }) {
  const t = TONES[tone];
  return (
    // ✅ EFFET 3D : Bordure de base épaisse + ombre profonde + soulèvement au survol
    <div className={`group relative overflow-hidden rounded-2xl border border-slate-200 border-b-4 ${t.border} bg-gradient-to-b from-white to-slate-50/50 p-6 shadow-lg transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl`}>
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${t.bar}`} />
      <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl ${t.glow}`} />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
          <div className={`mt-2 text-4xl font-extrabold tabular-nums tracking-tight ${t.value}`}>{value}</div>
        </div>
        <div className={`rounded-xl p-3 ring-1 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${t.chip}`}>
          <Icon className={`h-6 w-6 ${t.icon}`} />
        </div>
      </div>

      <div className="relative mt-5 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">
        {footer}
      </div>
    </div>
  );
}

function ChartCard({ title, description, icon: Icon, tone, children }: { title: string; description: string; icon: React.ElementType; tone: Tone; children: React.ReactNode; }) {
  const t = TONES[tone];
  return (
    // ✅ EFFET 3D : Ombre profonde et soulèvement au survol
    <section className="group rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/30 p-6 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
      <header className="flex items-start gap-3 border-b border-slate-100 pb-4">
        <div className={`rounded-xl p-2.5 ring-1 ${t.chip} transition-transform duration-300 group-hover:scale-110`}>
          <Icon className={`h-5 w-5 ${t.icon}`} />
        </div>
        <div>
          <h3 className="text-base font-bold leading-tight text-slate-800">{title}</h3>
          <p className="mt-0.5 text-sm text-slate-500">{description}</p>
        </div>
      </header>
      <div className="pt-2">{children}</div>
    </section>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex h-[300px] flex-col items-center justify-center gap-3 text-slate-400">
      <div className="rounded-full bg-slate-50 p-4 ring-1 ring-slate-100">
        <Inbox className="h-7 w-7" />
      </div>
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

async function DashboardData() {
  const totalSuppliers = await prisma.supplier.count();
  const totalReceptions = await prisma.reception.count();
  const totalReturns = await prisma.return.count();

  const aggregateReceptions = await prisma.reception.aggregate({ _sum: { qteCommandee: true, qteRecue: true } });
  const totalQteCmd = aggregateReceptions._sum.qteCommandee || 0;
  const totalQteRecue = aggregateReceptions._sum.qteRecue || 0;
  const totalManquante = totalQteCmd - totalQteRecue;
  const tauxRetourGlobal = totalReceptions > 0 ? ((totalReturns / totalReceptions) * 100).toFixed(2) : "0.00";

  const suppliers = await prisma.supplier.findMany({ include: { receptions: true } });
  const chartMissingData = suppliers.map((supplier) => {
    let cmd = 0; let recue = 0;
    supplier.receptions.forEach((r) => { cmd += r.qteCommandee; recue += r.qteRecue; });
    return { name: supplier.name, manquante: Math.max(0, cmd - recue) };
  }).filter(s => s.manquante > 0).sort((a, b) => b.manquante - a.manquante).slice(0, 5);

  const chartRiskData = await prisma.supplier.findMany({
    where: { iaTauxRetour: { not: null } },
    orderBy: { iaTauxRetour: "desc" },
    take: 5,
    select: { name: true, iaTauxRetour: true }
  }).then(data => data.map(d => ({ name: d.name, risque: d.iaTauxRetour || 0 })));

  const alertsGroup = await prisma.alert.groupBy({ by: ['severity'], _count: { id: true }, where: { isRead: false } });
  const chartAlertsData = alertsGroup.map(a => ({ name: a.severity === "CRITIQUE" ? "Critique" : a.severity === "HAUTE" ? "Haute" : "Moyenne", value: a._count.id }));

  const allReceptions = await prisma.reception.findMany({ select: { dateCreation: true } });
  const months = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"];
  const timelineMap = new Map<string, number>();
  months.forEach(m => timelineMap.set(m, 0));
  allReceptions.forEach(r => {
    const m = months[new Date(r.dateCreation).getMonth()];
    timelineMap.set(m, (timelineMap.get(m) || 0) + 1);
  });
  const chartTimelineData = Array.from(timelineMap.entries()).map(([mois, receptions]) => ({ mois, receptions }));

  const fr = new Intl.NumberFormat("fr-FR");
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Vue d&apos;ensemble</h2>
          <p className="mt-1 text-sm text-slate-500">Suivi de la performance et du risque de vos fournisseurs en un coup d&apos;œil.</p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold capitalize text-slate-600 shadow-sm">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          {today}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Fournisseurs" value={totalSuppliers} icon={Users} tone="blue" footer="Partenaires enregistrés" />
        <KpiCard label="Total Réceptions" value={fr.format(totalReceptions)} icon={Package} tone="emerald" footer="Commandes livrées" />
        <KpiCard label="Quantités Manquantes" value={fr.format(totalManquante)} icon={AlertTriangle} tone="orange" footer={<>Sur <span className="font-bold text-slate-700">{fr.format(totalQteCmd)}</span> commandées</>} />
        <KpiCard label="Total Retours" value={fr.format(totalReturns)} icon={RotateCcw} tone="red" footer={<>Taux global : <span className="rounded-full bg-red-50 px-2 py-0.5 font-bold text-red-600">{tauxRetourGlobal} %</span></>} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Top 5 Fournisseurs (Manquants)" description="Plus grand écart entre quantités commandées et reçues." icon={PackageX} tone="orange">
          {chartMissingData.length > 0 ? <MissingQuantityChart data={chartMissingData} /> : <EmptyState message="Aucune donnée." />}
        </ChartCard>
        <ChartCard title="Top 5 Fournisseurs à Risque (IA)" description="Plus haute probabilité de retour prédite par le modèle." icon={ShieldAlert} tone="red">
          {chartRiskData.length > 0 ? <RiskChart data={chartRiskData} /> : <EmptyState message="Aucun risque calculé." />}
        </ChartCard>
        <ChartCard title="Répartition des Alertes Actives" description="État de santé global de vos fournisseurs (alertes non lues)." icon={BellRing} tone="orange">
          {chartAlertsData.length > 0 ? <AlertsPieChart data={chartAlertsData} /> : <EmptyState message="Aucune alerte active." />}
        </ChartCard>
        <ChartCard title="Évolution des Réceptions" description="Nombre de réceptions enregistrées par mois." icon={Activity} tone="blue">
          <TimelineChart data={chartTimelineData} />
        </ChartCard>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-9 w-64 rounded-lg bg-slate-200" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-40 rounded-2xl bg-slate-200/70" />)}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[...Array(4)].map((_, i) => <div key={i} className="h-96 rounded-2xl bg-slate-200/70" />)}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardData />
    </Suspense>
  );
}