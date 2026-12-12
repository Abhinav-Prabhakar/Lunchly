import type { Profile, Scan } from "./types";
import { allergyWarningsFor } from "./analysis";
import { buildStarterPlan } from "./plan";

export const DEMO_IMAGE = "/sample-lunch.jpg";

export function createDemoProfile(): Profile {
  const now = new Date().toISOString();
  return {
    id: "default",
    name: "Leo",
    age: 8,
    grade: "3",
    allergies: ["peanut", "sesame"],
    diet: "everything",
    avoids: ["mushrooms"],
    nutFreeSchool: true,
    noReheat: false,
    createdAt: now,
    updatedAt: now,
    demo: true,
  };
}

export const DEMO_PROFILE: Profile = createDemoProfile();

export function createDemoScan(): Scan {
  const profile = DEMO_PROFILE;
  const foods = [
    {
      name: "Salmon",
      category: "protein" as const,
      calories: 180,
      portion: "medium" as const,
      kidScore: 68,
      color: "#e8836b",
      position: { x: 48, y: 62 },
      allergens: ["fish"],
    },
    {
      name: "Sesame rice",
      category: "carb" as const,
      calories: 210,
      portion: "large" as const,
      kidScore: 88,
      color: "#e0b84c",
      position: { x: 25, y: 55 },
      allergens: ["sesame"],
    },
    {
      name: "Cherry tomatoes",
      category: "vegetable" as const,
      calories: 18,
      portion: "small" as const,
      kidScore: 62,
      color: "#c93b32",
      position: { x: 72, y: 48 },
      allergens: [],
    },
    {
      name: "Broccoli",
      category: "vegetable" as const,
      calories: 15,
      portion: "small" as const,
      kidScore: 41,
      color: "#4f7d43",
      position: { x: 64, y: 70 },
      allergens: [],
    },
    {
      name: "Blackberries",
      category: "fruit" as const,
      calories: 20,
      portion: "small" as const,
      kidScore: 70,
      color: "#3a2b4a",
      position: { x: 45, y: 35 },
      allergens: [],
    },
  ];

  return {
    id: `demo-${Date.now()}`,
    createdAt: new Date().toISOString(),
    image: DEMO_IMAGE,
    foods,
    score: {
      overall: 82,
      protein: 86,
      fiber: 74,
      lowSugar: 78,
      variety: 88,
      balance: 80,
    },
    verdict: "Strong",
    tip: "Swap the sesame rice for plain rice and pack a yogurt dip for the broccoli.",
    summary:
      "A balanced box with a clear protein anchor and good colour. The rice is the only allergy risk and the broccoli is the likely leftover.",
    leftovers: [
      {
        item: "Broccoli",
        likelihood: "high",
        reason:
          "Plain steamed broccoli is the most likely thing to come home untouched.",
        fix: "Roast it with olive oil and a little salt, or pack a yogurt dip.",
      },
      {
        item: "Blackberries",
        likelihood: "medium",
        reason: "Loose berries roll around and get squashed.",
        fix: "Pack them in a small lidded cup with a few grapes.",
      },
    ],
    allergyWarnings: allergyWarningsFor(foods, profile),
    cameHome: null,
    demo: true,
  };
}

export function createDemoPlan() {
  return buildStarterPlan(createDemoProfile(), true);
}

function scoreFrom(overall: number): Scan["score"] {
  return {
    overall,
    protein: Math.min(100, overall + 6),
    fiber: Math.max(40, overall - 6),
    lowSugar: Math.min(100, overall + 2),
    variety: Math.max(45, overall + 1),
    balance: Math.max(45, overall - 3),
  };
}

/**
 * A small, clearly-labelled history for the demo. The newest entry is the
 * full sample scan; the older ones give the trend and the "came home" loop
 * something to show.
 */
export function createDemoHistory(): Scan[] {
  const base = createDemoScan();
  const day = 24 * 60 * 60 * 1000;

  // Lunch photos, not midnight uploads: anchor the demo at 12:30 and walk
  // backwards, using the most recent past lunch as "today".
  const anchor = new Date();
  anchor.setHours(12, 30, 0, 0);
  if (anchor.getTime() > Date.now()) anchor.setDate(anchor.getDate() - 1);
  const anchorTime = anchor.getTime();

  const older: Array<{
    id: string;
    daysAgo: number;
    overall: number;
    foods: Scan["foods"];
    cameHome: Scan["cameHome"];
    summary: string;
    tip: string;
    leftovers: Scan["leftovers"];
  }> = [
    {
      id: "sample-4",
      daysAgo: 2,
      overall: 74,
      cameHome: "some",
      foods: [
        { name: "Turkey pinwheel", category: "protein", calories: 210, portion: "medium", kidScore: 80, color: "#c9745f", position: { x: 38, y: 52 }, allergens: [] },
        { name: "Cucumber", category: "vegetable", calories: 12, portion: "small", kidScore: 45, color: "#5d8a4a", position: { x: 63, y: 44 }, allergens: [] },
        { name: "Grapes", category: "fruit", calories: 30, portion: "small", kidScore: 88, color: "#6b4a7a", position: { x: 62, y: 64 }, allergens: [] },
        { name: "Crackers", category: "carb", calories: 90, portion: "small", kidScore: 72, color: "#d8b36a", position: { x: 40, y: 68 }, allergens: ["gluten"] },
      ],
      summary: "A reliable box that lost points on the vegetable and came back half-eaten.",
      tip: "Pack the cucumber as spears with a dip instead of rounds.",
      leftovers: [
        { item: "Cucumber", likelihood: "high", reason: "Plain rounds are easy to skip when the pinwheel is the star.", fix: "Cut it into spears and add a small yogurt dip." },
      ],
    },
    {
      id: "sample-3",
      daysAgo: 4,
      overall: 68,
      cameHome: "none",
      foods: [
        { name: "Chickpea pasta", category: "protein", calories: 260, portion: "medium", kidScore: 52, color: "#c9a46a", position: { x: 44, y: 56 }, allergens: ["gluten"] },
        { name: "Spinach", category: "vegetable", calories: 10, portion: "small", kidScore: 28, color: "#3f6b37", position: { x: 66, y: 48 }, allergens: [] },
        { name: "Orange", category: "fruit", calories: 45, portion: "small", kidScore: 84, color: "#e08a3c", position: { x: 60, y: 68 }, allergens: [] },
      ],
      summary: "Balanced on paper, but the box came home almost full. Texture was the likely problem.",
      tip: "Chop the spinach into the pasta and add cheese the child already likes.",
      leftovers: [
        { item: "Chickpea pasta", likelihood: "high", reason: "The pasta went cold and clumped, which makes it hard to eat.", fix: "Toss it with a little olive oil and pack it warm in a insulated jar." },
        { item: "Spinach", likelihood: "high", reason: "Large leaves read as 'salad' at lunch.", fix: "Chop it fine and fold it through the pasta." },
      ],
    },
    {
      id: "sample-2",
      daysAgo: 6,
      overall: 79,
      cameHome: "most",
      foods: [
        { name: "Egg fried rice", category: "protein", calories: 280, portion: "large", kidScore: 86, color: "#d8b44a", position: { x: 46, y: 52 }, allergens: ["egg", "soy"] },
        { name: "Peas", category: "vegetable", calories: 25, portion: "small", kidScore: 48, color: "#5d8a4a", position: { x: 66, y: 46 }, allergens: [] },
        { name: "Apple", category: "fruit", calories: 50, portion: "small", kidScore: 78, color: "#b84a3c", position: { x: 62, y: 66 }, allergens: [] },
      ],
      summary: "A warm, filling lunch that mostly worked. The peas were the only thing left.",
      tip: "Fold the peas into the rice so they are not a separate decision.",
      leftovers: [
        { item: "Peas", likelihood: "medium", reason: "Loose peas are fiddly to chase around the box.", fix: "Mix them through the rice before packing." },
      ],
    },
    {
      id: "sample-1",
      daysAgo: 8,
      overall: 71,
      cameHome: "all",
      foods: [
        { name: "Lentil rice bowl", category: "protein", calories: 240, portion: "medium", kidScore: 70, color: "#b58a5e", position: { x: 42, y: 54 }, allergens: [] },
        { name: "Carrot sticks", category: "vegetable", calories: 20, portion: "small", kidScore: 60, color: "#d97a3a", position: { x: 64, y: 46 }, allergens: [] },
        { name: "Yogurt", category: "dairy", calories: 90, portion: "small", kidScore: 82, color: "#dfe6ea", position: { x: 62, y: 66 }, allergens: ["dairy"] },
      ],
      summary: "A quiet success: modest score, empty box. Familiar food beats a perfect spreadsheet.",
      tip: "Repeat this formula and change only the fruit.",
      leftovers: [],
    },
  ];

  return [
    {
      ...base,
      id: "sample-5",
      createdAt: new Date(anchorTime).toISOString(),
    },
    ...older.map((seed) => ({
      id: seed.id,
      createdAt: new Date(anchorTime - seed.daysAgo * day).toISOString(),
      image: DEMO_IMAGE,
      foods: seed.foods,
      score: scoreFrom(seed.overall),
      verdict: seed.overall >= 85 ? "Excellent" : seed.overall >= 70 ? "Strong" : "Okay",
      tip: seed.tip,
      summary: seed.summary,
      leftovers: seed.leftovers,
      allergyWarnings: allergyWarningsFor(seed.foods, DEMO_PROFILE),
      cameHome: seed.cameHome,
      demo: true,
    })),
  ];
}
