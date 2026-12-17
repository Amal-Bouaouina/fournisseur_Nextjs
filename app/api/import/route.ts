import { NextResponse } from "next/server";

const ML_API_URL = process.env.ML_API_URL;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
    }

    if (!ML_API_URL) {
      console.error("❌ ML_API_URL n'est pas définie");
      return NextResponse.json(
        { error: "Configuration manquante : ML_API_URL" },
        { status: 500 }
      );
    }

    const pythonFormData = new FormData();
    pythonFormData.append("file", file);

    // ✅ Appel à FastAPI via l'URL de Render (ou localhost en dev)
    const pythonRes = await fetch(`${ML_API_URL}/api/ml/process-file`, {
      method: "POST",
      body: pythonFormData,
    });

    const data = await pythonRes.json();

    if (!pythonRes.ok) {
      return NextResponse.json(
        { error: data.detail || "Erreur Python" },
        { status: pythonRes.status }
      );
    }

    return NextResponse.json({ message: data.message });

  } catch (error: any) {
    console.error("❌ Erreur import:", error.message);
    return NextResponse.json(
      { error: "Erreur lors de la communication avec l'IA" },
      { status: 500 }
    );
  }
}