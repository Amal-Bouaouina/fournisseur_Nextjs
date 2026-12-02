import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, HeadingLevel, AlignmentType, ImageRun } from "docx";

async function generateChartImage(config: any): Promise<Uint8Array | null> {
  try {
    const url = `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(config))}&w=600&h=300&bkg=white&format=png`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  } catch (error) {
    console.error("Erreur génération image QuickChart:", error);
    return null;
  }
}

// ✅ Petite fonction utilitaire pour créer une cellule d'en-tête
function createHeaderCell(text: string) {
  return new TableCell({
    children: [
      new Paragraph({
        children: [new TextRun({ text, bold: true })],
      }),
    ],
  });
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "general";
    const supplierId = searchParams.get("id");
    const articleCode = searchParams.get("code");

    let docTitle = "";
    let contentChildren: any[] = [];

    const createKpiTable = (kpis: { label: string; value: string }[]) => {
      return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: kpis.map(k => new TableCell({ 
              children: [
                new Paragraph({ 
                  children: [ new TextRun({ text: k.label, color: "666666", size: 20 }) ]
                })
              ] 
            }))
          }),
          new TableRow({
            children: kpis.map(k => new TableCell({ 
              children: [
                new Paragraph({ 
                  children: [ new TextRun({ text: k.value, bold: true, size: 28 }) ]
                })
              ] 
            }))
          })
        ]
      });
    };

    // ==========================================
    // CAS 1 : RAPPORT GÉNÉRAL
    // ==========================================
    if (type === "general") {
      docTitle = "Rapport Global des Fournisseurs";
      const suppliers = await prisma.supplier.findMany({
        include: { alerts: true },
        orderBy: { scoreGlobal: "desc" },
      });

      contentChildren = [
        new Paragraph({ text: "Classement Général", heading: HeadingLevel.HEADING_2, spacing: { before: 400, after: 200 } }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ 
              children: ["Fournisseur", "Score", "Risque IA", "Alertes"].map(t => createHeaderCell(t)) 
            }),
            ...suppliers.map(s => new TableRow({
              children: [
                new TableCell({ children: [new Paragraph(s.name)] }),
                new TableCell({ children: [new Paragraph(s.scoreGlobal?.toFixed(1) || "N/A")] }),
                new TableCell({ 
                  children: [
                    new Paragraph({ 
                      children: [
                        new TextRun({ 
                          text: s.iaTauxRetour ? `${s.iaTauxRetour.toFixed(2)} %` : "-",
                          color: s.iaTauxRetour && s.iaTauxRetour >= 8 ? "ff0000" : "000000" // ✅ Couleur hexadécimale
                        })
                      ] 
                    })
                  ] 
                }),
                new TableCell({ children: [new Paragraph(s.alerts.length.toString())] }),
              ]
            }))
          ]
        })
      ];
    } 
    // ==========================================
    // CAS 2 : RAPPORT FOURNISSEUR SPÉCIFIQUE
    // ==========================================
    else if (type === "supplier" && supplierId) {
      const s = await prisma.supplier.findUnique({
        where: { id: supplierId },
        include: { receptions: { orderBy: { dateCreation: 'desc' }, take: 5 }, alerts: true }
      });
      
      if (s) {
        docTitle = `Rapport Fournisseur : ${s.name}`;
        
        const chartLabels = s.receptions.map(r => new Date(r.dateCreation).toLocaleDateString("fr-FR")).reverse();
        const chartCmd = s.receptions.map(r => r.qteCommandee).reverse();
        const chartRec = s.receptions.map(r => r.qteRecue).reverse();

        const chartConfig = {
          type: 'bar',
          data: {
            labels: chartLabels,
            datasets: [
              { label: 'Qté Commandée', data: chartCmd, backgroundColor: '#94a3b8' },
              { label: 'Qté Reçue', data: chartRec, backgroundColor: '#22c55e' }
            ]
          },
          options: { plugins: { title: { display: true, text: '5 dernières livraisons' } } }
        };

        const chartImage = await generateChartImage(chartConfig);

        contentChildren = [
          new Paragraph({ text: "Dashboard de Performance", heading: HeadingLevel.HEADING_2, spacing: { after: 200 } }),
          createKpiTable([
            { label: "Score de Confiance", value: `${s.scoreGlobal?.toFixed(1) || "N/A"} / 100` },
            { label: "Risque IA Prédit", value: s.iaTauxRetour ? `${s.iaTauxRetour.toFixed(2)} %` : "N/A" },
            { label: "Alertes Actives", value: s.alerts.length.toString() },
          ]),
          new Paragraph({ text: "Analyse des Livraisons", heading: HeadingLevel.HEADING_2, spacing: { before: 400, after: 200 } }),
          
          chartImage 
            ? new Paragraph({
                children: [ new ImageRun({ data: chartImage, transformation: { width: 500, height: 250 }, type: "png" }) ],
                alignment: AlignmentType.CENTER,
                spacing: { after: 200 }
              })
            : new Paragraph({ text: "Graphique indisponible pour le moment.", alignment: AlignmentType.CENTER }),

          new Paragraph({ text: "Détail des dernières réceptions", heading: HeadingLevel.HEADING_3, spacing: { before: 200, after: 200 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ 
                children: ["Date", "Article", "Qté Cmd", "Qté Reçue", "Coût"].map(t => createHeaderCell(t)) 
              }),
              ...s.receptions.map(r => new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph(new Date(r.dateCreation).toLocaleDateString("fr-FR"))] }),
                  new TableCell({ children: [new Paragraph(r.codeArticle)] }),
                  new TableCell({ children: [new Paragraph(r.qteCommandee.toString())] }),
                  new TableCell({ 
                    children: [
                      new Paragraph({ 
                        children: [ new TextRun({ text: r.qteRecue.toString(), color: "22c55e" }) ] // ✅ Vert
                      }) 
                    ] 
                  }),
                  new TableCell({ children: [new Paragraph(`${r.cout} TND`)] }),
                ]
              }))
            ]
          })
        ];
      }
    }
    // ==========================================
    // CAS 3 : RAPPORT ARTICLE SPÉCIFIQUE
    // ==========================================
    else if (type === "article" && articleCode) {
      docTitle = `Rapport Article : ${articleCode}`;
      
      const receptions = await prisma.reception.findMany({
        where: { codeArticle: articleCode },
        include: { supplier: true }
      });

      const statsMap = new Map();
      receptions.forEach(r => {
        if (!r.supplier) return;
        if (!statsMap.has(r.supplier.name)) {
          statsMap.set(r.supplier.name, { name: r.supplier.name, qteCmd: 0, qteRec: 0, cout: 0, count: 0, risque: r.supplier.iaTauxRetour });
        }
        const st = statsMap.get(r.supplier.name);
        st.qteCmd += r.qteCommandee;
        st.qteRec += r.qteRecue;
        st.cout += r.cout;
        st.count += 1;
      });

      const statsList = Array.from(statsMap.values()).sort((a: any, b: any) => (a.risque || 0) - (b.risque || 0));

      if (statsList.length > 0) {
        const chartLabels = statsList.map((s: any) => s.name);
        
        const chartPrices = statsList.map((s: any) => {
          const p = s.count > 0 ? s.cout / s.count : 0;
          return isNaN(p) || !isFinite(p) ? 0 : parseFloat(p.toFixed(2)); 
        });
        const chartRisks = statsList.map((s: any) => {
          const r = s.risque || 0;
          return isNaN(r) || !isFinite(r) ? 0 : parseFloat(r.toFixed(2));
        });

        const chartConfig = {
          type: 'bar',
          data: {
            labels: chartLabels,
            datasets: [
              { label: 'Prix Unitaire (TND)', data: chartPrices, backgroundColor: '#2563eb', yAxisID: 'y' },
              { label: 'Risque IA (%)', data: chartRisks, backgroundColor: '#ef4444', yAxisID: 'y1' }
            ]
          },
          options: {
            plugins: { title: { display: true, text: 'Comparaison Prix vs Risque' } },
            scales: {
              y: { type: 'linear', display: true, position: 'left' },
              y1: { type: 'linear', display: true, position: 'right', grid: { drawOnChartArea: false } }
            }
          }
        };

        const chartImage = await generateChartImage(chartConfig);

        contentChildren = [
          new Paragraph({ text: `Code Article : ${articleCode}`, heading: HeadingLevel.HEADING_2, spacing: { after: 200 } }),
          new Paragraph({ text: "Visualisation Prix vs Risque", heading: HeadingLevel.HEADING_3, spacing: { after: 200 } }),
          
          chartImage 
            ? new Paragraph({
                children: [ new ImageRun({ data: chartImage, transformation: { width: 500, height: 250 }, type: "png" }) ],
                alignment: AlignmentType.CENTER,
                spacing: { after: 300 }
              })
            : new Paragraph({ text: "Graphique indisponible pour le moment.", alignment: AlignmentType.CENTER }),

          new Paragraph({ text: "Détail des fournisseurs liés", heading: HeadingLevel.HEADING_3, spacing: { after: 200 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ 
                children: ["Fournisseur", "Prix Moyen", "Taux Réception", "Risque IA"].map(t => createHeaderCell(t)) 
              }),
              ...statsList.map((s: any) => {
                const txRecep = s.qteCmd > 0 ? (s.qteRec / s.qteCmd) * 100 : 0;
                const prixMoyen = s.count > 0 ? s.cout / s.count : 0;
                return new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph(s.name)] }),
                    new TableCell({ children: [new Paragraph(`${prixMoyen.toFixed(2)} TND`)] }),
                    new TableCell({ children: [new Paragraph(`${txRecep.toFixed(2)} %`)] }),
                    new TableCell({ 
                      children: [
                        new Paragraph({ 
                          children: [
                            new TextRun({ 
                              text: s.risque ? `${s.risque.toFixed(2)} %` : "N/A", 
                              color: s.risque >= 5 ? "ff0000" : "22c55e" // ✅ Rouge ou Vert
                            })
                          ] 
                        })
                      ] 
                    }),
                  ]
                });
              })
            ]
          })
        ];
      } else {
        contentChildren = [
          new Paragraph({ text: `Aucune donnée de réception trouvée pour l'article ${articleCode}.` })
        ];
      }
    }

    // Génération du document Word
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({
            text: docTitle || "Rapport SmartSupplier",
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
          }),
          new Paragraph({
            children: [new TextRun({ text: `Généré le : ${new Date().toLocaleDateString("fr-FR")}`, italics: true })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          }),
          ...contentChildren
        ],
      }],
    });

    const buffer = await Packer.toBuffer(doc);
    const uint8Array = new Uint8Array(buffer);

    return new NextResponse(uint8Array, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${docTitle.replace(/ /g, "_")}.docx"`,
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