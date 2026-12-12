"use client";

import { useEffect, useState } from "react";

const TONES = {
  excellent: { ring: "#0b6b2e", ink: "text-primary" },
  strong: { ring: "#0b6b2e", ink: "text-primary" },
  okay: { ring: "#c79b00", ink: "text-[#8a6a00]" },
  low: { ring: "#b3261e", ink: "text-error" },
} as const;

function toneFor(score: number): keyof typeof TONES {
  if (score >= 85) return "excellent";
  if (score >= 70) return "strong";
  if (score >= 55) return "okay";
  return "low";
}

type ScoreRingProps = {
  score: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  label?: string;
};

export function ScoreRing({
  score,
  size = 132,
  strokeWidth = 9,
  className = "",
  label = "Lunchbox score",
}: ScoreRingProps) {
  const [filled, setFilled] = useState(false);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeScore = Math.min(100, Math.max(0, Math.round(score)));
  const tone = TONES[toneFor(safeScore)];

  useEffect(() => {
    const frame = requestAnimationFrame(() => setFilled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const offset = circumference - (circumference * (filled ? safeScore : 0)) / 100;

  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${safeScore} out of 100`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#ece6d5"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tone.ring}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-display tnum text-[2.55rem] font-semibold leading-none tracking-[-0.04em] ${tone.ink}`}
          style={{ fontSize: size * 0.32 }}
        >
          {safeScore}
        </span>
        <span className="mt-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
          {size < 130 ? "/ 100" : "out of 100"}
        </span>
      </div>
    </div>
  );
}
