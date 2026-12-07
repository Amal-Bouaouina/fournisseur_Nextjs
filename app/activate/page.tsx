"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ShieldCheck, Lock } from "lucide-react";
import AuthShell, { AuthField, AuthAlert, AuthSubmit, AuthResult, AuthLoading, PasswordStrength } from "@/components/AuthShell";

function ActivateForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);

  // Après activation : redirection automatique vers la connexion
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => router.push("/login"), 3000);
    return () => clearTimeout(t);
  }, [done, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const res = await fetch("/api/auth/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });

    if (res.ok) {
      setDone(true);
    } else {
      const data = await res.json();
      setError(data.error || "Erreur d'activation");
    }
    setIsLoading(false);
  };

  if (!token) {
    return (
      <AuthShell icon={ShieldCheck} title="Activation du compte">
        <AuthResult
          tone="error"
          title="Lien d'activation invalide"
          text="Ce lien est incomplet ou a expiré. Demandez à un administrateur de vous renvoyer une invitation."
          href="/login"
          actionLabel="Aller à la connexion"
        />
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell icon={ShieldCheck} title="Activation du compte">
        <AuthResult
          tone="success"
          title="Compte activé avec succès !"
          text="Vous pouvez maintenant vous connecter. Redirection en cours..."
          href="/login"
          actionLabel="Se connecter"
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      icon={ShieldCheck}
      title="Créez votre mot de passe"
      subtitle="Dernière étape pour activer votre compte SmartSupplier."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <AuthAlert type="error">{error}</AuthAlert>}

        <AuthField
          id="password"
          label="Nouveau mot de passe"
          type="password"
          icon={Lock}
          placeholder="Min. 6 caractères"
          autoComplete="new-password"
          minLength={6}
          value={password}
          onChange={setPassword}
          hint={<PasswordStrength value={password} />}
        />

        <AuthSubmit loading={isLoading} loadingText="Activation...">
          Activer mon compte
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}

export default function ActivatePage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <ActivateForm />
    </Suspense>
  );
}