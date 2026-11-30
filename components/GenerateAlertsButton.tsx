"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

export default function GenerateAlertsButton() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleGenerate = async () => {
    setIsLoading(true);
    await fetch("/api/alerts/generate", { method: "POST" });
    router.refresh(); // Rafraîchit la page pour voir les nouvelles alertes
    setIsLoading(false);
  };

  return (
    <Button onClick={handleGenerate} disabled={isLoading} className="bg-blue-600 text-white">
      <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
      {isLoading ? "Analyse en cours..." : "Générer les alertes"}
    </Button>
  );
}