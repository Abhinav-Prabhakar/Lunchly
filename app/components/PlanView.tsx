"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ApiError, requestPlan } from "../lib/api";
import { fullDate, weekdayIndex } from "../lib/format";
import { GUEST_PROFILE } from "../lib/guest";
import {
  buildStarterPlan,
  PLAN_SECTIONS,
  shoppingSection,
  warningsForPlan,
} from "../lib/plan";
import { clearPlan, savePlan, usePlan } from "../lib/planStore";
import { useProfile } from "../lib/profile";
import { createDemoPlan, DEMO_PROFILE } from "../lib/sample";
import { useScans } from "../lib/useScans";
import type { Profile, ShoppingSection } from "../lib/types";
import { Icon } from "./Icon";

const SECTION_DOT: Record<ShoppingSection, string> = {
  produce: "#4f7d43",
  protein: "#c96b52",
  dairy: "#7ba7cf",
  pantry: "#d9b400",
  other: "#8b8d80",
};

function DayCard({
  day,
  today,
}: {
  day: { day: string; lunch: string; components: string[]; note: string };
  today: boolean;
}) {
  return (
    <article
      className={`card-flat flex flex-col p-4 ${
        today ? "border-primary/40 bg-primary-container/15" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-on-surface-variant">
          {day.day}
        </p>
        {today && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-[0.55rem] font-bold uppercase tracking-[0.08em] text-on-primary">
            Today
          </span>
        )}
      </div>
      <h3 className="mt-2 font-display text-[1.12rem] leading-[1.15] tracking-[-0.02em]">
        {day.lunch}
      </h3>
      <ul className="mt-3 space-y-1.5">
        {day.components.map((component) => (
          <li
            key={component}
            className="flex items-start gap-2 text-[0.7rem] leading-snug text-on-surface-variant"
          >
            <span
              className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
              style={{
                backgroundColor: SECTION_DOT[shoppingSection(component)],
              }}
            />
            {component}
          </li>
        ))}
      </ul>
      <p className="mt-auto border-t border-line/70 pt-2.5 text-[0.66rem] leading-relaxed text-on-surface-variant">
        {day.note}
      </p>
    </article>
  );
}

export function PlanView() {
  const profile = useProfile();
  const plan = usePlan();
  const { scans } = useScans();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    tone: "ok" | "warn";
    text: string;
  } | null>(null);
  const [basket, setBasket] = useState<string[]>([]);

  const effective: Profile = profile ?? GUEST_PROFILE;
  const preview = useMemo(() => buildStarterPlan(effective), [effective]);
  const warningProfile = plan?.demo ? DEMO_PROFILE : effective;
  const warnings = plan ? warningsForPlan(plan, warningProfile) : [];
  const today = weekdayIndex();
  const basketKey = plan ? `lunchly.basket.${plan.id}` : null;

  useEffect(() => {
    if (!basketKey) {
      setBasket([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(basketKey);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      setBasket(
        Array.isArray(parsed)
          ? parsed.filter((item): item is string => typeof item === "string")
          : [],
      );
    } catch {
      setBasket([]);
    }
  }, [basketKey]);

  function toggleBasket(name: string) {
    setBasket((current) => {
      const next = current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name];
      if (basketKey) {
        try {
          window.localStorage.setItem(basketKey, JSON.stringify(next));
        } catch {
          // Basket ticks are a nicety; the plan still works without them.
        }
      }
      return next;
    });
  }

  async function generate() {
    if (busy) return;
    setBusy(true);
    setNotice(null);

    try {
      const next = await requestPlan(effective, scans ?? []);
      savePlan(next);
      setNotice({
        tone: "ok",
        text:
          next.warnings.length > 0
            ? "The week is ready — check the allergy notes before shopping."
            : `Five lunches for ${effective.name}, built around the last checks.`,
      });
    } catch (cause) {
      const fallback = buildStarterPlan(effective);
      savePlan(fallback);
      setNotice({
        tone: "warn",
        text:
          cause instanceof ApiError && cause.code === "not_configured"
            ? "Live planning is off for this deployment, so this is a starter week. It still respects every allergy and the diet."
            : "Live planning did not answer, so this is the allergy-safe starter week. Try a fresh plan in a moment.",
      });
    } finally {
      setBusy(false);
    }
  }

  function loadSampleWeek() {
    savePlan(createDemoPlan());
    setBasket([]);
    setNotice(null);
  }

  const shoppingGroups = plan
    ? PLAN_SECTIONS.map((section) => ({
        ...section,
        items: plan.shopping.filter((item) => item.section === section.id),
      })).filter((group) => group.items.length > 0)
    : [];

  const inBasket = plan
    ? plan.shopping.filter((item) => basket.includes(item.name)).length
    : 0;

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            The week
          </p>
          <h1 className="mt-3 font-display text-[2.4rem] font-semibold leading-[0.95] tracking-[-0.035em] sm:text-[3.2rem]">
            Five lunches, decided.
          </h1>
          <p className="mt-3 max-w-xl text-[0.95rem] leading-relaxed text-on-surface-variant">
            Built from the profile and the boxes that came home. One shopping
            list, no 6am negotiation.
          </p>
        </div>
        {plan && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {plan.demo && (
              <span className="chip border-secondary-container bg-secondary-container/40 text-[#6f5b00]">
                Sample week
              </span>
            )}
            <span className="chip">
              <Icon
                name={plan.source === "ai" ? "spark" : "leaf"}
                size={12}
                className={plan.source === "ai" ? "text-primary" : ""}
              />
              {plan.source === "ai" ? "Made with Gemini" : "Starter plan"}
            </span>
          </div>
        )}
      </header>

      {notice && (
        <div
          className={`animate-fade mt-5 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            notice.tone === "warn"
              ? "border-[#e8d48a] bg-[#fdf6cf] text-[#665a2b]"
              : "border-primary/20 bg-primary-container/35 text-on-primary-container"
          }`}
        >
          <Icon
            name={notice.tone === "warn" ? "info" : "check"}
            size={17}
            className="mt-0.5 shrink-0"
          />
          <p>{notice.text}</p>
        </div>
      )}

      {!plan ? (
        <>
        <section className="card mt-8 overflow-hidden">
          <div className="grid lg:grid-cols-[1.02fr_0.98fr]">
            <div className="p-5 sm:p-8 lg:p-10">
              <p className="eyebrow">The Sunday job</p>
              <h2 className="mt-2 font-display text-[2rem] leading-[0.98] tracking-[-0.03em] sm:text-[2.6rem]">
                Let the week write itself.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-on-surface-variant">
                Lunchly reads the last checks, keeps every allergy out, and
                returns five packable lunches with the shopping list already
                sorted.
              </p>

              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {[
                  { icon: "shield" as const, text: "Allergy-safe by construction" },
                  { icon: "clock" as const, text: "Cold-box friendly, 7am simple" },
                  { icon: "chart" as const, text: "Uses what actually came home" },
                  { icon: "bag" as const, text: "One list, grouped by aisle" },
                ].map((item) => (
                  <li
                    key={item.text}
                    className="flex items-center gap-2 text-[0.8125rem] font-medium"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary-container/45 text-primary">
                      <Icon name={item.icon} size={14} />
                    </span>
                    {item.text}
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void generate()}
                  disabled={busy}
                  className="btn btn-primary"
                >
                  <Icon
                    name={busy ? "refresh" : "sparkles"}
                    size={17}
                    className={busy ? "animate-spin" : ""}
                  />
                  {busy ? "Planning the week…" : "Plan my week"}
                </button>
                <button
                  type="button"
                  onClick={loadSampleWeek}
                  disabled={busy}
                  className="btn btn-ghost"
                >
                  See a sample week
                </button>
              </div>

              <p className="mt-3 text-xs text-on-surface-variant">
                {profile ? (
                  <>
                    Planning for{" "}
                    <span className="font-semibold text-on-surface">
                      {profile.name}
                    </span>
                    .{" "}
                    <Link href="/profile" className="font-semibold text-primary">
                      Edit the profile
                    </Link>
                  </>
                ) : (
                  <>
                    No profile yet, so safe defaults are used.{" "}
                    <Link href="/profile" className="font-semibold text-primary">
                      Add your child
                    </Link>{" "}
                    for allergy checks.
                  </>
                )}
              </p>
            </div>

            <div className="border-t border-line bg-surface-container-low p-5 sm:p-7 lg:border-l lg:border-t-0">
              <div className="flex items-center justify-between">
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-on-surface-variant">
                  A starter week
                </p>
                <span className="rounded-full border border-line bg-surface-bright px-2 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-on-surface-variant">
                  No AI
                </span>
              </div>
              <div className="mt-3 space-y-1.5">
                {preview.days.map((day) => (
                  <div
                    key={day.day}
                    className="flex items-baseline gap-3 rounded-xl border border-line bg-surface-bright px-3 py-2"
                  >
                    <span className="w-8 shrink-0 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-on-surface-variant">
                      {day.day.slice(0, 3)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                      {day.lunch}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[0.7rem] leading-relaxed text-on-surface-variant">
                This preview is Lunchly&apos;s fixed, allergy-filtered set. The
                generated week follows the same rules with more variety.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: "user" as const,
              title: "The profile sets the rules",
              body: "Diet, allergies and school policy are non-negotiable.",
            },
            {
              icon: "chart" as const,
              title: "The checks set the taste",
              body: "Scores and “came home” answers decide what repeats.",
            },
            {
              icon: "calendar" as const,
              title: "The plan sets the week",
              body: "Five lunches, a prep note and one sorted shopping list.",
            },
          ].map((step, index) => (
            <div
              key={step.title}
              className="rounded-2xl border border-line bg-surface-bright/60 p-4"
            >
              <p className="flex items-center gap-2 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-on-surface-variant">
                <Icon name={step.icon} size={13} className="text-primary" />
                0{index + 1}
              </p>
              <p className="mt-2 text-sm font-semibold">{step.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
                {step.body}
              </p>
            </div>
          ))}
        </section>
        </>
      ) : busy ? (
        <div className="mt-8 space-y-4">
          <div className="skeleton h-12 rounded-2xl" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="skeleton h-64 rounded-3xl" />
            ))}
          </div>
          <div className="skeleton h-40 rounded-3xl" />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-on-surface-variant">
              Planned {fullDate(plan.createdAt)} · For {warningProfile.name}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void generate()}
                disabled={busy}
                className="btn btn-ghost px-3 py-2 text-xs"
              >
                <Icon name="refresh" size={14} />
                New plan
              </button>
              <button
                type="button"
                onClick={() => {
                  clearPlan();
                  setNotice(null);
                }}
                className="btn btn-ghost px-3 py-2 text-xs"
              >
                <Icon name="trash" size={14} />
                Clear
              </button>
            </div>
          </div>

          {plan.demo && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#e8d48a] bg-[#fdf6cf] px-4 py-3 text-sm text-[#665a2b] sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2">
                <Icon name="info" size={16} className="mt-0.5 shrink-0" />
                This is Leo&apos;s sample week. Generate a real one for{" "}
                {effective.name}.
              </p>
              <button
                type="button"
                onClick={() => void generate()}
                className="btn btn-primary shrink-0 px-3 py-2 text-xs"
              >
                Use my profile
              </button>
            </div>
          )}

          {warnings.length > 0 ? (
            <div className="rounded-2xl border border-error/20 bg-error-container px-4 py-3 text-sm text-on-error-container">
              <p className="flex items-center gap-2 font-bold">
                <Icon name="alert" size={17} />
                Allergy conflicts to check
              </p>
              <ul className="mt-1.5 space-y-1 pl-6 text-[0.8125rem] leading-relaxed">
                {warnings.map((warning) => (
                  <li key={warning} className="list-disc">
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            (plan.demo || profile) && (
              <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-on-surface-variant">
                <Icon name="shield" size={14} className="mt-0.5 shrink-0 text-primary" />
                Checked against{" "}
                {plan.demo ? "the sample family's" : `${warningProfile.name}'s`}{" "}
                allergies
                {warningProfile.nutFreeSchool
                  ? " and the nut-free school rule"
                  : ""}{" "}
                — no conflicts in this week.
              </p>
            )
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {plan.days.map((day, index) => (
              <DayCard key={day.day} day={day} today={index === today} />
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr] lg:items-start">
            <section className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="eyebrow">The shop</p>
                  <h2 className="mt-1 font-display text-xl leading-tight tracking-[-0.02em]">
                    One list, five lunches.
                  </h2>
                </div>
                <p className="tnum text-xs font-semibold text-on-surface-variant">
                  {inBasket} of {plan.shopping.length} in the basket
                </p>
              </div>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{
                    width: `${plan.shopping.length ? (inBasket / plan.shopping.length) * 100 : 0}%`,
                  }}
                />
              </div>

              <div className="mt-5 sm:columns-2 sm:gap-x-8">
                {shoppingGroups.map((group) => (
                  <div key={group.id} className="mb-5 break-inside-avoid">
                    <p className="mb-1.5 flex items-center gap-1.5 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-on-surface-variant">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: SECTION_DOT[group.id] }}
                      />
                      {group.label}
                    </p>
                    <ul>
                      {group.items.map((item) => {
                        const checked = basket.includes(item.name);
                        return (
                          <li key={item.name}>
                            <button
                              type="button"
                              onClick={() => toggleBasket(item.name)}
                              aria-pressed={checked}
                              className="flex w-full items-center gap-2.5 border-b border-line/60 py-2.5 text-left text-[0.8125rem] last:border-b-0"
                            >
                              <span
                                className={`grid h-4 w-4 shrink-0 place-items-center rounded border transition-colors ${
                                  checked
                                    ? "border-primary bg-primary text-on-primary"
                                    : "border-line-strong bg-surface-bright"
                                }`}
                              >
                                {checked && <Icon name="check" size={10} />}
                              </span>
                              <span
                                className={
                                  checked
                                    ? "text-on-surface-variant line-through"
                                    : ""
                                }
                              >
                                {item.name}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              <p className="mt-4 flex items-center gap-1.5 text-[0.7rem] text-on-surface-variant">
                <Icon name="lock" size={12} />
                Ticks are saved on this device for this week only.
              </p>
            </section>

            <div className="space-y-4">
              <section className="rounded-[1.75rem] border border-[#eee1a4] bg-[#fdf6cf] p-5">
                <p className="flex items-center gap-1.5 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#6f5b00]">
                  <Icon name="sun" size={13} />
                  Sunday, 20 minutes
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#665a2b]">
                  {plan.prepNote}
                </p>
              </section>

              <section className="card p-5">
                <p className="eyebrow">How this was made</p>
                <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
                  {plan.source === "ai"
                    ? `Gemini wrote the week from ${effective.name}'s profile and the last ${Math.min(scans?.length ?? 0, 6)} checks. Every meal is re-checked locally for allergies before it is shown.`
                    : "This starter week comes from Lunchly's fixed, allergy-filtered recipe set. No model was used."}
                </p>
                <Link
                  href="/profile"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary"
                >
                  Adjust the profile
                  <Icon name="arrow-right" size={13} />
                </Link>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
