"use client";
import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

function ActivateForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();
  
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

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
      alert("Compte activé avec succès ! Vous pouvez maintenant vous connecter.");
      router.push("/login");
    } else {
      const data = await res.json();
      setError(data.error || "Erreur d'activation");
    }
    setIsLoading(false);
  };

  if (!token) return <div className="p-8 text-center text-red-500">Lien d'activation invalide.</div>;

  return (
    <div className="flex h-screen items-center justify-center bg-slate-100">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center text-slate-800">Créez votre mot de passe</h2>
        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
        <input
          type="password"
          placeholder="Nouveau mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border p-2 rounded mb-4"
          required
          minLength={6}
        />
        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700">
          {isLoading ? "Activation..." : "Activer mon compte"}
        </button>
      </form>
    </div>
  );
}

export default function ActivatePage() {
  return (
    <Suspense fallback={<div>Chargement...</div>}>
      <ActivateForm />
    </Suspense>
  );
}