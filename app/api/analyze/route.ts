import { NextResponse } from "next/server";
import { normalizeAnalysis } from "@/app/lib/analysis";
import { AiError, aiModel, analyzeLunchbox, isAiConfigured } from "@/app/lib/gemini";
import { allowRequest, clientKey } from "@/app/lib/rate-limit";
import { normalizeProfile } from "@/app/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IMAGE_CHARS = 9_000_000;

type Body = {
  image?: unknown;
  profile?: unknown;
};

function parseImage(value: unknown): { data: string; mimeType: string } {
  if (typeof value !== "string" || value.length === 0) {
    throw new AiError("No photo was attached. Take or choose a photo first.", 400);
  }

  if (value.length > MAX_IMAGE_CHARS) {
    throw new AiError(
      "That photo is still too large. Try again — Lunchly shrinks it before sending.",
      413,
    );
  }

  const match = /^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=]+)$/i.exec(
    value,
  );

  if (!match) {
    throw new AiError("That photo was not readable. Try a JPEG or PNG.", 400);
  }

  const mimeType = match[1].toLowerCase();
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

  if (!allowed.includes(mimeType)) {
    throw new AiError(
      "That image format is not supported. A JPEG or PNG works best.",
      415,
    );
  }

  return { data: match[2], mimeType };
}

export async function POST(request: Request) {
  if (!allowRequest(clientKey(request, "analyze"), 12, 10 * 60 * 1000)) {
    return NextResponse.json(
      {
        error: "That is a lot of lunches. Take a breath and try again in a few minutes.",
        code: "rate_limited",
      },
      { status: 429 },
    );
  }

  if (!isAiConfigured()) {
    return NextResponse.json(
      {
        error:
          "Live scanning is not switched on for this deployment. Try the sample lunch instead.",
        code: "not_configured",
      },
      { status: 503 },
    );
  }

  let body: Body;

  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json(
      { error: "The request was incomplete.", code: "bad_request" },
      { status: 400 },
    );
  }

  const profile = normalizeProfile(body.profile);

  let image: { data: string; mimeType: string };
  try {
    image = parseImage(body.image);
  } catch (error) {
    const status = error instanceof AiError ? error.status : 400;
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "That photo was not readable.",
        code: "bad_image",
      },
      { status },
    );
  }

  try {
    const raw = await analyzeLunchbox({
      image: image.data,
      mimeType: image.mimeType,
      profile,
    });

    let result;
    try {
      result = normalizeAnalysis(raw, profile);
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "No food was visible in that photo.",
          code: "no_food",
        },
        { status: 422 },
      );
    }

    return NextResponse.json(
      { result, meta: { source: "gemini", model: aiModel() } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof AiError) {
      const status = error.status === 429 ? 429 : 502;
      console.error("analyze failed", error.status, error.message);

      return NextResponse.json(
        {
          error:
            status === 429
              ? "The kitchen is busy right now. Try again in a minute."
              : "The photo could not be read. Try again, or use the sample lunch.",
          code: status === 429 ? "busy" : "analysis_failed",
        },
        { status },
      );
    }

    console.error("analyze failed", error);

    return NextResponse.json(
      {
        error: "The photo could not be analyzed. Try again or use the sample lunch.",
        code: "analysis_failed",
      },
      { status: 502 },
    );
  }
}
