import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));

  if (body?.all === true) {
    await prisma.alert.updateMany({ where: { isRead: false }, data: { isRead: true } });
    return NextResponse.json({ ok: true });
  }

  if (typeof body?.id === "string" || typeof body?.id === "number") {
    try {
      const { count } = await prisma.alert.updateMany({
        where: { id: body.id }, // si Alert.id est un Int : { id: Number(body.id) }
        data: { isRead: true },
      });
      if (count === 0) {
        return NextResponse.json({ error: "Alerte introuvable" }, { status: 404 });
      }
      return NextResponse.json({ ok: true });
    } catch (e) {
      console.error("mark-read", e);
      return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "Paramètre id ou all manquant" }, { status: 400 });
}