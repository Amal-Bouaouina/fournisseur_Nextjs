import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import ReportsClient from "./ReportsClient";

// 1. On extrait la requête de données dans un composant asynchrone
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

// 2. La page principale utilise <Suspense> pour gérer l'attente
export default function ReportsPage() {
  return (
    <Suspense 
      fallback={
        <div className="flex h-[50vh] items-center justify-center text-slate-500">
          <span className="animate-spin mr-2">⏳</span> Chargement des données de la base...
        </div>
      }
    >
      <ReportsData />
    </Suspense>
  );
}