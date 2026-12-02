import { NextResponse } from "next/server";

const ML_API_URL = process.env.ML_API_URL || "http://127.0.0.1:8000";

export async function GET(req: Request, { params }: { params: Promise<{ article: string }> }) {
  try {
    const { article } = await params;
    const res = await fetch(`${ML_API_URL}/api/ml/pareto/${article}`, { cache: "no-store" });
    
    if (!res.ok) {
      return NextResponse.json({ error: "Aucun front de Pareto trouvé." }, { status: res.status });
    }
    
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "API ML injoignable." }, { status: 503 });
  }
}