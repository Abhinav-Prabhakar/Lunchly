"use client";

import Link from "next/link";
import { useRef, useState, type DragEvent } from "react";
import { ApiError, analyzePhoto, compressImage } from "../lib/api";
import { newScanId } from "../lib/db";
import { GUEST_PROFILE } from "../lib/guest";
import { DEMO_IMAGE } from "../lib/sample";
import type { Profile, Scan } from "../lib/types";
import { Icon } from "./Icon";

type Phase = "idle" | "working" | "error";

type Failure = {
  message: string;
  code: string;
};

function failureFrom(cause: unknown): Failure {
  if (cause instanceof ApiError) {
    return { message: cause.message, code: cause.code };
  }
  if (cause instanceof Error) {
    return { message: cause.message, code: "unknown" };
  }
  return {
    message: "Something went wrong on the way to the kitchen. Try again.",
    code: "unknown",
  };
}

type ScannerCardProps = {
  profile: Profile | null;
  onResult: (scan: Scan) => Promise<void> | void;
  onSample: () => Promise<void> | void;
  sampleBusy?: boolean;
};

export function ScannerCard({
  profile,
  onResult,
  onSample,
  sampleBusy = false,
}: ScannerCardProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [dragging, setDragging] = useState(false);
  const [lastFile, setLastFile] = useState<File | null>(null);

  async function runFile(file: File) {
    setPhase("working");
    setFailure(null);
    setLastFile(file);

    try {
      const image = await compressImage(file);
      setPreview(image.dataUrl);

      const result = await analyzePhoto(
        image.dataUrl,
        profile ?? GUEST_PROFILE,
      );

      const scan: Scan = {
        id: newScanId(),
        createdAt: new Date().toISOString(),
        image: image.dataUrl,
        foods: result.foods,
        score: result.score,
        verdict: result.verdict,
        tip: result.tip,
        summary: result.summary,
        leftovers: result.leftovers,
        allergyWarnings: result.allergyWarnings,
        cameHome: null,
      };

      await onResult(scan);
      setPhase("idle");
      setPreview(null);
      setLastFile(null);
    } catch (cause) {
      setFailure(failureFrom(cause));
      setPhase("error");
    }
  }

  function onInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void runFile(file);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void runFile(file);
  }

  function dismiss() {
    setPhase("idle");
    setFailure(null);
    setPreview(null);
  }

  if (phase === "working") {
    return (
      <div className="card animate-fade p-4 sm:p-5" aria-live="polite">
        <div className="flex items-center gap-4">
          <div className="relative h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-2xl border border-line bg-surface-container">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-primary">
                <Icon name="lunchbox" size={26} />
              </div>
            )}
            <div className="absolute inset-0 bg-primary/20" />
            <div className="scanline" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="eyebrow flex items-center gap-2 text-primary">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
              Reading the box
            </p>
            <p className="mt-1.5 font-display text-xl leading-tight tracking-[-0.02em]">
              Finding the food…
            </p>
            <div className="mt-2.5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface-container-high">
              <div className="shimmer h-full w-2/5 rounded-full" />
            </div>
            <p className="mt-2 text-xs text-on-surface-variant">
              Usually 5–10 seconds. The photo is sent once for analysis and
              never posted.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "error" && failure) {
    const notConfigured =
      failure.code === "not_configured" || failure.code === "unavailable";

    return (
      <div
        className="card animate-fade border-error/25 p-4 sm:p-5"
        role="alert"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-error-container text-on-error-container">
            <Icon name="alert" size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">
              {notConfigured ? "Live scanning is off" : "The check didn't finish"}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-on-surface-variant">
              {failure.message}
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss"
            className="self-start rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container"
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 sm:pl-14">
          <button
            type="button"
            onClick={() => void onSample()}
            disabled={sampleBusy}
            className="btn btn-primary disabled:opacity-70"
          >
            <Icon
              name={sampleBusy ? "refresh" : "sparkles"}
              size={17}
              className={sampleBusy ? "animate-spin" : ""}
            />
            Try the sample lunch
          </button>
          {!notConfigured && (
            <button
              type="button"
              onClick={() => {
                if (lastFile) void runFile(lastFile);
                else libraryRef.current?.click();
              }}
              className="btn btn-ghost"
            >
              <Icon name="refresh" size={16} />
              {lastFile ? "Try again" : "Choose a photo"}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`card animate-fade p-4 transition-colors sm:p-5 ${
        dragging
          ? "border-primary bg-primary-container/25"
          : "hover:border-line-strong"
      }`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={onInputChange}
        tabIndex={-1}
      />
      <input
        ref={libraryRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={onInputChange}
        tabIndex={-1}
      />

      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
        <div className="relative hidden shrink-0 sm:block">
          <div className="h-[5.6rem] w-[7.2rem] -rotate-3 overflow-hidden rounded-2xl border-4 border-white bg-surface-container shadow-[0_12px_26px_-14px_rgb(32_37_28_/_0.55)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={DEMO_IMAGE}
              alt="An example lunchbox"
              className="h-full w-full object-cover"
            />
          </div>
          <span className="absolute -right-3 -top-3 grid h-10 w-10 rotate-6 place-items-center rounded-full border-2 border-white bg-secondary-container font-display text-base font-semibold text-on-secondary-container shadow-sm">
            82
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="eyebrow flex items-center gap-1.5">
            <Icon name="sparkles" size={13} className="text-primary" />
            The ten-second check
          </p>
          <h2 className="mt-1.5 font-display text-[1.55rem] leading-[1.05] tracking-[-0.025em] sm:text-[1.7rem]">
            What&apos;s in today&apos;s box?
          </h2>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-on-surface-variant">
            Drop a photo or take one at the table. No profile needed to try it.
          </p>
          {!profile && (
            <p className="mt-2 text-xs text-on-surface-variant">
              Add your child in{" "}
              <Link
                href="/profile"
                className="font-semibold text-primary underline decoration-primary/30 underline-offset-2"
              >
                Profile
              </Link>{" "}
              for allergy checks.
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-2">
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="btn btn-primary whitespace-nowrap"
            >
              <Icon name="camera" size={17} />
              Take photo
            </button>
            <button
              type="button"
              onClick={() => libraryRef.current?.click()}
              className="btn btn-ghost whitespace-nowrap"
            >
              <Icon name="upload" size={16} />
              Upload
            </button>
          </div>
          <button
            type="button"
            onClick={() => void onSample()}
            disabled={sampleBusy}
            className="group inline-flex items-center justify-center gap-1.5 py-1 text-xs font-semibold text-on-surface-variant transition-colors hover:text-primary disabled:opacity-60"
          >
            {sampleBusy ? "Opening the sample…" : "No lunchbox handy? Try the sample"}
            <Icon
              name={sampleBusy ? "refresh" : "arrow-right"}
              size={13}
              className={
                sampleBusy
                  ? "animate-spin"
                  : "transition-transform group-hover:translate-x-0.5"
              }
            />
          </button>
        </div>
      </div>
    </div>
  );
}
