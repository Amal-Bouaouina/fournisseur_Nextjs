import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import CompareView from "@/components/CompareView";

async function CompareData() {
  const [suppliers, articles] = await Promise.all([
    prisma.supplier.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        scoreGlobal: true,
        iaTauxRetour: true,
        iaTauxManquant: true,
        iaTauxReception: true,
        qteManquante: true,
        iaDelaiMoyen: true,
      },
    }),
    // Articles fournis par au moins 2 fournisseurs
    prisma.$queryRaw<{ codeArticle: string; nbFournisseurs: number }[]>`
      SELECT "codeArticle" AS "codeArticle", COUNT(DISTINCT "supplierId")::int AS "nbFournisseurs"
      FROM "Reception"
      WHERE "supplierId" IS NOT NULL
      GROUP BY "codeArticle"
      HAVING COUNT(DISTINCT "supplierId") >= 2
      ORDER BY COUNT(DISTINCT "supplierId") DESC, "codeArticle"
      LIMIT 3000`,
  ]);

  return <CompareView suppliers={suppliers} articles={articles} />;
}

export default function ComparePage() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Comparaison des Fournisseurs</h2>
        <p className="text-slate-500 mt-1">
          Comparez des fournisseurs globalement, ou sur un article précis (prix, livraison, retours).
        </p>
      </div>

      <Suspense fallback={<div className="p-8 text-center text-slate-500">Chargement des données...</div>}>
        <CompareData />
      </Suspense>
    </div>
  );
}