import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

function parseDate(dateStr: string) {
  const [day, month, year] = dateStr.split('/');
  return new Date(Number(year), Number(month) - 1, Number(day));
}

async function main() {
  console.log("🧹 Nettoyage...")
  await prisma.reception.deleteMany()
  await prisma.return.deleteMany()
  await prisma.supplier.deleteMany()

  console.log("🏭 Création des fournisseurs...")
  const supplierA = await prisma.supplier.create({ data: { name: "Fournisseur A", type: "LL" } })
  const supplierB = await prisma.supplier.create({ data: { name: "Fournisseur B", type: "LR" } })

  console.log("📥 Injection des réceptions utiles...")
  
  // @ts-ignore
  await prisma.reception.createMany({
    data: [
      { receptionNum: "AL248672", ordre: "OA192342", ligneOA: 1, dateCreation: parseDate("04/01/2021"), qteRecue: 5.0, qteCommandee: 5.0, codeArticle: "zz62420020", um: "un", cout: 200.00, tauxChange: 1.00, site: "Admin", supplierId: supplierA.id },
      { receptionNum: "AL248676", ordre: "OAG08752", ligneOA: 1, dateCreation: parseDate("04/01/2021"), qteRecue: 60.0, qteCommandee: 65.0, codeArticle: "COUR284", um: "UN", cout: 29.60, tauxChange: 1.00, site: "admin", supplierId: supplierB.id }, 
      { receptionNum: "AL248677", ordre: "OA192364", ligneOA: 1, dateCreation: parseDate("05/01/2021"), qteRecue: 1.0, qteCommandee: 1.0, codeArticle: "ZZ60611070", um: "UN", cout: 9913.921, tauxChange: 1.00, site: "admin", supplierId: supplierA.id },
    ]
  })

  console.log("📤 Injection des retours utiles...")
  await prisma.return.createMany({
    data: [
      { codeArticle: "COUR284", ordre: "OAG08752", site: "admin", quantiteRetournee: 5.0, coutRevient: 145.00, dateRetour: parseDate("08/10/2026"), supplierId: supplierB.id },
      { codeArticle: "ZZ60611070", ordre: "OA192364", site: "admin", quantiteRetournee: 1.0, coutRevient: 9913.921, dateRetour: parseDate("13/10/2026"), supplierId: supplierA.id },
    ]
  })

  console.log("✅ Données injectées avec succès !")
}

main().catch(console.error).finally(() => prisma.$disconnect())