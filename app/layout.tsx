import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers"; // <-- AJOUTÉ ICI

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SmartSupplier", // <-- Modifié pour votre projet
  description: "Plateforme intelligente de gestion des fournisseurs", // <-- Modifié
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr" // <-- Modifié en français
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers> {/* <-- AJOUTÉ ICI */}
          {children}
        </Providers>
      </body>
    </html>
  );
}