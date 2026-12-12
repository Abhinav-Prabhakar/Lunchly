export const ALLERGEN_OPTIONS = [
  { id: "peanut", label: "Peanut" },
  { id: "tree-nut", label: "Tree nut" },
  { id: "dairy", label: "Dairy" },
  { id: "egg", label: "Egg" },
  { id: "gluten", label: "Gluten" },
  { id: "soy", label: "Soy" },
  { id: "fish", label: "Fish" },
  { id: "shellfish", label: "Shellfish" },
  { id: "sesame", label: "Sesame" },
] as const;

export type Allergen = (typeof ALLERGEN_OPTIONS)[number]["id"];

export const DIET_OPTIONS = [
  { id: "everything", label: "Everything" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
] as const;

export type Diet = (typeof DIET_OPTIONS)[number]["id"];

export type Profile = {
  id: string;
  name: string;
  age: number;
  grade: string;
  allergies: Allergen[];
  diet: Diet;
  avoids: string[];
  nutFreeSchool: boolean;
  noReheat: boolean;
  createdAt: string;
  updatedAt: string;
  demo?: boolean;
};

export const FOOD_CATEGORIES = [
  "protein",
  "carb",
  "vegetable",
  "fruit",
  "dairy",
  "snack",
  "other",
] as const;

export type FoodCategory = (typeof FOOD_CATEGORIES)[number];
export type Portion = "small" | "medium" | "large";

export type Food = {
  name: string;
  category: FoodCategory;
  calories: number;
  portion: Portion;
  kidScore: number;
  color: string;
  position: { x: number; y: number };
  allergens: string[];
};

export type NutritionScore = {
  overall: number;
  protein: number;
  fiber: number;
  lowSugar: number;
  variety: number;
  balance: number;
};

export type LeftoverLikelihood = "low" | "medium" | "high";

export type Leftover = {
  item: string;
  likelihood: LeftoverLikelihood;
  reason: string;
  fix: string;
};

export type CameHome = "all" | "most" | "some" | "none";

export type Scan = {
  id: string;
  createdAt: string;
  image: string;
  foods: Food[];
  score: NutritionScore;
  verdict: string;
  tip: string;
  summary: string;
  leftovers: Leftover[];
  allergyWarnings: string[];
  cameHome: CameHome | null;
  demo?: boolean;
};

export type AnalysisResult = Omit<
  Scan,
  "id" | "createdAt" | "image" | "cameHome" | "demo"
>;

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

export type Weekday = (typeof WEEKDAYS)[number];

export type PlanDay = {
  day: Weekday;
  lunch: string;
  components: string[];
  note: string;
};

export type ShoppingSection = "produce" | "protein" | "pantry" | "dairy" | "other";

export type ShoppingItem = {
  name: string;
  section: ShoppingSection;
};

export type WeekPlan = {
  id: string;
  createdAt: string;
  days: PlanDay[];
  shopping: ShoppingItem[];
  prepNote: string;
  warnings: string[];
  source: "ai" | "starter";
  demo?: boolean;
};

/* ------------------------------------------------------------------ *
 *  Pure normalization. Safe to use on the server and in the client.
 * ------------------------------------------------------------------ */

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

export function isAllergen(value: unknown): value is Allergen {
  return (
    typeof value === "string" &&
    ALLERGEN_OPTIONS.some((option) => option.id === value)
  );
}

export function isDiet(value: unknown): value is Diet {
  return (
    typeof value === "string" &&
    DIET_OPTIONS.some((option) => option.id === value)
  );
}

export function normalizeProfile(input: unknown): Profile {
  const raw = isRecord(input) ? input : {};
  const now = new Date().toISOString();
  const name = text(raw.name).slice(0, 40) || "Friend";
  const age = clamp(Math.round(number(raw.age, 8)), 1, 18);
  const allergies = Array.isArray(raw.allergies)
    ? Array.from(
        new Set(raw.allergies.filter(isAllergen)),
      )
    : [];
  const avoids = Array.isArray(raw.avoids)
    ? Array.from(
        new Set(
          raw.avoids
            .map((item) => text(item).toLowerCase().slice(0, 24))
            .filter(Boolean),
        ),
      ).slice(0, 8)
    : [];

  return {
    id: text(raw.id) || "default",
    name,
    age,
    grade: text(raw.grade).slice(0, 20),
    allergies,
    diet: isDiet(raw.diet) ? raw.diet : "everything",
    avoids,
    nutFreeSchool: raw.nutFreeSchool === true,
    noReheat: raw.noReheat === true,
    createdAt: text(raw.createdAt) || now,
    updatedAt: text(raw.updatedAt) || now,
    demo: raw.demo === true,
  };
}

export function isProfileComplete(profile: Profile | null): profile is Profile {
  return Boolean(profile && profile.name.trim().length > 0 && profile.age > 0);
}

export const ALLERGEN_LABELS: Record<Allergen, string> = {
  peanut: "Peanut",
  "tree-nut": "Tree nut",
  dairy: "Dairy",
  egg: "Egg",
  gluten: "Gluten",
  soy: "Soy",
  fish: "Fish",
  shellfish: "Shellfish",
  sesame: "Sesame",
};
