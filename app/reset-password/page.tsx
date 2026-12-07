"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { KeyRound, Lock } from "lucide-react";
import AuthShell, { AuthField, AuthAlert, AuthSubmit, AuthResult, AuthLoading, PasswordStrength } from "@/components/AuthShell";

function ResetForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);

  // Après modification : redirection automatique vers la connexion
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => router.push("/login"), 3000);
    return () => clearTimeout(t);
  }, [done, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword: password }),
    });

    if (res.ok) {
      setDone(true);
    } else {
      const data = await res.json();
      setError(data.error || "Erreur lors de la réinitialisation.");
    }
    setIsLoading(false);
  };

  if (!token) {
    return (
      <AuthShell icon={KeyRound} title="Nouveau mot de passe">
        <AuthResult
          tone="error"
          title="Lien invalide ou manquant"
          text="Ce lien de réinitialisation est incomplet ou a expiré. Refaites une demande depuis la page « Mot de passe oublié »."
          href="/forgot-password"
          actionLabel="Refaire une demande"
        />
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell icon={KeyRound} title="Nouveau mot de passe">
        <AuthResult
          tone="success"
          title="Mot de passe modifié !"
          text="Vous pouvez maintenant vous connecter avec votre nouveau mot de passe. Redirection en cours..."
          href="/login"
          actionLabel="Se connecter"
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      icon={KeyRound}
      title="Nouveau mot de passe"
      subtitle="Choisissez un mot de passe d'au moins 6 caractères."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <AuthAlert type="error">{error}</AuthAlert>}

        <AuthField
          id="password"
          label="Nouveau mot de passe"
          type="password"
          icon={Lock}
          placeholder="Tapez votre nouveau mot de passe"
          autoComplete="new-password"
          minLength={6}
          value={password}
          onChange={setPassword}
          hint={<PasswordStrength value={password} />}
        />

        <AuthSubmit loading={isLoading} loadingText="Enregistrement...">
          Enregistrer le mot de passe
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}

// On utilise Suspense car useSearchParams en a besoin dans Next.js 15+
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <ResetForm />
    </Suspense>
  );
}