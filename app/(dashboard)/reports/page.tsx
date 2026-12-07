import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import ReportsClient from "./ReportsClient";

async function ReportsData() {
  const [suppliers, articles] = await Promise.all([
    prisma.supplier.findMany({ 
      select: { id: true, name: true, scoreGlobal: true, iaTauxRetour: true, iaTauxManquant: true }, 
      orderBy: { name: "asc" } 
    }),
    prisma.$queryRaw<{ codeArticle: string; nbFournisseurs: number }[]>`
      SELECT "codeArticle", COUNT(DISTINCT "supplierId")::int AS "nbFournisseurs"
      FROM "Reception" WHERE "supplierId" IS NOT NULL
      GROUP BY "codeArticle" HAVING COUNT(DISTINCT "supplierId") >= 2
      ORDER BY "codeArticle" LIMIT 1000`
  ]);

  return <ReportsClient suppliers={suppliers} articles={articles} />;
}

function ReportsSkeleton() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-8">
      {/* En-tête */}
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-xl bg-slate-200" />
        <div className="space-y-2">
          <div className="h-8 w-64 rounded-lg bg-slate-200" />
          <div className="h-4 w-80 max-w-full rounded bg-slate-200/70" />
        </div>
      </div>
      {/* Onglets */}
      <div className="h-12 w-full max-w-md rounded-xl bg-slate-200" />
      {/* Cartes */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="h-80 rounded-2xl bg-slate-200/70 md:col-span-2" />
        <div className="h-80 rounded-2xl bg-slate-300/70" />
      </div>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<ReportsSkeleton />}>
      <ReportsData />
    </Suspense>
  );
}