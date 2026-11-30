import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
    }

    const pythonFormData = new FormData();
    pythonFormData.append("file", file);

    // Appel à FastAPI
    const pythonRes = await fetch("http://127.0.0.1:8000/api/ml/process-file", {
      method: "POST",
      body: pythonFormData,
    });

    const data = await pythonRes.json();

    if (!pythonRes.ok) {
      return NextResponse.json({ error: data.detail || "Erreur Python" }, { status: pythonRes.status });
    }

    return NextResponse.json({ message: data.message });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur lors de la communication avec l'IA" }, { status: 500 });
  }
}