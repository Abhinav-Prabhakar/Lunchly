import {
  ALLERGEN_LABELS,
  FOOD_CATEGORIES,
  type Allergen,
  type AnalysisResult,
  type Food,
  type FoodCategory,
  type Leftover,
  type LeftoverLikelihood,
  type NutritionScore,
  type Portion,
  type Profile,
  type Scan,
} from "./types";

const CATEGORY_COLORS: Record<FoodCategory, string> = {
  protein: "#e8836b",
  carb: "#e0b84c",
  vegetable: "#4f7d43",
  fruit: "#c93b32",
  dairy: "#8fb8de",
  snack: "#d9a441",
  other: "#8a8a7f",
};

const CATEGORY_LABELS: Record<FoodCategory, string> = {
  protein: "Protein",
  carb: "Carb",
  vegetable: "Vegetable",
  fruit: "Fruit",
  dairy: "Dairy",
  snack: "Snack",
  other: "Other",
};

const FALLBACK_POSITIONS = [
  { x: 50, y: 50 },
  { x: 30, y: 38 },
  { x: 70, y: 44 },
  { x: 40, y: 70 },
  { x: 66, y: 70 },
  { x: 24, y: 60 },
  { x: 78, y: 62 },
  { x: 52, y: 26 },
];

const ALLERGEN_PATTERNS: Record<Allergen, string[]> = {
  peanut: ["peanut", "peanuts", "groundnut", "groundnuts", "arachis"],
  "tree-nut": [
    "almond",
    "almonds",
    "cashew",
    "cashews",
    "walnut",
    "walnuts",
    "pecan",
    "pecans",
    "pistachio",
    "pistachios",
    "hazelnut",
    "hazelnuts",
    "macadamia",
    "brazil nut",
    "pine nut",
    "nut",
    "nuts",
  ],
  dairy: [
    "milk",
    "cheese",
    "yogurt",
    "yoghurt",
    "butter",
    "cream",
    "paneer",
    "ghee",
    "dairy",
    "whey",
    "casein",
  ],
  egg: ["egg", "eggs", "mayonnaise", "mayo", "aioli"],
  gluten: [
    "wheat",
    "bread",
    "pasta",
    "noodle",
    "noodles",
    "cracker",
    "crackers",
    "flour",
    "barley",
    "rye",
    "couscous",
    "seitan",
    "gluten",
    "roti",
    "naan",
    "atta",
  ],
  soy: ["soy", "soya", "tofu", "edamame", "tempeh", "miso"],
  fish: [
    "fish",
    "salmon",
    "tuna",
    "cod",
    "tilapia",
    "anchovy",
    "anchovies",
    "sardine",
    "mackerel",
  ],
  shellfish: [
    "shrimp",
    "prawn",
    "prawns",
    "crab",
    "lobster",
    "shellfish",
    "clam",
    "mussel",
    "oyster",
    "scallop",
  ],
  sesame: ["sesame", "tahini", "hummus", "benne"],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function number(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number): number {
  return Math.round(clamp(value, 0, 100));
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function category(value: unknown): FoodCategory {
  const raw = text(value).toLowerCase();
  if (raw === "carbs") return "carb";
  if (raw === "veg" || raw === "veggie") return "vegetable";
  if (raw === "protein") return "protein";
  if (raw === "fruit") return "fruit";
  if (raw === "dairy") return "dairy";
  if (raw === "snack") return "snack";
  return FOOD_CATEGORIES.includes(raw as FoodCategory)
    ? (raw as FoodCategory)
    : "other";
}

function portion(value: unknown): Portion {
  const raw = text(value).toLowerCase();
  return raw === "small" || raw === "large" ? raw : "medium";
}

function likelihood(value: unknown): LeftoverLikelihood {
  const raw = text(value).toLowerCase();
  return raw === "high" || raw === "low" ? raw : "medium";
}

function hex(value: unknown, fallback: string): string {
  const raw = text(value);
  return /^#[0-9a-f]{6}$/i.test(raw) ? raw : fallback;
}

function readableColor(value: unknown, fallback: string): string {
  const color = hex(value, fallback);
  const red = parseInt(color.slice(1, 3), 16);
  const green = parseInt(color.slice(3, 5), 16);
  const blue = parseInt(color.slice(5, 7), 16);
  const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  return luminance > 0.82 ? fallback : color;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeFood(value: unknown, index: number): Food | null {
  if (!isRecord(value)) return null;
  const name = text(value.name).slice(0, 48);
  if (!name) return null;

  const foodCategory = category(value.category);
  const position = isRecord(value.position) ? value.position : {};
  const fallback = FALLBACK_POSITIONS[index % FALLBACK_POSITIONS.length];
  const rawX = number(position.x, fallback.x);
  const rawY = number(position.y, fallback.y);
  const fractional = rawX > 0 && rawX <= 1 && rawY > 0 && rawY <= 1;

  return {
    name,
    category: foodCategory,
    calories: Math.round(clamp(number(value.calories, 0), 0, 900)),
    portion: portion(value.portionSize ?? value.portion),
    kidScore: round(number(value.kidFriendlyScore ?? value.kidScore, 62)),
    color: readableColor(value.color, CATEGORY_COLORS[foodCategory]),
    position: {
      x: clamp(fractional ? rawX * 100 : rawX, 8, 92),
      y: clamp(fractional ? rawY * 100 : rawY, 8, 92),
    },
    allergens: Array.from(
      new Set(
        asArray(value.allergens)
          .map((item) => text(item).toLowerCase())
          .filter((item) => item && item !== "none" && item !== "no"),
      ),
    ).slice(0, 8),
  };
}

function normalizeScore(value: unknown, foods: Food[]): NutritionScore {
  const raw = isRecord(value) ? value : {};
  const estimatedProtein = foods.some((food) => food.category === "protein")
    ? 78
    : 52;
  const estimatedVariety = new Set(foods.map((food) => food.category)).size * 18;
  const estimated = Math.round(
    (estimatedProtein + estimatedVariety + 70 + 70 + 70) / 5,
  );

  const protein = round(number(raw.protein, estimatedProtein));
  const fiber = round(number(raw.fiber, 68));
  const lowSugar = round(
    number(raw.lowSugar, typeof raw.sugar === "number" ? 100 - raw.sugar : 72),
  );
  const variety = round(number(raw.variety, clamp(estimatedVariety, 0, 100)));
  const balance = round(number(raw.balance, 74));
  const overall = round(
    number(
      raw.overall,
      (protein + fiber + lowSugar + variety + balance) / 5,
    ),
  );

  return {
    overall: overall || estimated,
    protein,
    fiber,
    lowSugar,
    variety,
    balance,
  };
}

function fallbackLeftovers(foods: Food[]): Leftover[] {
  return [...foods]
    .sort((a, b) => a.kidScore - b.kidScore)
    .slice(0, 2)
    .map((food) => ({
      item: food.name,
      likelihood: food.kidScore < 50 ? "high" : "medium",
      reason:
        food.kidScore < 50
          ? "It scores low for kid appeal — texture or a strong flavour is the likely reason."
          : "It is the least familiar thing in the box, so it may come home.",
      fix:
        food.kidScore < 50
          ? "Serve it roasted or raw with a dip the child already likes."
          : "Pack a smaller portion next to a trusted side.",
    }));
}

function normalizeLeftovers(value: unknown, foods: Food[]): Leftover[] {
  const parsed = asArray(value)
    .map((item): Leftover | null => {
      if (!isRecord(item)) return null;
      const name = text(item.item).slice(0, 48);
      const reason = text(item.reason).slice(0, 180);
      const fix = text(item.fix ?? item.suggestion).slice(0, 180);
      if (!name) return null;
      return {
        item: name,
        likelihood: likelihood(item.likelihood),
        reason: reason || "This is the least certain part of the box.",
        fix: fix || "Pack a smaller portion with something familiar.",
      };
    })
    .filter((item): item is Leftover => item !== null)
    .slice(0, 3);

  return parsed.length ? parsed : fallbackLeftovers(foods);
}

export function allergyWarningsFor(foods: Food[], profile: Profile): string[] {
  const warnings = new Set<string>();

  const haystacks = foods.map((food) => ({
    food,
    hay: `${food.name} ${food.allergens.join(" ")}`.toLowerCase(),
  }));

  for (const allergy of profile.allergies) {
    const patterns = ALLERGEN_PATTERNS[allergy];
    for (const { food, hay } of haystacks) {
      const hit = patterns.find((term) =>
        new RegExp(`\\b${escapeRegExp(term)}\\b`, "i").test(hay),
      );
      if (hit) {
        warnings.add(
          `${ALLERGEN_LABELS[allergy]} risk in ${food.name} — swap it before packing.`,
        );
      }
    }
  }

  if (profile.nutFreeSchool) {
    const nutTerms = [
      ...ALLERGEN_PATTERNS.peanut,
      ...ALLERGEN_PATTERNS["tree-nut"],
    ];
    for (const { food, hay } of haystacks) {
      const hit = nutTerms.find((term) =>
        new RegExp(`\\b${escapeRegExp(term)}\\b`, "i").test(hay),
      );
      if (hit) {
        warnings.add(
          `Nut-free school: ${food.name} may contain nuts. Choose a nut-free swap.`,
        );
      }
    }
  }

  return Array.from(warnings).slice(0, 6);
}

export function matchesAllergy(value: string, allergy: Allergen): boolean {
  const hay = value.toLowerCase();
  return ALLERGEN_PATTERNS[allergy].some((term) =>
    new RegExp(`\\b${escapeRegExp(term)}\\b`, "i").test(hay),
  );
}

export function verdictFor(score: number): string {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Okay";
  return "Needs work";
}

export function scoreTone(score: number): "excellent" | "strong" | "okay" | "low" {
  if (score >= 85) return "excellent";
  if (score >= 70) return "strong";
  if (score >= 55) return "okay";
  return "low";
}

export function categoryLabel(value: FoodCategory): string {
  return CATEGORY_LABELS[value];
}

const SPREAD_POSITIONS = [
  { x: 30, y: 52 },
  { x: 55, y: 42 },
  { x: 71, y: 55 },
  { x: 59, y: 68 },
  { x: 41, y: 64 },
  { x: 36, y: 38 },
  { x: 74, y: 38 },
  { x: 50, y: 55 },
];

/**
 * Vision models occasionally return one coordinate for every food. A pin pile
 * is worse than an honest approximation, so spread obviously-identical points.
 */
function spreadPins(foods: Food[]): Food[] {
  if (foods.length < 2) return foods;

  const coarse = new Set(
    foods.map(
      (food) =>
        `${Math.round(food.position.x / 3)}:${Math.round(food.position.y / 3)}`,
    ),
  );

  if (coarse.size > 1) return foods;

  return foods.map((food, index) => ({
    ...food,
    position: SPREAD_POSITIONS[index % SPREAD_POSITIONS.length],
  }));
}

export function normalizeAnalysis(
  raw: unknown,
  profile: Profile,
): AnalysisResult {
  const root = isRecord(raw) ? raw : {};
  const foods = spreadPins(
    asArray(root.foods)
      .map((food, index) => normalizeFood(food, index))
      .filter((food): food is Food => food !== null)
      .slice(0, 8),
  );

  if (foods.length === 0) {
    throw new Error("No food was visible in that photo. Try a brighter, top-down shot.");
  }

  const score = normalizeScore(root.nutritionScore ?? root.score, foods);
  const leftovers = normalizeLeftovers(root.leftovers, foods);
  const tip =
    text(root.tip ?? root.improvementTip).slice(0, 180) ||
    `Try this with ${leftovers[0]?.item ?? "the least familiar food"}: ${leftovers[0]?.fix ?? "serve a smaller portion with a trusted side."}`;
  const summary =
    text(root.summary).slice(0, 260) ||
    `A ${verdictFor(score.overall).toLowerCase()} box with ${foods.length} foods and a clear next step.`;

  const modelWarnings = asArray(root.allergyWarnings)
    .map((warning) => text(warning).slice(0, 180))
    .filter(Boolean);
  const allergyWarnings = Array.from(
    new Set([...modelWarnings, ...allergyWarningsFor(foods, profile)]),
  ).slice(0, 6);

  return {
    foods,
    score,
    verdict: verdictFor(score.overall),
    tip,
    summary,
    leftovers,
    allergyWarnings,
  };
}

export function tomorrowFromScan(scan: Scan): { title: string; body: string } {
  const risk =
    scan.leftovers.find((leftover) => leftover.likelihood !== "low") ??
    scan.leftovers[0];

  if (risk) {
    return {
      title: `Pack ${risk.item} differently`,
      body: risk.fix,
    };
  }

  if (scan.score.overall >= 85) {
    return {
      title: "Repeat the formula",
      body: "Keep the same main and swap one fruit or vegetable for variety.",
    };
  }

  return {
    title: "Add one trusted side",
    body: "Pair the main with a fruit or yogurt your child already finishes.",
  };
}

export function averageScore(scans: Scan[]): number {
  if (scans.length === 0) return 0;
  return Math.round(
    scans.reduce((total, scan) => total + scan.score.overall, 0) / scans.length,
  );
}

export function finishedRate(scans: Scan[]): number {
  const logged = scans.filter((scan) => scan.cameHome !== null);
  if (logged.length === 0) return 0;
  const finished = logged.filter(
    (scan) => scan.cameHome === "all" || scan.cameHome === "most",
  ).length;
  return Math.round((finished / logged.length) * 100);
}
