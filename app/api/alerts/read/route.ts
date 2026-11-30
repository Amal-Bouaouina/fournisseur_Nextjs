import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));

  if (body?.all === true) {
    await prisma.alert.updateMany({ where: { isRead: false }, data: { isRead: true } });
    return NextResponse.json({ ok: true });
  }

  if (typeof body?.id === "string") {
    await prisma.alert.update({ where: { id: body.id }, data: { isRead: true } });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Paramètre id ou all manquant" }, { status: 400 });
}