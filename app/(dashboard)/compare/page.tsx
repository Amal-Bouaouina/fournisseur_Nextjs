import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import CompareView from "@/components/CompareView";
import { GitCompare } from "lucide-react";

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

function CompareSkeleton() {
  return (
    <div className="animate-pulse space-y-8">
      <div className="h-12 w-full max-w-md rounded-xl bg-slate-200" />
      <div className="h-32 rounded-2xl bg-slate-200/70" />
      <div className="h-72 rounded-2xl bg-slate-200/70" />
    </div>
  );
}

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* En-tête */}
      <div className="flex items-center gap-4">
        <div className="rounded-xl bg-blue-100 p-3 text-blue-600 ring-1 ring-blue-200">
          <GitCompare size={28} />
        </div>
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Comparaison des Fournisseurs</h2>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Comparez des fournisseurs globalement, ou sur un article précis (prix, livraison, retours).
          </p>
        </div>
      </div>

      <Suspense fallback={<CompareSkeleton />}>
        <CompareData />
      </Suspense>
    </div>
  );
}