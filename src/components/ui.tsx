"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function Card({
  children,
  className,
  accent,
}: {
  children: ReactNode;
  className?: string;
  accent?: "violet" | "cyan" | "emerald" | "amber" | "rose";
}) {
  const accentBorder = accent
    ? {
        violet: "before:from-violet/40",
        cyan: "before:from-cyan/40",
        emerald: "before:from-emerald/40",
        amber: "before:from-amber/40",
        rose: "before:from-rose/40",
      }[accent]
    : "";
  return (
    <div
      className={cn(
        "glass relative overflow-hidden rounded-2xl p-5 sm:p-6",
        accent &&
          `before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:to-transparent ${accentBorder}`,
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeading({
  icon,
  title,
  hint,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      {icon && <span className="text-muted">{icon}</span>}
      <h3 className="font-display text-lg font-600 tracking-tight text-foreground">
        {title}
      </h3>
      {hint && <span className="text-xs text-muted-2">{hint}</span>}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "violet" | "cyan" | "emerald" | "amber" | "rose";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-white/5 text-muted border-white/10",
    violet: "bg-violet/10 text-violet border-violet/20",
    cyan: "bg-cyan/10 text-cyan border-cyan/25",
    emerald: "bg-emerald/10 text-emerald border-emerald/25",
    amber: "bg-amber/10 text-amber border-amber/25",
    rose: "bg-rose/10 text-rose border-rose/25",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        });
      }}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-xs text-muted transition",
        "hover:border-white/20 hover:text-foreground active:scale-95",
        copied && "border-emerald/30 text-emerald",
      )}
      aria-label={`${label} to clipboard`}
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? "Copied" : label}
    </button>
  );
}
