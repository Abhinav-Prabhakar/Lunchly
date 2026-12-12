
import type { Profile } from "./types";

export type PlanScanContext = {
  createdAt: string;
  foods: string[];
  score: number;
  cameHome: string | null;
  leftovers: string[];
};

const API_ROOT =
  "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-3.1-flash-lite";

export class AiError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "AiError";
    this.status = status;
  }
}

type GeminiPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
  error?: { message?: string };
};

export function isAiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function aiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

function parseJsonText(value: string): unknown {
  let text = value.trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) text = fenced[1].trim();

  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first >= 0 && last > first) text = text.slice(first, last + 1);

  try {
    return JSON.parse(text);
  } catch {
    throw new AiError("The model answered, but not with readable JSON.", 502);
  }
}

async function askJson(
  parts: GeminiPart[],
  maxOutputTokens: number,
): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new AiError(
      "AI is not configured on this deployment. Add GEMINI_API_KEY.",
      503,
    );
  }

  const model = aiModel();
  const response = await fetch(
    `${API_ROOT}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
          maxOutputTokens,
        },
      }),
      signal: AbortSignal.timeout(55_000),
    },
  );

  const rawText = await response.text();
  let payload: GeminiResponse;
  try {
    payload = JSON.parse(rawText) as GeminiResponse;
  } catch {
    throw new AiError(
      `The AI provider returned an unreadable response (${response.status}).`,
      502,
    );
  }

  if (!response.ok) {
    throw new AiError(
      payload.error?.message ?? `The AI provider returned ${response.status}.`,
      response.status === 429 ? 429 : 502,
    );
  }

  if (payload.promptFeedback?.blockReason) {
    throw new AiError(
      "The AI provider blocked this image. Try a different photo.",
      422,
    );
  }

  const answer = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!answer) {
    throw new AiError(
      "The AI returned no answer. Try a brighter, top-down photo.",
      502,
    );
  }

  return parseJsonText(answer);
}

function allergyLine(profile: Profile): string {
  if (profile.allergies.length === 0) return "No known food allergies.";
  return `Allergies: ${profile.allergies.join(", ")}.`;
}

function dietLine(profile: Profile): string {
  if (profile.diet === "vegan") return "Diet: vegan (no meat, fish, dairy or egg).";
  if (profile.diet === "vegetarian") {
    return "Diet: vegetarian (no meat or fish; dairy and egg are fine).";
  }
  return "Diet: no restriction.";
}

export async function analyzeLunchbox(input: {
  image: string;
  mimeType: string;
  profile: Profile;
}): Promise<unknown> {
  const { image, mimeType, profile } = input;

  const prompt = `You are Lunchly, a careful school-lunch analyst. Read the lunchbox photo and return a structured read for a parent.

Child: ${profile.name}, age ${profile.age}.
${allergyLine(profile)}
${dietLine(profile)}
Foods to avoid: ${profile.avoids.length ? profile.avoids.join(", ") : "none"}.
${profile.nutFreeSchool ? "This is a nut-free school." : ""}
${profile.noReheat ? "The lunch must be safe without reheating." : ""}

Rules:
- Identify only food you can clearly see. If a food is ambiguous, leave it out.
- Return 4 to 8 foods.
- position is the centre of that food in the photo, as a percentage from the left and top: x 0-100, y 0-100. Estimate each food separately; never reuse one point for different foods.
- colour is a hex colour that represents the food.
- kidFriendlyScore is your estimate of how likely a child is to eat it, 0-100.
- lowSugar is 100 when there is no added sugar and 0 when it is very sweet.
- allergyWarnings must flag a real risk when a detected food matches the child's allergy, and must be an empty array otherwise.
- One concrete tip for tomorrow. One short summary.
- No markdown. No commentary outside the JSON.

Return exactly this JSON shape:
{
  "foods": [
    {
      "name": "string",
      "category": "protein | carb | vegetable | fruit | dairy | snack | other",
      "calories": 0,
      "portion": "small | medium | large",
      "kidFriendlyScore": 0,
      "color": "#rrggbb",
      "position": { "x": 0, "y": 0 },
      "allergens": ["string"]
    }
  ],
  "nutritionScore": {
    "overall": 0,
    "protein": 0,
    "fiber": 0,
    "lowSugar": 0,
    "variety": 0,
    "balance": 0
  },
  "tip": "string",
  "summary": "string",
  "leftovers": [
    {
      "item": "string",
      "likelihood": "low | medium | high",
      "reason": "string",
      "fix": "string"
    }
  ],
  "allergyWarnings": ["string"]
}`;

  return askJson(
    [
      { text: prompt },
      { inline_data: { mime_type: mimeType, data: image } },
    ],
    2600,
  );
}

function scanContext(scans: PlanScanContext[]): string {
  if (scans.length === 0) return "No recent scans yet.";
  return scans
    .slice(0, 5)
    .map((scan) => {
      const foods = scan.foods.join(", ");
      const leftovers = scan.leftovers.join(", ") || "none";
      const cameHome =
        scan.cameHome === "all"
          ? "ate everything"
          : scan.cameHome === "most"
            ? "ate most"
            : scan.cameHome === "some"
              ? "ate a little"
              : scan.cameHome === "none"
                ? "came home full"
                : "not logged";
      return `- ${scan.score}/100; ${foods}; came home: ${cameHome}; likely leftovers: ${leftovers}.`;
    })
    .join("\n");
}

export async function generateWeekPlan(input: {
  profile: Profile;
  scans: PlanScanContext[];
}): Promise<unknown> {
  const { profile, scans } = input;

  const prompt = `You are Lunchly's week planner. Build five school lunches that a parent can actually pack.

Child: ${profile.name}, age ${profile.age}.
${allergyLine(profile)}
${dietLine(profile)}
Foods to avoid: ${profile.avoids.length ? profile.avoids.join(", ") : "none"}.
${profile.nutFreeSchool ? "This is a nut-free school." : ""}
${profile.noReheat ? "Everything must be safe without reheating." : ""}

Recent lunches:
${scanContext(scans)}

Rules:
- Monday through Friday only.
- Every lunch must fit the diet and avoid every allergy. Never include an allergen.
- Use familiar, lunchbox-friendly food. 3 to 5 components per day.
- Vary the main between fish, poultry, vegetarian and plant protein where the diet allows.
- A short note per day: prep or packing advice.
- A shopping list grouped by section: produce, protein, dairy, pantry, other.
- One prep note for the week.
- No markdown. No commentary outside the JSON.

Return exactly this JSON shape:
{
  "days": [
    {
      "day": "Monday",
      "lunch": "string",
      "components": ["string"],
      "note": "string"
    }
  ],
  "shopping": [
    { "name": "string", "section": "produce | protein | dairy | pantry | other" }
  ],
  "prepNote": "string"
}`;

  return askJson([{ text: prompt }], 4096);
}
