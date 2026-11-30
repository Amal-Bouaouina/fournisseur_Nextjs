import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();

    const user = await prisma.user.findUnique({ where: { activationToken: token } });
    if (!user) return NextResponse.json({ error: "Lien invalide ou expiré." }, { status: 400 });

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        isVerified: true,
        activationToken: null, // On supprime le token
      },
    });

    return NextResponse.json({ message: "Compte activé !" });
  } catch (error) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}