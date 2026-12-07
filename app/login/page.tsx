"use client"; // <-- Indispensable pour que le bouton puisse réagir

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogIn, Mail, Lock } from "lucide-react";
import AuthShell, { AuthField, AuthAlert, AuthSubmit } from "@/components/AuthShell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Email ou mot de passe incorrect.");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError("Une erreur est survenue lors de la connexion.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      icon={LogIn}
      title="Connexion"
      subtitle="Connectez-vous à votre espace de travail."
      footer="Accès sur invitation : contactez un administrateur pour obtenir un compte."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Affichage des erreurs */}
        {error && <AuthAlert type="error">{error}</AuthAlert>}

        <AuthField
          id="email"
          label="Adresse e-mail"
          type="email"
          icon={Mail}
          placeholder="admin@smartsupplier.com"
          autoComplete="email"
          value={email}
          onChange={setEmail}
        />

        <AuthField
          id="password"
          label="Mot de passe"
          type="password"
          icon={Lock}
          placeholder="••••••••"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          labelRight={
            <Link href="/forgot-password" className="text-xs font-bold text-blue-600 transition-colors hover:text-blue-800 hover:underline">
              Mot de passe oublié ?
            </Link>
          }
        />

        <AuthSubmit loading={isLoading} loadingText="Connexion en cours...">
          Se connecter
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}