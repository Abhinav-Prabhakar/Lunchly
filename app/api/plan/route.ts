import { NextResponse } from "next/server";
import { AiError, aiModel, generateWeekPlan, isAiConfigured, type PlanScanContext } from "@/app/lib/gemini";
import { normalizePlan } from "@/app/lib/plan";
import { allowRequest, clientKey } from "@/app/lib/rate-limit";
import { normalizeProfile } from "@/app/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

function text(value: unknown, limit: number): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function cleanScans(value: unknown): PlanScanContext[] {
  if (!Array.isArray(value)) return [];

  return value
    .slice(0, 6)
    .map((item): PlanScanContext | null => {
      if (typeof item !== "object" || item === null) return null;
      const scan = item as Record<string, unknown>;
      const foods = Array.isArray(scan.foods)
        ? scan.foods
            .map((food) => text(food, 40))
            .filter(Boolean)
            .slice(0, 8)
        : [];
      const leftovers = Array.isArray(scan.leftovers)
        ? scan.leftovers
            .map((food) => text(food, 40))
            .filter(Boolean)
            .slice(0, 4)
        : [];
      const score =
        typeof scan.score === "number" && Number.isFinite(scan.score)
          ? Math.min(100, Math.max(0, Math.round(scan.score)))
          : 0;
      const cameHome = ["all", "most", "some", "none"].includes(
        String(scan.cameHome),
      )
        ? String(scan.cameHome)
        : null;

      if (foods.length === 0) return null;

      return {
        createdAt: text(scan.createdAt, 40),
        foods,
        leftovers,
        score,
        cameHome,
      };
    })
    .filter((scan): scan is PlanScanContext => scan !== null);
}

export async function POST(request: Request) {
  if (!allowRequest(clientKey(request, "plan"), 8, 15 * 60 * 1000)) {
    return NextResponse.json(
      {
        error: "That is a lot of planning. Try again in a few minutes.",
        code: "rate_limited",
      },
      { status: 429 },
    );
  }

  if (!isAiConfigured()) {
    return NextResponse.json(
      {
        error:
          "Live planning is not switched on for this deployment. Use the starter plan instead.",
        code: "not_configured",
      },
      { status: 503 },
    );
  }

  let body: { profile?: unknown; scans?: unknown };

  try {
    body = (await request.json()) as {
      profile?: unknown;
      scans?: unknown;
    };
  } catch {
    return NextResponse.json(
      { error: "The request was incomplete.", code: "bad_request" },
      { status: 400 },
    );
  }

  const profile = normalizeProfile(body.profile);
  const scans = cleanScans(body.scans);

  try {
    const raw = await generateWeekPlan({ profile, scans });
    const plan = normalizePlan(raw, profile);

    return NextResponse.json(
      { plan, meta: { source: "gemini", model: aiModel() } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof AiError) {
      const status = error.status === 429 ? 429 : 502;
      console.error("plan failed", error.status, error.message);

      return NextResponse.json(
        {
          error:
            status === 429
              ? "The kitchen is busy right now. Try again in a minute."
              : "Live planning did not answer. A starter week still works.",
          code: status === 429 ? "busy" : "plan_failed",
        },
        { status },
      );
    }

    console.error("plan failed", error);

    return NextResponse.json(
      {
        error: "The week could not be planned. A starter plan is ready instead.",
        code: "plan_failed",
      },
      { status: 502 },
    );
  }
}
