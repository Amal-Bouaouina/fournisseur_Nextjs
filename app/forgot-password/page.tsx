"use client";
import { useState } from "react";
import Link from "next/link";
import { KeyRound, Mail, ArrowLeft } from "lucide-react";
import AuthShell, { AuthField, AuthAlert, AuthSubmit } from "@/components/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [messageOk, setMessageOk] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setMessage(data.message || "Erreur");
    setMessageOk(res.ok); // vert si la requête a réussi, rouge sinon
    setIsLoading(false);
  };

  return (
    <AuthShell
      icon={KeyRound}
      title="Mot de passe oublié"
      subtitle="Entrez votre adresse e-mail pour recevoir un lien de réinitialisation."
      footer={
        <Link href="/login" className="inline-flex items-center gap-1.5 font-bold text-blue-600 transition-colors hover:text-blue-800 hover:underline">
          <ArrowLeft size={15} /> Retour à la connexion
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {message && <AuthAlert type={messageOk ? "success" : "error"}>{message}</AuthAlert>}

        <AuthField
          id="email"
          label="Adresse e-mail"
          type="email"
          icon={Mail}
          placeholder="votre@email.com"
          autoComplete="email"
          value={email}
          onChange={setEmail}
        />

        <AuthSubmit loading={isLoading} loadingText="Envoi...">
          Envoyer le lien
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}