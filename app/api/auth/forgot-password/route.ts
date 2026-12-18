import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import nodemailer from "nodemailer";
import crypto from "crypto";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    const user = await prisma.user.findUnique({ where: { email } });
    
    // Pour des raisons de sécurité, on renvoie toujours un succès même si l'email n'existe pas
    if (!user) {
      return NextResponse.json({ message: "Si cet email existe, un lien a été envoyé." });
    }

    // Générer un token valable 1 heure
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = new Date(Date.now() + 3600000); // +1 heure

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiry },
    });

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    // ✅ Utiliser NEXTAUTH_URL (défini dans .env et sur Vercel)
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const resetLink = `${baseUrl}/reset-password?token=${resetToken}`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 10px; overflow: hidden;">
        <div style="background-color: #2563eb; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">SmartSupplier</h1>
        </div>
        <div style="padding: 30px; text-align: center; background-color: white;">
          <h2 style="color: #1e293b; margin-bottom: 20px;">Réinitialisation de mot de passe</h2>
          <p style="color: #64748b; font-size: 16px; margin-bottom: 30px;">
            Vous avez demandé à réinitialiser votre mot de passe.<br>
            Cliquez sur le bouton ci-dessous (lien valable 1 heure).
          </p>
          <a href="${resetLink}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
            RÉINITIALISER MON MOT DE PASSE
          </a>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"SmartSupplier" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Réinitialisation de votre mot de passe",
      html: htmlContent,
    });

    return NextResponse.json({ message: "Si cet email existe, un lien a été envoyé." });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}