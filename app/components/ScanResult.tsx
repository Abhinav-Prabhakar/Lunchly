"use client";

import Link from "next/link";
import { useState } from "react";
import { tomorrowFromScan } from "../lib/analysis";
import type { Scan } from "../lib/types";
import { CameHomePicker } from "./CameHomePicker";
import { Icon } from "./Icon";
import { ScoreRing } from "./ScoreRing";

const HEADLINES: Record<string, string> = {
  Excellent: "The box to repeat.",
  Strong: "A strong lunch.",
  Okay: "A lunch with room.",
  "Needs work": "Tomorrow can be better.",
};

const LIKELIHOOD: Record<
  Scan["leftovers"][number]["likelihood"],
  { label: string; className: string }
> = {
  high: {
    label: "High risk",
    className: "border-error/20 bg-error-container text-on-error-container",
  },
  medium: {
    label: "May return",
    className: "border-[#e8d48a] bg-[#fdf6cf] text-[#6f5b00]",
  },
  low: {
    label: "Likely eaten",
    className: "border-primary/20 bg-primary-container/45 text-on-primary-container",
  },
};

const SUBSCORES: { key: keyof Scan["score"]; label: string }[] = [
  { key: "protein", label: "Protein" },
  { key: "fiber", label: "Fibre" },
  { key: "lowSugar", label: "Low sugar" },
  { key: "variety", label: "Variety" },
  { key: "balance", label: "Balance" },
];

function stamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Just now";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

function barColor(value: number): string {
  if (value >= 70) return "#0b6b2e";
  if (value >= 55) return "#c79b00";
  return "#b3261e";
}

type ScanResultProps = {
  scan: Scan;
  onCameHome: (value: Scan["cameHome"]) => Promise<unknown> | unknown;
  onScanAgain?: () => void;
  showPlanLink?: boolean;
};

export function ScanResult({
  scan,
  onCameHome,
  onScanAgain,
  showPlanLink = true,
}: ScanResultProps) {
  const [activeFood, setActiveFood] = useState<number | null>(null);
  const tomorrow = tomorrowFromScan(scan);
  const dateLabel = stamp(scan.createdAt);
  const headline = HEADLINES[scan.verdict] ?? "A read on the box.";

  return (
    <article className="card animate-rise overflow-hidden">
      {scan.allergyWarnings.length > 0 && (
        <div className="flex gap-3 border-b border-error/20 bg-error-container px-5 py-4 text-on-error-container sm:px-6">
          <Icon name="alert" size={20} className="mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-bold">Check before you pack</p>
            <ul className="mt-1 space-y-1 text-[0.8125rem] leading-relaxed">
              {scan.allergyWarnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <div className="flex flex-col border-b border-line lg:border-b-0 lg:border-r">
          <div className="relative aspect-[4/3] overflow-hidden bg-[#20251c]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={scan.image}
              alt={`Lunchbox with ${scan.foods.map((food) => food.name).join(", ")}`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />

            {scan.demo && (
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-on-surface shadow-sm backdrop-blur">
                <Icon name="sparkles" size={12} className="text-primary" />
                Sample lunch
              </span>
            )}

            {scan.foods.map((food, index) => (
              <button
                key={`${food.name}-${index}`}
                type="button"
                onMouseEnter={() => setActiveFood(index)}
                onMouseLeave={() => setActiveFood(null)}
                onClick={() =>
                  setActiveFood((current) => (current === index ? null : index))
                }
                aria-label={`Show ${food.name}`}
                className={`absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[0.65rem] font-bold text-white shadow-[0_2px_8px_rgb(0_0_0_/_0.35)] ring-2 ring-white/90 transition-transform duration-200 ${
                  activeFood === index
                    ? "z-10 scale-125"
                    : "hover:scale-110"
                }`}
                style={{
                  left: `${food.position.x}%`,
                  top: `${food.position.y}%`,
                  backgroundColor: food.color,
                }}
              >
                {index + 1}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 bg-surface-container-low p-3 sm:p-4">
            {scan.foods.map((food, index) => {
              const active = activeFood === index;
              return (
                <button
                  key={`${food.name}-chip-${index}`}
                  type="button"
                  onMouseEnter={() => setActiveFood(index)}
                  onMouseLeave={() => setActiveFood(null)}
                  onClick={() =>
                    setActiveFood((current) => (current === index ? null : index))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold transition-colors ${
                    active
                      ? "border-primary bg-primary text-on-primary"
                      : "border-line bg-surface-bright text-on-surface-variant"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: food.color }}
                  />
                  {index + 1}. {food.name}
                  <span className="font-normal opacity-60">
                    {food.calories} kcal
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5 sm:p-6 lg:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="eyebrow">
                {scan.demo ? "Sample read" : "Latest check"}
                <span className="hidden sm:inline"> · {dateLabel}</span>
              </p>
              <h2 className="mt-2 font-display text-[1.9rem] leading-[1.02] tracking-[-0.03em] sm:text-[2.2rem]">
                {headline}
              </h2>
            </div>
            <ScoreRing score={scan.score.overall} size={112} />
          </div>

          <p className="mt-4 text-[0.9rem] leading-relaxed text-on-surface-variant">
            {scan.summary}
          </p>

          <div className="mt-6 space-y-2.5">
            {SUBSCORES.map((subscore) => {
              const value = scan.score[subscore.key];
              return (
                <div key={subscore.key} className="flex items-center gap-3">
                  <span className="w-[4.6rem] shrink-0 text-[0.7rem] font-semibold text-on-surface-variant">
                    {subscore.label}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${value}%`,
                        backgroundColor: barColor(value),
                      }}
                    />
                  </div>
                  <span className="tnum w-7 text-right text-[0.7rem] font-semibold text-on-surface-variant">
                    {value}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl border border-[#eee1a4] bg-[#fdf6cf] p-4">
            <p className="flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[#6f5b00]">
              <Icon name="sun" size={13} />
              One change for tomorrow
            </p>
            <p className="mt-1.5 text-sm font-semibold text-on-surface">
              {tomorrow.title}
            </p>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-[#665a2b]">
              {tomorrow.body}
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-line bg-surface-container-low p-5 sm:p-6">
        <div className="grid gap-2 sm:grid-cols-2">
          {scan.leftovers.length > 0 ? (
            scan.leftovers.map((leftover) => {
              const likelihood = LIKELIHOOD[leftover.likelihood];
              return (
                <div
                  key={`${leftover.item}-${leftover.reason}`}
                  className="rounded-2xl border border-line bg-surface-bright p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{leftover.item}</p>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.08em] ${likelihood.className}`}
                    >
                      {likelihood.label}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
                    {leftover.reason}
                  </p>
                  <p className="mt-3 flex items-start gap-1.5 text-xs font-semibold text-primary">
                    <Icon name="arrow-right" size={13} className="mt-0.5 shrink-0" />
                    {leftover.fix}
                  </p>
                </div>
              );
            })
          ) : (
            <div className="rounded-2xl border border-line bg-surface-bright p-4 text-sm text-on-surface-variant sm:col-span-2">
              Nothing in this box looks likely to come home. Pack the same
              formula again.
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-4 border-t border-line pt-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="lg:max-w-md lg:flex-1">
            <CameHomePicker
              value={scan.cameHome}
              onChange={(value) => onCameHome(value)}
            />
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            {onScanAgain && (
              <button
                type="button"
                onClick={onScanAgain}
                className="btn btn-ghost"
              >
                <Icon name="camera" size={17} />
                <span className="sm:hidden">Scan again</span>
                <span className="hidden sm:inline">Scan another</span>
              </button>
            )}
            {showPlanLink && (
              <Link href="/plan" className="btn btn-primary">
                <span className="sm:hidden">Plan week</span>
                <span className="hidden sm:inline">Plan the week</span>
                <Icon name="arrow-right" size={17} />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
