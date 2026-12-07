import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  renderDocx,
  buildGeneralReport,
  buildSupplierReport,
  buildArticleReport,
  type ReportContent,
} from "@/lib/reportDocx";

function safeFileName(title: string) {
  return (
    title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "Rapport_SmartSupplier"
  );
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "general";
    const supplierId = searchParams.get("id");
    const articleCode = searchParams.get("code");

    let content: ReportContent;

    // ==========================================
    // CAS 1 : RAPPORT GÉNÉRAL
    // ==========================================
    if (type === "general") {
      const [suppliers, receptionsAgg, totalReceptions, totalRetours] = await Promise.all([
        prisma.supplier.findMany({
          include: { alerts: true },
          orderBy: { scoreGlobal: { sort: "desc", nulls: "last" } },
        }),
        prisma.reception.aggregate({ _sum: { qteCommandee: true, qteRecue: true } }),
        prisma.reception.count(),
        prisma.return.count(),
      ]);

      content = await buildGeneralReport({
        suppliers,
        totalReceptions,
        qteCommandee: receptionsAgg._sum.qteCommandee || 0,
        qteRecue: receptionsAgg._sum.qteRecue || 0,
        totalRetours,
      });
    }
    // ==========================================
    // CAS 2 : RAPPORT FOURNISSEUR SPÉCIFIQUE
    // ==========================================
    else if (type === "supplier" && supplierId) {
      const s = await prisma.supplier.findUnique({
        where: { id: supplierId },
        include: {
          receptions: { orderBy: { dateCreation: "desc" } },
          returns: { orderBy: { dateRetour: "desc" } },
          alerts: true,
        },
      });

      if (!s) {
        return NextResponse.json({ error: "Fournisseur introuvable." }, { status: 404 });
      }

      // ✅ CORRECTION ICI : On nettoie TOUTES les données pour coller au type "SupplierData"
      const formattedSupplier = {
        name: s.name,
        type: s.type,
        scoreGlobal: s.scoreGlobal,
        iaTauxRetour: s.iaTauxRetour,
        iaTauxManquant: s.iaTauxManquant,
        iaDelaiMoyen: s.iaDelaiMoyen,
        receptions: s.receptions.map(r => ({
          dateCreation: r.dateCreation,
          receptionNum: r.receptionNum ?? null,
          codeArticle: r.codeArticle,
          qteCommandee: r.qteCommandee,
          qteRecue: r.qteRecue,
          cout: r.cout ?? 0,          // Remplace null par 0
          devise: r.devise ?? null,
          riskIA: r.riskIA ?? null,
        })),
        returns: s.returns.map(r => ({
          dateRetour: r.dateRetour,
          codeArticle: r.codeArticle,
          ordre: r.ordre ?? null,
          quantiteRetournee: r.quantiteRetournee,
          coutRevient: r.coutRevient ?? 0, // Remplace null par 0
        })),
        alerts: s.alerts.map(a => ({
          severity: a.severity,
          type: a.type,
          message: a.message,
          isRead: a.isRead,
          createdAt: a.createdAt,
        })),
      };

      content = await buildSupplierReport(formattedSupplier);
    }
    // ==========================================
    // CAS 3 : RAPPORT ARTICLE SPÉCIFIQUE
    // ==========================================
    else if (type === "article" && articleCode) {
      const rawReceptions = await prisma.reception.findMany({
        where: { codeArticle: articleCode },
        include: { supplier: true },
      });

      const formattedReceptions = rawReceptions.map((r) => ({
        qteCommandee: r.qteCommandee,
        qteRecue: r.qteRecue,
        cout: r.cout ?? 0,
        supplier: r.supplier
          ? {
              id: r.supplier.id,
              name: r.supplier.name,
              iaTauxRetour: r.supplier.iaTauxRetour,
            }
          : null,
      }));

      content = await buildArticleReport({ codeArticle: articleCode, receptions: formattedReceptions });
    } else {
      return NextResponse.json({ error: "Paramètres de rapport invalides." }, { status: 400 });
    }

    const buffer = await renderDocx(content);
    const fileName = `${safeFileName(content.title)}.docx`;

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (error: any) {
    console.error("ERREUR GENERATION RAPPORT:", error);
    return NextResponse.json(
      { error: "Impossible de générer le rapport.", details: error.message },
      { status: 500 }
    );
  }
}