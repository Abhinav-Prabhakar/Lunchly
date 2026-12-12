import {
  ALLERGEN_LABELS,
  WEEKDAYS,
  type Allergen,
  type PlanDay,
  type Profile,
  type ShoppingItem,
  type ShoppingSection,
  type WeekPlan,
  type Weekday,
} from "./types";
import { matchesAllergy } from "./analysis";

type MealSeed = {
  lunch: string;
  components: string[];
  note: string;
  minimumDiet: "vegan" | "vegetarian" | "everything";
  allergens: Allergen[];
  coldFriendly: boolean;
};

const SEEDS: MealSeed[] = [
  {
    lunch: "Salmon rice bowl",
    components: ["Salmon", "Rice", "Cucumber", "Edamame"],
    note: "Pack the cucumber and edamame separately so the rice stays fluffy.",
    minimumDiet: "everything",
    allergens: ["fish", "soy"],
    coldFriendly: true,
  },
  {
    lunch: "Paneer tikka wrap",
    components: ["Paneer", "Roti", "Cucumber", "Mint yogurt"],
    note: "A five-minute assembly lunch; the yogurt doubles as a dip.",
    minimumDiet: "vegetarian",
    allergens: ["dairy", "gluten"],
    coldFriendly: true,
  },
  {
    lunch: "Roast chicken and rice",
    components: ["Chicken", "Rice", "Carrot", "Peas"],
    note: "Roast once on Sunday and portion the chicken for two days.",
    minimumDiet: "everything",
    allergens: [],
    coldFriendly: true,
  },
  {
    lunch: "Hummus veggie pita",
    components: ["Hummus", "Pita", "Cucumber", "Carrot"],
    note: "Keep the hummus in a small lidded pot so the pita stays crisp.",
    minimumDiet: "vegan",
    allergens: ["gluten", "sesame"],
    coldFriendly: true,
  },
  {
    lunch: "Egg fried rice",
    components: ["Egg", "Rice", "Peas", "Corn"],
    note: "A great leftover-rice lunch. Cool it completely before packing.",
    minimumDiet: "vegetarian",
    allergens: ["egg", "soy"],
    coldFriendly: true,
  },
  {
    lunch: "Chickpea pasta salad",
    components: ["Chickpeas", "Pasta", "Tomato", "Spinach"],
    note: "Dress it lightly; pasta salad is forgiving at room temperature.",
    minimumDiet: "vegan",
    allergens: ["gluten"],
    coldFriendly: true,
  },
  {
    lunch: "Tofu veggie rice",
    components: ["Tofu", "Rice", "Broccoli", "Carrot"],
    note: "Pan-fry the tofu with a little oil and salt so it holds its shape.",
    minimumDiet: "vegan",
    allergens: ["soy"],
    coldFriendly: true,
  },
  {
    lunch: "Black bean quesadilla",
    components: ["Black beans", "Tortilla", "Cheese", "Corn"],
    note: "Cut into wedges; it is just as good cold as warm.",
    minimumDiet: "vegetarian",
    allergens: ["dairy", "gluten"],
    coldFriendly: true,
  },
  {
    lunch: "Sunbutter banana roll",
    components: ["Sunbutter", "Banana", "Tortilla", "Berries"],
    note: "A nut-free sweet lunch; roll it tightly and cut on the diagonal.",
    minimumDiet: "vegan",
    allergens: ["gluten"],
    coldFriendly: true,
  },
  {
    lunch: "Turkey and cheese pinwheel",
    components: ["Turkey", "Cheese", "Tortilla", "Cucumber"],
    note: "Roll, chill for ten minutes, then slice into coins.",
    minimumDiet: "everything",
    allergens: ["dairy", "gluten"],
    coldFriendly: true,
  },
  {
    lunch: "Lentil rice bowl",
    components: ["Lentils", "Rice", "Spinach", "Tomato"],
    note: "A sturdy bowl that travels well and keeps its texture.",
    minimumDiet: "vegan",
    allergens: [],
    coldFriendly: true,
  },
  {
    lunch: "Yogurt berry oats",
    components: ["Yogurt", "Oats", "Berries", "Honey"],
    note: "Layer in a jar the night before; the oats soften by lunch.",
    minimumDiet: "vegetarian",
    allergens: ["dairy", "gluten"],
    coldFriendly: true,
  },
  {
    lunch: "Rice and roasted vegetables",
    components: ["Rice", "Zucchini", "Carrot", "Chickpeas"],
    note: "The safe choice when the fridge is nearly empty.",
    minimumDiet: "vegan",
    allergens: [],
    coldFriendly: true,
  },
  {
    lunch: "Tuna pasta",
    components: ["Tuna", "Pasta", "Peas", "Tomato"],
    note: "Mix the tuna through just before packing so it stays tender.",
    minimumDiet: "everything",
    allergens: ["fish", "gluten"],
    coldFriendly: true,
  },
];

const FALLBACK_SEED: MealSeed = {
  lunch: "Rice and roasted vegetables",
  components: ["Rice", "Zucchini", "Carrot", "Chickpeas"],
  note: "A safe, flexible bowl that works with almost any allergy list.",
  minimumDiet: "vegan",
  allergens: [],
  coldFriendly: true,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function newPlanId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `plan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function dietAllows(
  diet: Profile["diet"],
  minimumDiet: MealSeed["minimumDiet"],
): boolean {
  if (diet === "everything") return true;
  if (diet === "vegetarian") return minimumDiet !== "everything";
  return minimumDiet === "vegan";
}

function isSafeSeed(seed: MealSeed, profile: Profile): boolean {
  if (!dietAllows(profile.diet, seed.minimumDiet)) return false;
  if (seed.allergens.some((allergen) => profile.allergies.includes(allergen))) {
    return false;
  }
  if (profile.noReheat && !seed.coldFriendly) return false;
  const haystack = `${seed.lunch} ${seed.components.join(" ")}`.toLowerCase();
  return profile.avoids.every((avoid) => !haystack.includes(avoid));
}

export function shoppingSection(name: string): ShoppingSection {
  const value = name.toLowerCase();
  const dairy = ["cheese", "yogurt", "paneer", "milk", "butter", "cream"];
  const protein = [
    "salmon",
    "chicken",
    "turkey",
    "tofu",
    "egg",
    "chickpea",
    "lentil",
    "bean",
    "tuna",
    "edamame",
    "paneer",
  ];
  const produce = [
    "cucumber",
    "tomato",
    "carrot",
    "broccoli",
    "spinach",
    "berry",
    "berries",
    "banana",
    "apple",
    "peas",
    "corn",
    "zucchini",
    "avocado",
    "mint",
  ];
  const pantry = [
    "rice",
    "pasta",
    "tortilla",
    "pita",
    "roti",
    "naan",
    "bread",
    "cracker",
    "oats",
    "hummus",
    "sunbutter",
    "honey",
    "sauce",
  ];

  if (dairy.some((term) => value.includes(term))) return "dairy";
  if (protein.some((term) => value.includes(term))) return "protein";
  if (produce.some((term) => value.includes(term))) return "produce";
  if (pantry.some((term) => value.includes(term))) return "pantry";
  return "other";
}

function deriveShopping(days: PlanDay[]): ShoppingItem[] {
  const unique = new Map<string, ShoppingItem>();
  for (const day of days) {
    for (const component of day.components) {
      const key = component.trim().toLowerCase();
      if (!key || unique.has(key)) continue;
      unique.set(key, {
        name: component.trim(),
        section: shoppingSection(component),
      });
    }
  }
  return Array.from(unique.values()).sort((a, b) => {
    const order: ShoppingSection[] = [
      "produce",
      "protein",
      "dairy",
      "pantry",
      "other",
    ];
    return order.indexOf(a.section) - order.indexOf(b.section);
  });
}

function planWarningsForDays(days: PlanDay[], profile: Profile): string[] {
  const warnings = new Set<string>();

  for (const day of days) {
    const haystack = `${day.lunch} ${day.components.join(" ")}`;
    for (const allergy of profile.allergies) {
      if (matchesAllergy(haystack, allergy)) {
        warnings.add(
          `${day.day} may contain ${ALLERGEN_LABELS[allergy].toLowerCase()} — check or swap that meal.`,
        );
      }
    }
    if (profile.nutFreeSchool) {
      if (
        matchesAllergy(haystack, "peanut") ||
        matchesAllergy(haystack, "tree-nut")
      ) {
        warnings.add(
          `${day.day} may contain nuts — choose a nut-free swap for school.`,
        );
      }
    }
  }

  return Array.from(warnings).slice(0, 6);
}

export function buildStarterPlan(profile: Profile, demo = false): WeekPlan {
  const safe = SEEDS.filter((seed) => isSafeSeed(seed, profile));
  const picks = safe.length > 0 ? safe : [FALLBACK_SEED];
  const days: PlanDay[] = WEEKDAYS.map((day, index) => {
    const seed = picks[index % picks.length];
    return {
      day,
      lunch: seed.lunch,
      components: [...seed.components],
      note: seed.note,
    };
  });

  return {
    id: newPlanId(),
    createdAt: new Date().toISOString(),
    days,
    shopping: deriveShopping(days),
    prepNote:
      "Cook one grain and one protein on Sunday. Chop the vegetables once, keep wet components separate, and assemble each box in about five minutes.",
    warnings: [],
    source: "starter",
    demo,
  };
}

function normalizeDay(value: unknown, index: number): PlanDay | null {
  if (!isRecord(value)) return null;
  const lunch = text(value.lunch).slice(0, 80);
  if (!lunch) return null;

  const rawComponents = Array.isArray(value.components)
    ? value.components
        .map((component) => text(component).slice(0, 40))
        .filter(Boolean)
    : [];

  return {
    day: WEEKDAYS.includes(text(value.day) as Weekday)
      ? (text(value.day) as Weekday)
      : WEEKDAYS[index] ?? "Monday",
    lunch,
    components: rawComponents.slice(0, 6),
    note: text(value.note).slice(0, 180),
  };
}

export function normalizePlan(raw: unknown, profile: Profile): WeekPlan {
  const root = isRecord(raw) ? raw : {};
  const parsedDays = Array.isArray(root.days)
    ? root.days
        .slice(0, 5)
        .map((day, index) => normalizeDay(day, index))
        .filter((day): day is PlanDay => day !== null)
    : [];

  const starter = buildStarterPlan(profile);

  // One card per weekday, in order. A model that repeats a day name (or skips
  // one) must never produce two Mondays or an empty slot.
  const byDay = new Map<Weekday, PlanDay>();
  for (const day of parsedDays) {
    if (!byDay.has(day.day)) byDay.set(day.day, day);
  }

  const days: PlanDay[] = WEEKDAYS.map((day, index) => ({
    ...(byDay.get(day) ?? starter.days[index]),
    day,
  }));

  const rawShopping = Array.isArray(root.shopping)
    ? root.shopping
        .map((item): ShoppingItem | null => {
          if (!isRecord(item)) return null;
          const name = text(item.name).slice(0, 48);
          if (!name) return null;
          const section = text(item.section);
          const allowed: ShoppingSection[] = [
            "produce",
            "protein",
            "pantry",
            "dairy",
            "other",
          ];
          return {
            name,
            section: allowed.includes(section as ShoppingSection)
              ? (section as ShoppingSection)
              : shoppingSection(name),
          };
        })
        .filter((item): item is ShoppingItem => item !== null)
    : [];

  const shopping =
    rawShopping.length > 0 ? rawShopping.slice(0, 24) : deriveShopping(days);

  return {
    id: newPlanId(),
    createdAt: new Date().toISOString(),
    days,
    shopping,
    prepNote:
      text(root.prepNote).slice(0, 400) ||
      "Cook one grain and one protein on Sunday, then assemble each box in about five minutes.",
    warnings: planWarningsForDays(days, profile),
    source: "ai",
  };
}

export const PLAN_SECTIONS: { id: ShoppingSection; label: string }[] = [
  { id: "produce", label: "Produce" },
  { id: "protein", label: "Protein" },
  { id: "dairy", label: "Dairy" },
  { id: "pantry", label: "Pantry" },
  { id: "other", label: "Other" },
];

export function warningsForPlan(
  plan: WeekPlan,
  profile: Profile,
): string[] {
  return planWarningsForDays(plan.days, profile);
}
