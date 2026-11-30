import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, HeadingLevel, AlignmentType, WidthType } from "docx";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const suppliers = await prisma.supplier.findMany({
      include: { receptions: true, returns: true }
    });

    // 1. Préparer les données
    const tableRows = suppliers.map((s) => {
      let cmd = 0, recue = 0, retours = 0;
      s.receptions.forEach(r => { cmd += r.qteCommandee; recue += r.qteRecue; });
      s.returns.forEach(r => retours += r.quantiteRetournee);

      const manquante = cmd - recue;
      const tauxRetour = recue > 0 ? (retours / recue) * 100 : 0;

      // On met la quantité manquante en rouge si elle est > 0, sinon en vert
      const manquanteColor = manquante > 0 ? "EF4444" : "22C55E"; 

      return new TableRow({
        children: [
          new TableCell({ children: [new Paragraph({ text: s.name, style: "bold" })] }),
          new TableCell({ children: [new Paragraph({ text: s.type || "N/A" })] }),
          new TableCell({ children: [new Paragraph({ text: s.receptions.length.toString() })] }),
          new TableCell({ children: [new Paragraph({ text: cmd.toLocaleString('fr-FR') })] }),
          new TableCell({ children: [new Paragraph({ text: recue.toLocaleString('fr-FR') })] }),
          new TableCell({ 
            children: [new Paragraph({ 
              children: [new TextRun({ text: manquante.toLocaleString('fr-FR'), color: manquanteColor, bold: true })] 
            })] 
          }),
          new TableCell({ children: [new Paragraph({ text: `${tauxRetour.toFixed(2)} %` })] }),
        ],
      });
    });

    // 2. Créer le document Word
    const doc = new Document({
      styles: {
        paragraphStyles: [
          {
            id: "bold",
            name: "Bold",
            run: { bold: true },
          },
        ],
      },
      sections: [{
        properties: {},
        children: [
          // En-tête
          new Paragraph({
            text: "Rapport de Performance des Fournisseurs",
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
          }),
          new Paragraph({
            text: `Généré le : ${new Date().toLocaleDateString('fr-FR')}`,
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          }),

          // Tableau
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              // En-tête du tableau (Fond bleu, texte blanc)
              new TableRow({
                children: [
                  "Fournisseur", "Type", "Nb Réceptions", "Qté Cmd", "Qté Reçue", "Manquant", "Taux Retour"
                ].map(headerText => new TableCell({
                  shading: { fill: "2563EB" }, // Bleu
                  children: [new Paragraph({ 
                    children: [new TextRun({ text: headerText, color: "FFFFFF", bold: true })],
                    alignment: AlignmentType.CENTER
                  })],
                }))
              }),
              // Lignes de données
              ...tableRows
            ],
          }),
        ],
      }],
    });

    // 3. Convertir le document en fichier téléchargeable
    const buffer = await Packer.toBuffer(doc);

    // 👇 LA CORRECTION EST ICI : On convertit le Buffer en Uint8Array 👇
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": 'attachment; filename="Rapport_SmartSupplier.docx"',
      },
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur lors de la génération du rapport" }, { status: 500 });
  }
}