"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { averageScore, finishedRate } from "../lib/analysis";
import { fullDate, relativeDay, shortDate, timeOf } from "../lib/format";
import { createDemoHistory } from "../lib/sample";
import { useScans } from "../lib/useScans";
import type { CameHome, Scan } from "../lib/types";
import { CameHomePicker } from "./CameHomePicker";
import { Icon } from "./Icon";

function scoreTone(score: number): string {
  if (score >= 70) return "border-primary/20 bg-primary-container/50 text-on-primary-container";
  if (score >= 55) return "border-[#e8d48a] bg-[#fdf6cf] text-[#6f5b00]";
  return "border-error/20 bg-error-container text-on-error-container";
}

function Title({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-1 font-display text-[1.65rem] leading-tight tracking-[-0.025em] sm:text-[2rem]">
      {children}
    </h2>
  );
}

function ScanRow({
  scan,
  expanded,
  onToggle,
  onCameHome,
  onDelete,
}: {
  scan: Scan;
  expanded: boolean;
  onToggle: () => void;
  onCameHome: (value: CameHome) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const foods = scan.foods.map((food) => food.name);
  const likely = scan.leftovers[0];

  const feedback =
    scan.cameHome === "all"
      ? "All gone"
      : scan.cameHome === "most"
        ? "Mostly eaten"
        : scan.cameHome === "some"
          ? "Some came back"
          : scan.cameHome === "none"
            ? "Full box"
            : null;

  async function remove() {
    if (!confirming) {
      setConfirming(true);
      window.setTimeout(() => setConfirming(false), 3200);
      return;
    }
    setDeleting(true);
    try {
      await onDelete();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className={expanded ? "bg-surface-container-low/40" : ""}>
      <div className="flex items-center gap-2 p-3.5 sm:gap-3 sm:p-4">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={scan.image}
            alt=""
            className="h-14 w-14 shrink-0 rounded-xl border border-line object-cover sm:h-16 sm:w-16"
          />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.7rem] text-on-surface-variant">
              <span className="font-semibold text-on-surface">
                {relativeDay(scan.createdAt)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{timeOf(scan.createdAt)}</span>
              {scan.demo && (
                <span className="rounded-full border border-line bg-surface-bright px-1.5 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.08em]">
                  Sample
                </span>
              )}
            </span>
            <span className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug">
              {foods.slice(0, 3).join(", ")}
              {foods.length > 3 ? ` +${foods.length - 3}` : ""}
            </span>
            <span className="mt-0.5 block truncate text-xs text-on-surface-variant">
              {feedback
                ? `Came home: ${feedback.toLowerCase()}`
                : likely
                  ? `Likely back: ${likely.item}`
                  : "Nothing flagged as risky"}
            </span>
          </span>

          <span
            className={`tnum hidden shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold sm:inline-flex ${scoreTone(
              scan.score.overall,
            )}`}
          >
            {scan.score.overall}
          </span>
          <span className="tnum shrink-0 rounded-full border border-line bg-surface-bright px-2 py-0.5 text-[0.68rem] font-bold text-on-surface-variant sm:hidden">
            {scan.score.overall}
          </span>
          <span
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-on-surface-variant transition-transform ${
              expanded ? "rotate-90" : ""
            }`}
          >
            <Icon name="chevron-right" size={16} />
          </span>
        </button>
      </div>

      {expanded && (
        <div className="animate-fade border-t border-line px-4 pb-4 pt-4">
          {scan.allergyWarnings.length > 0 && (
            <div className="mb-3 flex gap-2 rounded-xl border border-error/20 bg-error-container px-3 py-2 text-xs text-on-error-container">
              <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
              <p>{scan.allergyWarnings[0]}</p>
            </div>
          )}

          <CameHomePicker
            value={scan.cameHome}
            onChange={onCameHome}
            compact
          />

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-surface-bright p-3">
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-on-surface-variant">
                In the box
              </p>
              <p className="mt-1 text-xs leading-relaxed">
                {foods.map((food, index) => (
                  <span key={`${food}-${index}`}>
                    {index > 0 && <span className="text-on-surface-variant"> · </span>}
                    {food}
                  </span>
                ))}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-bright p-3">
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-on-surface-variant">
                The prediction
              </p>
              <p className="mt-1 text-xs leading-relaxed">
                {likely
                  ? `${likely.item} — ${likely.fix}`
                  : "Nothing looked likely to come home."}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[0.68rem] text-on-surface-variant">
              {fullDate(scan.createdAt)} · Score {scan.score.overall}/100
            </p>
            <button
              type="button"
              onClick={() => void remove()}
              disabled={deleting}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                confirming
                  ? "bg-error text-on-error"
                  : "text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
              }`}
            >
              <Icon name={deleting ? "refresh" : "trash"} size={14} className={deleting ? "animate-spin" : ""} />
              {deleting ? "Deleting…" : confirming ? "Tap to confirm" : "Delete"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Chart({ scans }: { scans: Scan[] }) {
  const recent = scans.slice(0, 12).reverse();
  if (recent.length < 2) return null;
  const stride = Math.max(1, Math.ceil(recent.length / 5));

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
        <div>
          <p className="eyebrow">The trend</p>
          <Title>Last {recent.length === 1 ? "check" : `${recent.length} checks`}</Title>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[0.65rem] text-on-surface-variant">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-primary" /> 70+
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#d9b400]" /> 55–69
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-error" /> under 55
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-end justify-center gap-1.5 sm:gap-2">
        {recent.map((scan, index) => {
          const color =
            scan.score.overall >= 70
              ? "#0b6b2e"
              : scan.score.overall >= 55
                ? "#d9b400"
                : "#b3261e";
          const showDate =
            recent.length <= 6 ||
            index % stride === 0 ||
            index === recent.length - 1;

          return (
            <div
              key={scan.id}
              className="group flex min-w-0 max-w-20 flex-1 flex-col items-center gap-1.5"
              title={`${shortDate(scan.createdAt)} · ${scan.score.overall}/100`}
            >
              <span className="tnum text-[0.6rem] font-semibold text-on-surface-variant">
                {scan.score.overall}
              </span>
              <div className="flex h-24 w-full items-end sm:h-28">
                <div
                  className="w-full rounded-t-md transition-opacity group-hover:opacity-80"
                  style={{
                    height: `${Math.max(6, scan.score.overall)}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
              <span className="h-3 text-[0.6rem] leading-none text-on-surface-variant">
                {showDate ? shortDate(scan.createdAt).replace(" ", "\u00a0") : "\u00a0"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HistoryView() {
  const { scans, error, addScans, recordCameHome, removeScan } = useScans();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const logged = scans?.filter((scan) => scan.cameHome !== null).length ?? 0;
  const average = scans ? averageScore(scans) : 0;
  const rate = scans ? finishedRate(scans) : 0;

  async function runSample() {
    if (demoBusy) return;
    setDemoBusy(true);
    try {
      await addScans(createDemoHistory());
      setExpanded("sample-5");
    } catch {
      setActionError("The sample could not be saved. Check your browser storage.");
    } finally {
      setDemoBusy(false);
    }
  }

  async function saveFeedback(scan: Scan, value: CameHome) {
    setActionError(null);
    try {
      await recordCameHome(scan.id, value);
    } catch (cause) {
      setActionError("That answer could not be saved. Try once more.");
      throw cause;
    }
  }

  async function remove(id: string) {
    setActionError(null);
    try {
      await removeScan(id);
      if (expanded === id) setExpanded(null);
    } catch {
      setActionError("That check could not be deleted. Try again.");
    }
  }

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            The record
          </p>
          <h1 className="mt-3 font-display text-[2.4rem] font-semibold leading-[0.95] tracking-[-0.035em] sm:text-[3.2rem]">
            Every box, remembered.
          </h1>
          <p className="mt-3 max-w-xl text-[0.95rem] leading-relaxed text-on-surface-variant">
            Scores, predictions, and the honest answer to “did it come home?”
            One check is a snapshot. Ten is a pattern.
          </p>
        </div>
        <span className="chip self-start sm:self-auto">
          <Icon name="lock" size={13} />
          Stored on this device
        </span>
      </header>

      {(error || actionError) && (
        <div className="mt-5 flex gap-2.5 rounded-2xl border border-error/20 bg-error-container px-4 py-3 text-sm text-on-error-container">
          <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
          <p>{actionError ?? error}</p>
        </div>
      )}

      {scans === null ? (
        <div className="mt-8 animate-pulse space-y-4">
          <div className="skeleton h-24 rounded-3xl" />
          <div className="skeleton h-52 rounded-3xl" />
        </div>
      ) : scans.length === 0 ? (
        <section className="card mt-8 flex flex-col items-center px-6 py-14 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-primary-container/50 text-primary">
            <Icon name="lunchbox" size={30} />
          </span>
          <h2 className="mt-4 font-display text-2xl tracking-[-0.02em]">
            No checks yet.
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-on-surface-variant">
            The first lunchbox is the hardest. Scan one, or open the sample to
            see how history fills up.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/" className="btn btn-primary">
              <Icon name="camera" size={17} />
              Check a lunch
            </Link>
            <button
              type="button"
              onClick={() => void runSample()}
              disabled={demoBusy}
              className="btn btn-ghost"
            >
              <Icon name={demoBusy ? "refresh" : "sparkles"} size={16} className={demoBusy ? "animate-spin" : ""} />
              Run the sample
            </button>
          </div>
        </section>
      ) : (
        <div className="mt-8 space-y-6">
          <section className="card grid grid-cols-3 divide-x divide-line overflow-hidden">
            <div className="p-4 sm:p-5">
              <p className="eyebrow">Checks</p>
              <p className="tnum mt-2 font-display text-[1.9rem] leading-none tracking-[-0.03em] sm:text-4xl">
                {scans.length}
              </p>
              <p className="mt-2 hidden text-xs text-on-surface-variant sm:block">
                {scans.length === 1 ? "Lunchbox read" : "Lunchboxes read"}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="eyebrow">Average</p>
              <p className="tnum mt-2 font-display text-[1.9rem] leading-none tracking-[-0.03em] sm:text-4xl">
                {average}
                <span className="text-sm text-on-surface-variant sm:text-lg">/100</span>
              </p>
              <p className="mt-2 hidden text-xs text-on-surface-variant sm:block">
                {average >= 70
                  ? "A solid baseline."
                  : "There is obvious room to lift this."}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="eyebrow">
                <span className="sm:hidden">Eaten</span>
                <span className="hidden sm:inline">Mostly eaten</span>
              </p>
              <p className="tnum mt-2 font-display text-[1.9rem] leading-none tracking-[-0.03em] sm:text-4xl">
                {logged > 0 ? `${rate}%` : "—"}
              </p>
              <p className="mt-2 hidden text-xs text-on-surface-variant sm:block">
                {logged > 0
                  ? `${Math.round((rate / 100) * logged)} of ${logged} logged ${logged === 1 ? "box" : "boxes"}.`
                  : "Log what came home below."}
              </p>
            </div>
          </section>

          <Chart scans={scans} />

          <section>
            <div className="mb-3 flex items-end justify-between gap-2">
              <h2 className="font-display text-xl tracking-[-0.02em]">
                All checks
              </h2>
              <p className="text-xs text-on-surface-variant">
                Tap a row for detail
              </p>
            </div>

            <div className="card divide-y divide-line overflow-hidden">
              {scans.map((scan) => (
                <ScanRow
                  key={scan.id}
                  scan={scan}
                  expanded={expanded === scan.id}
                  onToggle={() =>
                    setExpanded((current) =>
                      current === scan.id ? null : scan.id,
                    )
                  }
                  onCameHome={(value) => saveFeedback(scan, value)}
                  onDelete={() => remove(scan.id)}
                />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
