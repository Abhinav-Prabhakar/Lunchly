"use client";

import { useState } from "react";
import { Icon, type IconName } from "./Icon";

type ConfirmActionProps = {
  label: string;
  confirmLabel: string;
  onConfirm: () => Promise<unknown> | unknown;
  icon?: IconName;
  className?: string;
};

export function ConfirmAction({
  label,
  confirmLabel,
  onConfirm,
  icon = "trash",
  className = "",
}: ConfirmActionProps) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run() {
    if (!armed) {
      setArmed(true);
      setFailed(false);
      window.setTimeout(
        () => setArmed((current) => (current ? false : current)),
        3500,
      );
      return;
    }

    setBusy(true);
    try {
      await onConfirm();
      setArmed(false);
    } catch {
      setFailed(true);
      setArmed(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void run()}
      disabled={busy}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
        armed
          ? "bg-error text-on-error"
          : "text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
      } ${className}`}
    >
      <Icon
        name={busy ? "refresh" : icon}
        size={14}
        className={busy ? "animate-spin" : ""}
      />
      {busy ? "Working…" : armed ? confirmLabel : failed ? "Failed — try again" : label}
    </button>
  );
}
