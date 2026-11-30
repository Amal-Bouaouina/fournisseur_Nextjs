import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import nodemailer from "nodemailer";
import crypto from "crypto";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const { name, email, role } = await req.json();

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: "Cet email est déjà utilisé." }, { status: 400 });
    }

    const activationToken = crypto.randomBytes(32).toString("hex");

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        role,
        activationToken,
        isVerified: false,
      },
    });

    // Configuration Gmail
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const activationLink = `http://localhost:3000/activate?token=${activationToken}`;

     const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 10px; overflow: hidden;">
        <!-- Header Bleu (comme l'app) -->
        <div style="background-color: #2563eb; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">SmartSupplier</h1>
        </div>
        
        <!-- Body -->
        <div style="padding: 30px; text-align: center; background-color: white;">
          <h2 style="color: #1e293b; margin-bottom: 20px;">Bienvenue sur SmartSupplier</h2>
          <p style="color: #64748b; font-size: 16px; margin-bottom: 30px;">
            Vous avez été invité à rejoindre l'espace de travail.<br>
            Veuillez cliquer sur le bouton ci-dessous pour définir votre mot de passe et activer votre compte.
          </p>
          
          <a href="${activationLink}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
            ACTIVER MON COMPTE
          </a>
        </div>
        
        <!-- Footer Bleu clair -->
        <div style="background-color: #eff6ff; padding: 20px; text-align: center; color: #1e3a8a; font-size: 12px;">
          <p style="margin: 0;">+216 XX XXX XXX</p>
          <p style="margin: 5px 0;">support@smartsupplier.com</p>
          <p style="margin: 10px 0 0 0;">© SmartSupplier 2024</p>
        </div>
      </div>
    `;
    // Ligne unique pour l'envoi (plus de doublon)
    await transporter.sendMail({
      from: `"SmartSupplier Admin" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Invitation : Activez votre compte SmartSupplier",
      html: htmlContent,
    });

    console.log("📬 Email envoyé avec succès à :", email);

    return NextResponse.json({ message: "Utilisateur créé et email envoyé !", user: newUser });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 });
  }
}