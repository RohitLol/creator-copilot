"use client";

import { useEffect, useState } from "react";

interface ScoreMeterProps {
  value: number; // 0-100
  label: string;
  caption: string;
  /** "opportunity" = higher is better/green; "saturation" = higher is hotter/red */
  kind: "opportunity" | "saturation";
}

export function ScoreMeter({ value, label, caption, kind }: ScoreMeterProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const [shown, setShown] = useState(0);

  // Animate the number + arc on mount.
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(eased * clamped));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [clamped]);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (shown / 100) * circumference;

  const color =
    kind === "opportunity"
      ? clamped >= 66
        ? "var(--emerald)"
        : clamped >= 40
          ? "var(--cyan)"
          : "var(--amber)"
      : clamped >= 66
        ? "var(--rose)"
        : clamped >= 40
          ? "var(--amber)"
          : "var(--emerald)";

  const gradId = `grad-${kind}`;

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-32 w-32 shrink-0">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={color} />
              <stop offset="100%" stopColor={color} stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="10"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ filter: `drop-shadow(0 0 6px ${color}66)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-display text-3xl font-700 tabular-nums"
            style={{ color }}
          >
            {shown}
          </span>
          <span className="text-[10px] uppercase tracking-widest text-muted-2">
            / 100
          </span>
        </div>
      </div>
      <div>
        <div className="font-display text-base font-600 text-foreground">
          {label}
        </div>
        <p className="mt-1 max-w-[18ch] text-sm leading-snug text-muted">
          {caption}
        </p>
      </div>
    </div>
  );
}
