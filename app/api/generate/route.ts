import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST() {
  try {
    // 1. On efface les anciennes alertes non lues pour ne pas en avoir 1000
    await prisma.alert.deleteMany({ where: { isRead: false } });

    const suppliers = await prisma.supplier.findMany({
      include: { receptions: true, returns: true }
    });

    let alertsCreated = 0;

    for (const supplier of suppliers) {
      let totalCmd = 0;
      let totalRecue = 0;
      let totalRetours = 0;

      supplier.receptions.forEach(r => {
        totalCmd += r.qteCommandee;
        totalRecue += r.qteRecue;
      });
      supplier.returns.forEach(r => totalRetours += r.quantiteRetournee);

      const qteManquante = totalCmd - totalRecue;
      const tauxRetour = totalRecue > 0 ? (totalRetours / totalRecue) * 100 : 0;

      // 👇 DÉFINITION DES SEUILS D'ALERTE 👇
      // Si le fournisseur a plus de 100 unités manquantes
      if (qteManquante > 100) {
        await prisma.alert.create({
          data: {
            type: "QUANTITE",
            message: `Quantité manquante anormale détectée : ${qteManquante} unités manquantes.`,
            supplierId: supplier.id
          }
        });
        alertsCreated++;
      }

      // Si le taux de retour est supérieur à 5%
      if (tauxRetour > 5) {
        await prisma.alert.create({
          data: {
            type: "RISQUE",
            message: `Risque de retour élevé : Taux de retour de ${tauxRetour.toFixed(2)}%.`,
            supplierId: supplier.id
          }
        });
        alertsCreated++;
      }
    }

    return NextResponse.json({ message: `${alertsCreated} alertes générées !` });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur lors de la génération" }, { status: 500 });
  }
}