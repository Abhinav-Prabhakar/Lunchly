import { NextResponse } from "next/server";
import { aiModel, isAiConfigured } from "@/app/lib/gemini";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      ai: isAiConfigured(),
      model: isAiConfigured() ? aiModel() : null,
      time: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
