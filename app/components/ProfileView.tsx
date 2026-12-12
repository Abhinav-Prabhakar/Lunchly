"use client";

import { useEffect, useState } from "react";
import {
  ALLERGEN_LABELS,
  ALLERGEN_OPTIONS,
  DIET_OPTIONS,
  normalizeProfile,
  type Allergen,
  type Diet,
} from "../lib/types";
import { clearProfile, saveProfile, useProfile } from "../lib/profile";
import { createDemoProfile } from "../lib/sample";
import { useScans } from "../lib/useScans";
import { clearPlan, usePlan } from "../lib/planStore";
import { ConfirmAction } from "./ConfirmAction";
import { Icon } from "./Icon";

type Form = {
  name: string;
  age: string;
  grade: string;
  diet: Diet;
  allergies: Allergen[];
  avoids: string[];
  nutFreeSchool: boolean;
  noReheat: boolean;
};

const EMPTY: Form = {
  name: "",
  age: "8",
  grade: "",
  diet: "everything",
  allergies: [],
  avoids: [],
  nutFreeSchool: false,
  noReheat: false,
};

function toForm(profile: ReturnType<typeof normalizeProfile>): Form {
  return {
    name: profile.name,
    age: String(profile.age),
    grade: profile.grade,
    diet: profile.diet,
    allergies: profile.allergies,
    avoids: profile.avoids,
    nutFreeSchool: profile.nutFreeSchool,
    noReheat: profile.noReheat,
  };
}

function Toggle({
  checked,
  onChange,
  label,
  description,
  icon,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
  icon: "shield" | "sun";
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface-bright p-3.5 text-left transition-colors hover:border-line-strong"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-container text-on-surface-variant">
        <Icon name={icon} size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-on-surface-variant">
          {description}
        </span>
      </span>
      <span
        className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
          checked ? "bg-primary" : "bg-surface-container-high"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-[1.1rem]" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export function ProfileView() {
  const profile = useProfile();
  const { scans, clearHistory } = useScans();
  const plan = usePlan();
  const [form, setForm] = useState<Form>(() =>
    profile ? toForm(profile) : EMPTY,
  );
  const [lastProfile, setLastProfile] = useState(profile);
  const [errors, setErrors] = useState<{ name?: string; age?: string }>({});
  const [message, setMessage] = useState<"saved" | "sample" | null>(null);
  const [avoidDraft, setAvoidDraft] = useState("");

  if (profile !== lastProfile) {
    setLastProfile(profile);
    if (profile) setForm(toForm(profile));
  }

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [message]);

  function toggleAllergy(id: Allergen) {
    setForm((current) => ({
      ...current,
      allergies: current.allergies.includes(id)
        ? current.allergies.filter((allergen) => allergen !== id)
        : [...current.allergies, id],
    }));
  }

  function addAvoid(raw: string) {
    const parts = raw
      .split(",")
      .map((part) => part.trim().toLowerCase().slice(0, 24))
      .filter(Boolean);

    if (parts.length === 0) return;

    setForm((current) => {
      const next = new Set(current.avoids);
      for (const part of parts) {
        if (next.size >= 8) break;
        next.add(part);
      }
      return { ...current, avoids: Array.from(next) };
    });
    setAvoidDraft("");
  }

  function removeAvoid(value: string) {
    setForm((current) => ({
      ...current,
      avoids: current.avoids.filter((avoid) => avoid !== value),
    }));
  }

  function save() {
    const name = form.name.trim();
    const age = Number(form.age);
    const nextErrors: { name?: string; age?: string } = {};

    if (!name) {
      nextErrors.name = "A name — even a nickname — is enough.";
    }
    if (!Number.isFinite(age) || age < 1 || age > 18) {
      nextErrors.age = "Use an age between 1 and 18.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    saveProfile(
      normalizeProfile({
        ...form,
        name,
        age: Number(form.age),
        id: "default",
        createdAt: profile?.createdAt,
        updatedAt: new Date().toISOString(),
        demo: false,
      }),
    );
    setMessage("saved");
  }

  function loadSample() {
    saveProfile(createDemoProfile());
    setMessage("sample");
    setErrors({});
  }

  const activeAllergies = form.allergies.length;
  const checks = scans?.length ?? 0;

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            The child
          </p>
          <h1 className="mt-3 font-display text-[2.4rem] font-semibold leading-[0.95] tracking-[-0.035em] sm:text-[3.2rem]">
            Who is this box for?
          </h1>
          <p className="mt-3 max-w-xl text-[0.95rem] leading-relaxed text-on-surface-variant">
            Set it once. Every scan, leftover prediction and week plan is checked
            against this — allergies first, preferences second.
          </p>
        </div>
        <span className="chip self-start sm:self-auto">
          <Icon name="shield" size={13} />
          {activeAllergies > 0
            ? `${activeAllergies} ${activeAllergies === 1 ? "allergy" : "allergies"} guarded`
            : "No allergies listed"}
        </span>
      </header>

      {message && (
        <div className="animate-fade mt-5 flex items-center gap-2.5 rounded-2xl border border-primary/20 bg-primary-container/40 px-4 py-3 text-sm text-on-primary-container">
          <Icon name="check" size={17} className="shrink-0" />
          {message === "sample"
            ? "Sample family loaded — Leo, 8, avoids peanuts and sesame."
            : "Saved. Every new check and plan uses this now."}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <section className="card overflow-hidden">
          <div className="space-y-5 p-5 sm:p-6">
            <div>
              <p className="eyebrow">The basics</p>
              <div className="mt-3 grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
                <div>
                  <label
                    htmlFor="child-name"
                    className="mb-1.5 block text-xs font-semibold text-on-surface-variant"
                  >
                    Name or nickname
                  </label>
                  <input
                    id="child-name"
                    className="field"
                    value={form.name}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder="Leo"
                    maxLength={40}
                    autoComplete="off"
                  />
                  {errors.name && (
                    <p className="mt-1.5 text-xs font-medium text-error">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="child-age"
                    className="mb-1.5 block text-xs font-semibold text-on-surface-variant"
                  >
                    Age
                  </label>
                  <input
                    id="child-age"
                    className="field"
                    type="number"
                    min={1}
                    max={18}
                    value={form.age}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        age: event.target.value,
                      }))
                    }
                  />
                  {errors.age && (
                    <p className="mt-1.5 text-xs font-medium text-error">
                      {errors.age}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="child-grade"
                  className="mb-1.5 block text-xs font-semibold text-on-surface-variant"
                >
                  Grade <span className="font-normal">(optional)</span>
                </label>
                <input
                  id="child-grade"
                  className="field sm:max-w-[10rem]"
                  value={form.grade}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      grade: event.target.value,
                    }))
                  }
                  placeholder="3"
                  maxLength={20}
                />
              </div>
            </div>

            <div className="border-t border-line pt-5">
              <p className="eyebrow">Food rules</p>
              <p className="mt-1.5 text-sm text-on-surface-variant">
                Diet first, then anything that must never appear.
              </p>

              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {DIET_OPTIONS.map((option) => {
                  const active = form.diet === option.id;
                  const hint =
                    option.id === "everything"
                      ? "No restriction"
                      : option.id === "vegetarian"
                        ? "No meat or fish"
                        : "No animal products";
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          diet: option.id,
                        }))
                      }
                      aria-pressed={active}
                      className={`rounded-2xl border p-3 text-left transition-colors ${
                        active
                          ? "border-primary bg-primary-container/40"
                          : "border-line bg-surface-bright hover:border-line-strong"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        {active && <Icon name="check" size={13} className="text-primary" />}
                        {option.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-on-surface-variant">
                        {hint}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold text-on-surface-variant">
                  Allergies and intolerances
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ALLERGEN_OPTIONS.map((option) => {
                    const active = form.allergies.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleAllergy(option.id)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-primary bg-primary text-on-primary"
                            : "border-line bg-surface-bright text-on-surface hover:border-line-strong"
                        }`}
                      >
                        {active && <Icon name="check" size={11} />}
                        {ALLERGEN_LABELS[option.id]}
                      </button>
                    );
                  })}
                </div>
                {activeAllergies > 0 && (
                  <p className="mt-2 flex items-center gap-1.5 text-[0.7rem] text-on-surface-variant">
                    <Icon name="shield" size={12} className="text-primary" />
                    Every scan and plan gets a deterministic check against these.
                  </p>
                )}
              </div>

              <div className="mt-5">
                <label
                  htmlFor="avoids"
                  className="mb-1.5 block text-xs font-semibold text-on-surface-variant"
                >
                  Also avoids <span className="font-normal">(foods, textures)</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {form.avoids.map((avoid) => (
                    <button
                      key={avoid}
                      type="button"
                      onClick={() => removeAvoid(avoid)}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-container px-2.5 py-1 text-xs font-medium text-on-surface-variant hover:border-line-strong"
                      aria-label={`Remove ${avoid}`}
                    >
                      {avoid}
                      <Icon name="x" size={11} />
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    id="avoids"
                    className="field"
                    value={avoidDraft}
                    onChange={(event) => setAvoidDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === ",") {
                        event.preventDefault();
                        addAvoid(avoidDraft);
                      }
                    }}
                    onBlur={() => addAvoid(avoidDraft)}
                    placeholder="Mushrooms, lentils…"
                    maxLength={80}
                  />
                  <button
                    type="button"
                    onClick={() => addAvoid(avoidDraft)}
                    className="btn btn-ghost shrink-0 px-3"
                    aria-label="Add food to avoid"
                  >
                    <Icon name="plus" size={17} />
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-line pt-5">
              <p className="eyebrow">School logistics</p>
              <Toggle
                checked={form.nutFreeSchool}
                onChange={(next) =>
                  setForm((current) => ({ ...current, nutFreeSchool: next }))
                }
                label="Nut-free school"
                description="Peanut and tree nut risks trigger a warning, even without a listed allergy."
                icon="shield"
              />
              <Toggle
                checked={form.noReheat}
                onChange={(next) =>
                  setForm((current) => ({ ...current, noReheat: next }))
                }
                label="No reheating"
                description="Plan only lunches that are safe at room temperature."
                icon="sun"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-line bg-surface-container-low p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="flex items-center gap-1.5 text-xs text-on-surface-variant">
              <Icon name="lock" size={13} />
              Stored in this browser. No account needed.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={loadSample}
                className="btn btn-ghost"
              >
                <Icon name="sparkles" size={16} />
                Load sample
              </button>
              <button
                type="button"
                onClick={save}
                className="btn btn-primary flex-1 sm:flex-none"
              >
                <Icon name="check" size={17} />
                Save profile
              </button>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          {!profile && (
            <div className="card border-secondary-container bg-secondary-container/25 p-5">
              <p className="eyebrow text-[#6f5b00]">No profile yet</p>
              <p className="mt-2 font-display text-lg leading-tight tracking-[-0.02em]">
                Start with Leo.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant">
                The sample family is eight, allergic to peanuts and sesame, and
                goes to a nut-free school — enough to show every guardrail.
              </p>
              <button
                type="button"
                onClick={loadSample}
                className="btn btn-ghost mt-3 w-full bg-surface-bright/70"
              >
                Load the sample family
              </button>
            </div>
          )}

          <div className="card p-5">
            <p className="eyebrow">Your data</p>
            <h2 className="mt-1.5 font-display text-lg leading-tight tracking-[-0.02em]">
              This browser only.
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant">
              Photos, scores and the plan are saved locally. Clearing a browser’s
              site data clears Lunchly too.
            </p>

            <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-on-surface-variant">Checks saved</dt>
                <dd className="tnum font-semibold">{checks}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-on-surface-variant">Week plan</dt>
                <dd className="font-semibold">{plan ? "1" : "None"}</dd>
              </div>
            </dl>

            <div className="mt-3 space-y-1">
              <ConfirmAction
                label="Delete all checks"
                confirmLabel="Tap again to delete"
                onConfirm={clearHistory}
              />
              {plan && (
                <ConfirmAction
                  label="Delete the week plan"
                  confirmLabel="Tap again to delete"
                  onConfirm={clearPlan}
                />
              )}
              {profile && (
                <ConfirmAction
                  label="Reset the profile"
                  confirmLabel="Tap again to reset"
                  icon="refresh"
                  onConfirm={() => {
                    clearProfile();
                    setForm(EMPTY);
                    setMessage(null);
                  }}
                />
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface-container-low p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <Icon name="info" size={13} className="text-primary" />
              Why allergies are checked twice
            </p>
            <p className="mt-1.5 text-[0.7rem] leading-relaxed text-on-surface-variant">
              The model reads the photo, but a word-list check runs on top of it.
              If either one spots a risk, you see the warning. When in doubt,
              treat it as present.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
