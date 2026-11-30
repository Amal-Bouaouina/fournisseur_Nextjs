import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const alerts = await prisma.alert.findMany({
    take: 4, // Les 4 dernières
    orderBy: { createdAt: "desc" },
    include: { supplier: true }
  });
  return NextResponse.json(alerts);
}