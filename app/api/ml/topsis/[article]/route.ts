import { NextResponse } from "next/server";

// On récupère l'URL de Python depuis le fichier .env (ou on met une valeur par défaut)
const ML_API_URL = process.env.ML_API_URL || "http://127.0.0.1:8000";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ article: string }> }
) {
  try {
    const { article } = await params;

    // Next.js appelle Python en arrière-plan
    const res = await fetch(`${ML_API_URL}/api/ml/topsis/${article}`, {
      method: "GET",
      cache: "no-store", // On ne veut pas de cache pour avoir les données fraîches
    });

    if (!res.ok) {
      // Si Python renvoie une erreur (ex: article non trouvé)
      return NextResponse.json(
        { error: "Aucune recommandation TOPSIS trouvée pour cet article." },
        { status: res.status }
      );
    }

    const data = await res.json();
    
    // Next.js renvoie la réponse au navigateur
    return NextResponse.json(data);

  } catch (error) {
    console.error("Erreur de connexion à l'API Python:", error);
    return NextResponse.json(
      { error: "L'API d'Intelligence Artificielle (Python) est injoignable." },
      { status: 503 }
    );
  }
}