"use client";

import { useSyncExternalStore } from "react";
import {
  WEEKDAYS,
  type PlanDay,
  type ShoppingItem,
  type ShoppingSection,
  type WeekPlan,
} from "./types";

const PLAN_KEY = "lunchly.plan.v1";
const PLAN_EVENT = "lunchly-plan-change";

let cachedRaw: string | null | undefined;
let cachedPlan: WeekPlan | null = null;

function asPlanDay(value: unknown, index: number): PlanDay | null {
  if (typeof value !== "object" || value === null) return null;
  const day = value as Record<string, unknown>;
  const lunch = typeof day.lunch === "string" ? day.lunch.trim() : "";
  if (!lunch) return null;

  return {
    day: WEEKDAYS[index],
    lunch: lunch.slice(0, 80),
    components: Array.isArray(day.components)
      ? day.components
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 6)
      : [],
    note: typeof day.note === "string" ? day.note.trim().slice(0, 180) : "",
  };
}

/**
 * Reads are deliberately forgiving: a plan saved by an older build (or a model
 * that repeated a weekday) is relabelled Monday–Friday so React keys stay
 * unique and the week always has five slots.
 */
const SECTIONS: ShoppingSection[] = [
  "produce",
  "protein",
  "pantry",
  "dairy",
  "other",
];

function asSection(value: unknown): ShoppingSection {
  return SECTIONS.includes(value as ShoppingSection)
    ? (value as ShoppingSection)
    : "other";
}

function coercePlan(value: unknown): WeekPlan | null {
  if (typeof value !== "object" || value === null) return null;
  const plan = value as Record<string, unknown>;

  if (
    typeof plan.id !== "string" ||
    typeof plan.createdAt !== "string" ||
    !Array.isArray(plan.days) ||
    plan.days.length !== 5 ||
    !Array.isArray(plan.shopping) ||
    typeof plan.prepNote !== "string" ||
    (plan.source !== "ai" && plan.source !== "starter")
  ) {
    return null;
  }

  const days = plan.days
    .map((day, index) => asPlanDay(day, index))
    .filter((day): day is PlanDay => day !== null);

  if (days.length !== 5) return null;

  return {
    id: plan.id,
    createdAt: plan.createdAt,
    days,
    shopping: plan.shopping
      .filter((item): item is Record<string, unknown> => {
        return typeof item === "object" && item !== null;
      })
      .map((item): ShoppingItem => ({
        name: typeof item.name === "string" ? item.name : "",
        section: asSection(item.section),
      }))
      .filter((item) => item.name.length > 0)
      .slice(0, 24),
    prepNote: plan.prepNote.slice(0, 400),
    warnings: Array.isArray(plan.warnings)
      ? plan.warnings
          .filter((warning): warning is string => typeof warning === "string")
          .slice(0, 6)
      : [],
    source: plan.source,
    demo: plan.demo === true,
  };
}

export function getPlan(): WeekPlan | null {
  if (typeof window === "undefined") return null;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PLAN_KEY);
  } catch {
    return null;
  }

  if (raw === cachedRaw) return cachedPlan;
  cachedRaw = raw;

  if (!raw) {
    cachedPlan = null;
    return null;
  }

  try {
    cachedPlan = coercePlan(JSON.parse(raw));
  } catch {
    cachedPlan = null;
  }
  return cachedPlan;
}

export function savePlan(plan: WeekPlan): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
  cachedRaw = undefined;
  window.dispatchEvent(new Event(PLAN_EVENT));
}

export function clearPlan(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PLAN_KEY);
  cachedRaw = undefined;
  cachedPlan = null;
  window.dispatchEvent(new Event(PLAN_EVENT));
}

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PLAN_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PLAN_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function usePlan(): WeekPlan | null {
  return useSyncExternalStore(subscribe, getPlan, () => null);
}
