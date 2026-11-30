import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// ⚠️ Doit rester identique à COUT_OA_EST_TOTAL dans 06_aggregate_scores.py
//    false : « Coût OA » est un prix unitaire (cas de vos données de démonstration et du dictionnaire de données)
//    true  : « Coût OA » est le total de la ligne -> prix unitaire = total / quantité
const COUT_OA_EST_TOTAL = false;

type ReceptionAgg = {
  supplierId: string;
  supplierName: string;
  lignes: number;
  qteCmd: number;
  qteRecue: number;
  coutUnitairePondere: number; // somme(coût x taux de change x quantité commandée), en TND
  coutTotal: number; // somme(coût x taux de change), en TND
  risqueIA: number | null;
  delaiMoyen: number | null;
};

type ReturnAgg = { supplierId: string; qteRetournee: number };

function parseDate(value: string | null, endOfDay = false): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

// GET /api/compare/article?code=ART123&from=2021-01-01&to=2021-03-31   (from et to facultatifs)
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const code = params.get("code")?.trim().toUpperCase();
  if (!code) return NextResponse.json({ error: "Paramètre code manquant" }, { status: 400 });

  const from = parseDate(params.get("from"));
  const to = parseDate(params.get("to"), true);

  const recFilter = Prisma.sql`${from ? Prisma.sql`AND r."dateCreation" >= ${from}` : Prisma.empty} ${
    to ? Prisma.sql`AND r."dateCreation" <= ${to}` : Prisma.empty
  }`;
  const retFilter = Prisma.sql`${from ? Prisma.sql`AND "dateRetour" >= ${from}` : Prisma.empty} ${
    to ? Prisma.sql`AND "dateRetour" <= ${to}` : Prisma.empty
  }`;

  const receptions = await prisma.$queryRaw<ReceptionAgg[]>`
    SELECT r."supplierId" AS "supplierId",
           s.name AS "supplierName",
           COUNT(*)::int AS "lignes",
           COALESCE(SUM(r."qteCommandee"), 0)::float AS "qteCmd",
           COALESCE(SUM(r."qteRecue"), 0)::float AS "qteRecue",
           COALESCE(SUM(r.cout * r."tauxChange" * r."qteCommandee"), 0)::float AS "coutUnitairePondere",
           COALESCE(SUM(r.cout * r."tauxChange"), 0)::float AS "coutTotal",
           AVG(r."riskIA")::float AS "risqueIA",
           AVG(EXTRACT(EPOCH FROM (r."dateReception" - r."dateCreation")) / 86400)::float AS "delaiMoyen"
    FROM "Reception" r
    JOIN "Supplier" s ON s.id = r."supplierId"
    WHERE r."codeArticle" = ${code} ${recFilter}
    GROUP BY r."supplierId", s.name`;

  const retours = await prisma.$queryRaw<ReturnAgg[]>`
    SELECT "supplierId" AS "supplierId", COALESCE(SUM("quantiteRetournee"), 0)::float AS "qteRetournee"
    FROM "Return"
    WHERE "codeArticle" = ${code} AND "supplierId" IS NOT NULL ${retFilter}
    GROUP BY "supplierId"`;

  const retourParFournisseur = new Map(retours.map((r) => [r.supplierId, r.qteRetournee]));

  const stats = receptions
    .map((r) => {
      const prix =
        r.qteCmd > 0 ? (COUT_OA_EST_TOTAL ? r.coutTotal / r.qteCmd : r.coutUnitairePondere / r.qteCmd) : null;
      const qteRetournee = retourParFournisseur.get(r.supplierId) ?? 0;

      return {
        supplierId: r.supplierId,
        supplierName: r.supplierName,
        lignes: r.lignes,
        prix,
        tauxReception: r.qteCmd > 0 ? (r.qteRecue / r.qteCmd) * 100 : null,
        qteManquante: Math.max(r.qteCmd - r.qteRecue, 0),
        delaiMoyen: r.delaiMoyen != null ? Math.max(r.delaiMoyen, 0) : null,
        tauxRetourQte: r.qteRecue > 0 ? (qteRetournee / r.qteRecue) * 100 : null,
        risqueIA: r.risqueIA,
      };
    })
    // le moins cher d'abord, les prix inconnus à la fin
    .sort((a, b) => (a.prix ?? Infinity) - (b.prix ?? Infinity));

  return NextResponse.json(stats);
}