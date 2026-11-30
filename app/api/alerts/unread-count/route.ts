import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/alerts/unread-count  ->  { unread: number, urgent: number }
export async function GET() {
  const [unread, urgent] = await Promise.all([
    prisma.alert.count({ where: { isRead: false } }),
    prisma.alert.count({ where: { isRead: false, severity: { in: ["CRITIQUE", "HAUTE"] } } }),
  ]);

  return NextResponse.json({ unread, urgent }, { headers: { "Cache-Control": "no-store" } });
}