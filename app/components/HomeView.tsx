"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ALLERGEN_LABELS, type Profile, type Scan } from "../lib/types";
import { longToday, weekdayIndex } from "../lib/format";
import { usePlan } from "../lib/planStore";
import { useProfile } from "../lib/profile";
import { createDemoHistory } from "../lib/sample";
import { useScans } from "../lib/useScans";
import { Icon } from "./Icon";
import { ScanResult } from "./ScanResult";
import { ScannerCard } from "./ScannerCard";
import { ScoreRing } from "./ScoreRing";

function ProfileCard({ profile }: { profile: Profile | null }) {
  if (!profile) {
    return (
      <Link
        href="/profile"
        className="group flex items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-surface-bright/70 p-2.5 pr-4 transition-colors hover:border-primary hover:bg-primary-container/15"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-container text-on-surface-variant">
          <Icon name="user" size={18} />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold">Add your child</span>
          <span className="block text-xs text-on-surface-variant">
            Allergy checks + plans that fit
          </span>
        </span>
        <Icon
          name="arrow-right"
          size={15}
          className="ml-1 shrink-0 text-on-surface-variant transition-transform group-hover:translate-x-0.5"
        />
      </Link>
    );
  }

  const allergies = profile.allergies
    .slice(0, 2)
    .map((allergen) => ALLERGEN_LABELS[allergen]);

  return (
    <Link
      href="/profile"
      className="group flex items-center gap-3 rounded-2xl border border-line bg-surface-bright/80 p-2.5 pr-4 transition-colors hover:border-line-strong hover:bg-surface-container-low"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-container font-display text-base font-semibold text-on-primary-container">
        {profile.name.slice(0, 1).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">
          {profile.name}, {profile.age}
        </span>
        <span className="block truncate text-xs text-on-surface-variant">
          {allergies.length > 0
            ? `Avoids ${allergies.join(" + ").toLowerCase()}`
            : "No allergies listed"}
        </span>
      </span>
      <Icon
        name="chevron-right"
        size={15}
        className="ml-1 shrink-0 text-on-surface-variant transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

function DemoAnswers({
  onSample,
  busy,
}: {
  onSample: () => void;
  busy: boolean;
}) {
  return (
    <section aria-labelledby="demo-heading">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">The whole loop</p>
          <h2
            id="demo-heading"
            className="mt-1.5 font-display text-[1.7rem] leading-tight tracking-[-0.025em] sm:text-[2rem]"
          >
            One photo. Three answers.
          </h2>
        </div>
        <p className="max-w-sm text-sm text-on-surface-variant">
          This is what lands after a scan — no charts you have to interpret.
        </p>
      </div>

      <div className="card overflow-hidden">
        <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-on-surface-variant">
                01 · The score
              </p>
              <p className="mt-2 font-display text-xl leading-tight tracking-[-0.02em]">
                A number you can act on.
              </p>
              <p className="mt-2 text-[0.8125rem] leading-relaxed text-on-surface-variant">
                Protein, fibre, sugar, variety and balance — rolled into one
                honest read.
              </p>
            </div>
            <ScoreRing score={82} size={78} strokeWidth={6} />
          </div>

          <div className="p-5">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-on-surface-variant">
              02 · The leftovers
            </p>
            <div className="mt-2 flex items-center gap-2">
              <p className="font-display text-xl leading-tight tracking-[-0.02em]">
                What comes back.
              </p>
            </div>
            <div className="mt-2.5 rounded-xl border border-line bg-surface-container-low px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">Broccoli</span>
                <span className="rounded-full bg-error-container px-2 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.08em] text-on-error-container">
                  High risk
                </span>
              </div>
              <p className="mt-1 text-[0.7rem] text-on-surface-variant">
                Roast it with salt, or pack a yogurt dip.
              </p>
            </div>
            <div className="mt-2 rounded-xl border border-line bg-surface-container-low px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">Blackberries</span>
                <span className="rounded-full border border-[#e8d48a] bg-[#fdf6cf] px-2 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.08em] text-[#6f5b00]">
                  May return
                </span>
              </div>
              <p className="mt-1 text-[0.7rem] text-on-surface-variant">
                Pack them in a lidded cup with a few grapes.
              </p>
            </div>
            <p className="mt-2 text-[0.8125rem] leading-relaxed text-on-surface-variant">
              Two predictions, with the reason and a fix.
            </p>
          </div>

          <div className="bg-[#fdf6cf]/70 p-5">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[#6f5b00]">
              03 · Tomorrow
            </p>
            <p className="mt-2 font-display text-xl leading-tight tracking-[-0.02em]">
              One change, not a report.
            </p>
            <p className="mt-2 text-[0.8125rem] leading-relaxed text-[#665a2b]">
              Swap the sesame rice for plain rice. A single next step you can
              actually do at 7am.
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 text-[0.7rem] font-semibold text-[#6f5b00]">
              <Icon name="sun" size={13} />
              That is the entire ask.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-line bg-surface-container-low p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs text-on-surface-variant">
            <Icon name="sparkles" size={14} className="text-primary" />
            The sample box: salmon, sesame rice, tomatoes, broccoli, blackberries.
          </p>
          <button
            type="button"
            onClick={onSample}
            disabled={busy}
            className="btn btn-primary shrink-0 disabled:opacity-70"
          >
            {busy ? (
              <Icon name="refresh" size={16} className="animate-spin" />
            ) : (
              <Icon name="arrow-right" size={16} />
            )}
            See the full sample
          </button>
        </div>
      </div>
    </section>
  );
}

function WeekPeek({ profileName }: { profileName: string | null }) {
  const plan = usePlan();
  const today = weekdayIndex();

  if (!plan) {
    return (
      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-secondary-container text-on-secondary-container">
          <Icon name="calendar" size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">The week</p>
          <h2 className="mt-1 font-display text-xl leading-tight tracking-[-0.02em]">
            Five lunches, decided on Sunday.
          </h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            A week that fits {profileName ?? "your child"} and a shopping list
            that matches it.
          </p>
        </div>
        <Link href="/plan" className="btn btn-primary shrink-0">
          Plan the week
          <Icon name="arrow-right" size={16} />
        </Link>
      </section>
    );
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4 pt-5">
        <div>
          <p className="eyebrow flex items-center gap-2">
            This week
            <span className="rounded-full border border-line bg-surface-container-low px-2 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-on-surface-variant">
              {plan.source === "ai" ? "Gemini" : "Starter"}
            </span>
          </p>
          <h2 className="mt-1 font-display text-xl leading-tight tracking-[-0.02em]">
            Five lunches, lined up.
          </h2>
        </div>
        <Link
          href="/plan"
          className="group inline-flex items-center gap-1 text-sm font-semibold text-primary"
        >
          Open the week
          <Icon
            name="arrow-right"
            size={15}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      <div className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto border-t border-line">
        {plan.days.map((day, index) => {
          const isToday = index === today;
          return (
            <div
              key={day.day}
              className={`min-w-[8.5rem] flex-1 snap-start border-r border-line p-3.5 last:border-r-0 sm:p-4 ${
                isToday ? "bg-primary-container/25" : ""
              }`}
            >
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-on-surface-variant">
                {day.day.slice(0, 3)}
                {isToday ? " · today" : ""}
              </p>
              <p className="mt-1.5 text-xs font-semibold leading-snug">
                {day.lunch}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function TrustStrip() {
  const items = [
    {
      icon: "shield" as const,
      title: "Allergy-aware",
      body: "Set the list once; every check and plan is tested against it.",
    },
    {
      icon: "lock" as const,
      title: "Private by default",
      body: "Photos and scores live in this browser, not on a feed.",
    },
    {
      icon: "heart" as const,
      title: "Learns the child",
      body: "“Came home” answers quietly shape the next week.",
    },
  ];

  return (
    <section className="grid gap-4 border-t border-line pt-6 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="flex gap-3">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-container/50 text-primary">
            <Icon name={item.icon} size={15} />
          </span>
          <div>
            <p className="text-[0.8125rem] font-semibold">{item.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
              {item.body}
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div className="mt-8 space-y-5" aria-hidden="true">
      <div className="skeleton h-36 rounded-[1.75rem]" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="skeleton h-40 rounded-[1.75rem]" />
        <div className="skeleton h-40 rounded-[1.75rem]" />
        <div className="skeleton h-40 rounded-[1.75rem]" />
      </div>
    </div>
  );
}

export function HomeView() {
  const { scans, addScan, addScans, recordCameHome } = useScans();
  const profile = useProfile();
  const [activeScan, setActiveScan] = useState<Scan | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [sampleBusy, setSampleBusy] = useState(false);
  const [today, setToday] = useState<string | null>(null);
  const initialized = useRef(false);
  const shouldScroll = useRef(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setToday(longToday());
  }, []);

  useEffect(() => {
    if (initialized.current || !scans) return;
    initialized.current = true;
    if (scans[0]) setActiveScan(scans[0]);
  }, [scans]);

  useEffect(() => {
    if (!activeScan || !shouldScroll.current) return;
    shouldScroll.current = false;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    resultRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  }, [activeScan]);

  async function handleResult(scan: Scan) {
    shouldScroll.current = true;
    setActiveScan(scan);
    setStorageError(null);

    try {
      await addScan(scan);
    } catch {
      setStorageError(
        "This check is on screen, but the browser would not save it. Free up some space and scan again.",
      );
    }
  }

  async function handleSample() {
    if (sampleBusy) return;
    setSampleBusy(true);
    const history = createDemoHistory();
    const keep = (scans?.length ?? 0) === 0 ? history : [history[0]];

    shouldScroll.current = true;
    setActiveScan(history[0]);
    setStorageError(null);

    try {
      await addScans(keep);
    } catch {
      setStorageError(
        "This check is on screen, but the browser would not save it. Free up some space and try again.",
      );
    } finally {
      setSampleBusy(false);
    }
  }

  async function handleCameHome(value: Scan["cameHome"]) {
    if (!activeScan || !value) return;
    const optimistic = { ...activeScan, cameHome: value };
    setActiveScan(optimistic);

    try {
      const updated = await recordCameHome(activeScan.id, value);
      if (updated) setActiveScan(updated);
    } catch (cause) {
      setStorageError("That answer could not be saved. Try once more.");
      throw cause;
    }
  }

  return (
    <div>
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            {today ?? "The lunchbox check"}
          </p>
          <h1 className="mt-3 font-display text-[2.7rem] font-semibold leading-[0.92] tracking-[-0.04em] sm:text-[3.6rem] lg:text-[4.1rem]">
            Know what{" "}
            <span className="relative inline-block italic">
              <svg
                viewBox="0 0 300 12"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-2 w-full text-secondary-container"
              >
                <path
                  d="M2 9C60 3 150 2 298 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              </svg>
              <span className="relative">comes home.</span>
            </span>
          </h1>
          <p className="mt-4 max-w-lg text-[0.95rem] leading-relaxed text-on-surface-variant sm:text-base">
            Photograph the lunchbox. Lunchly names what is inside, scores the
            balance, and gives you the one thing to pack differently tomorrow.
          </p>
        </div>

        <div className="w-full shrink-0 sm:w-64">
          <ProfileCard profile={profile} />
        </div>
      </header>

      {scans === null ? (
        <HomeSkeleton />
      ) : activeScan ? (
        <div className="mt-8 space-y-10">
          {storageError && (
            <div className="flex gap-2.5 rounded-2xl border border-error/20 bg-error-container px-4 py-3 text-sm text-on-error-container">
              <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
              <p>{storageError}</p>
            </div>
          )}

          <div ref={resultRef} className="scroll-mt-24">
            <ScanResult
              scan={activeScan}
              onCameHome={handleCameHome}
              onScanAgain={() => {
                setActiveScan(null);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              showPlanLink
            />
          </div>

          <WeekPeek profileName={profile?.name ?? null} />
          <TrustStrip />
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          <div>
            <ScannerCard
              profile={profile}
              onResult={handleResult}
              onSample={handleSample}
              sampleBusy={sampleBusy}
            />
            {storageError && (
              <div className="mt-3 flex gap-2.5 rounded-2xl border border-error/20 bg-error-container px-4 py-3 text-sm text-on-error-container">
                <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
                <p>{storageError}</p>
              </div>
            )}
          </div>

          <DemoAnswers onSample={handleSample} busy={sampleBusy} />
          <WeekPeek profileName={profile?.name ?? null} />
          <TrustStrip />
        </div>
      )}
    </div>
  );
}
