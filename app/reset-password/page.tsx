"use client";
import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

function ResetForm() {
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

    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword: password }),
    });

    if (res.ok) {
      alert("Mot de passe modifié avec succès ! Vous pouvez maintenant vous connecter.");
      router.push("/login");
    } else {
      const data = await res.json();
      setError(data.error || "Erreur lors de la réinitialisation.");
    }
    setIsLoading(false);
  };

  if (!token) return <div className="p-8 text-center text-red-500">Lien invalide ou manquant.</div>;

  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-100">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center text-blue-600">Nouveau mot de passe</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md text-center">{error}</div>}
            <Input 
              type="password" 
              placeholder="Tapez votre nouveau mot de passe" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              minLength={6} 
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Enregistrement..." : "Enregistrer le mot de passe"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

// On utilise Suspense car useSearchParams en a besoin dans Next.js 15+
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Chargement...</div>}>
      <ResetForm />
    </Suspense>
  );
}