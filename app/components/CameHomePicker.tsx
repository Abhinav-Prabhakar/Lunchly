"use client";

import { useState } from "react";
import type { CameHome } from "../lib/types";
import { Icon } from "./Icon";

const OPTIONS: { id: CameHome; label: string; hint: string }[] = [
  { id: "all", label: "All gone", hint: "Empty box" },
  { id: "most", label: "Mostly", hint: "A few bites left" },
  { id: "some", label: "Some", hint: "Half came back" },
  { id: "none", label: "Full box", hint: "Barely touched" },
];

type CameHomePickerProps = {
  value: CameHome | null;
  onChange: (value: CameHome) => Promise<unknown> | unknown;
  compact?: boolean;
  label?: string;
};

export function CameHomePicker({
  value,
  onChange,
  compact = false,
  label = "What came home?",
}: CameHomePickerProps) {
  const [saving, setSaving] = useState<CameHome | null>(null);
  const [outcome, setOutcome] = useState<"idle" | "saved" | "error">("idle");

  async function choose(next: CameHome) {
    if (saving || next === value) return;
    setSaving(next);
    setOutcome("idle");
    try {
      await onChange(next);
      setOutcome("saved");
      window.setTimeout(
        () => setOutcome((current) => (current === "saved" ? "idle" : current)),
        2400,
      );
    } catch {
      setOutcome("error");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="lunchbox" size={16} className="text-primary" />
          {label}
        </p>
        <p
          className={`text-xs font-semibold ${
            outcome === "error"
              ? "text-error"
              : outcome === "saved"
                ? "text-primary"
                : "text-transparent"
          }`}
          aria-live="polite"
        >
          {outcome === "error"
            ? "Could not save — try again."
            : outcome === "saved"
              ? "Saved — the next plan will use it."
              : "\u00a0"}
        </p>
      </div>

      <div
        className={`mt-3 grid grid-cols-4 gap-1.5 ${compact ? "" : "sm:gap-2"}`}
        role="group"
        aria-label={label}
      >
        {OPTIONS.map((option) => {
          const active = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => choose(option.id)}
              aria-pressed={active}
              disabled={saving !== null}
              className={`group flex min-h-[3.1rem] flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-2 text-center transition-all disabled:opacity-60 ${
                active
                  ? "border-primary bg-primary text-on-primary shadow-[0_6px_14px_-8px_rgb(11_107_46_/_0.7)]"
                  : "border-line bg-surface-bright text-on-surface hover:border-line-strong hover:bg-surface-container-low"
              }`}
            >
              <span className="text-[0.72rem] font-semibold leading-tight">
                {saving === option.id ? "Saving…" : option.label}
              </span>
              {!compact && (
                <span
                  className={`hidden text-[0.62rem] leading-tight sm:block ${
                    active ? "text-on-primary/75" : "text-on-surface-variant"
                  }`}
                >
                  {option.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
