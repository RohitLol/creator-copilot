"use client";

import { Globe, BookOpen, Telescope, Sparkles, Check, Loader2 } from "lucide-react";
import type { AnalyzePhase } from "@/lib/schema";
import { cn } from "./ui";

const STEPS: { phase: AnalyzePhase; label: string; icon: typeof Globe }[] = [
  { phase: "researching", label: "Scanning the web", icon: Globe },
  { phase: "reading", label: "Reading sources", icon: BookOpen },
  { phase: "analyzing", label: "Finding the gaps", icon: Telescope },
  { phase: "finalizing", label: "Packaging opportunities", icon: Sparkles },
];

const ORDER: AnalyzePhase[] = [
  "researching",
  "reading",
  "analyzing",
  "finalizing",
  "done",
];

export function AnalyzeProgress({
  phase,
  message,
  progress,
  sourceCount,
  topic,
}: {
  phase: AnalyzePhase | null;
  message: string;
  progress: number;
  sourceCount: number;
  topic: string;
}) {
  const currentIdx = phase ? ORDER.indexOf(phase) : 0;

  return (
    <div className="mx-auto max-w-2xl animate-fade-up">
      <div className="glass rounded-2xl p-6 sm:p-8">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs uppercase tracking-widest text-muted-2">
            Researching
          </span>
          {sourceCount > 0 && (
            <span className="text-xs text-cyan">
              {sourceCount} sources found
            </span>
          )}
        </div>
        <h2 className="font-display text-2xl font-600 tracking-tight">
          {topic}
        </h2>

        {/* progress bar */}
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet via-indigo to-cyan transition-all duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* steps */}
        <div className="mt-6 space-y-3">
          {STEPS.map((step, i) => {
            const stepIdx = ORDER.indexOf(step.phase);
            const isDone = currentIdx > stepIdx;
            const isActive = currentIdx === stepIdx;
            const Icon = step.icon;
            return (
              <div
                key={step.phase}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-all duration-300",
                  isActive
                    ? "border-violet/30 bg-violet/[0.07]"
                    : isDone
                      ? "border-emerald/20 bg-emerald/[0.04]"
                      : "border-transparent opacity-45",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                    isActive
                      ? "bg-violet/15 text-violet"
                      : isDone
                        ? "bg-emerald/15 text-emerald"
                        : "bg-white/5 text-muted-2",
                  )}
                >
                  {isDone ? (
                    <Check size={15} />
                  ) : isActive ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Icon size={15} />
                  )}
                </span>
                <span
                  className={cn(
                    "text-sm",
                    isActive
                      ? "text-foreground"
                      : isDone
                        ? "text-muted"
                        : "text-muted-2",
                  )}
                >
                  {isActive && message ? message : step.label}
                </span>
                {i === STEPS.length - 1 && isActive && (
                  <span className="ml-auto text-xs text-muted-2 animate-pulse-soft">
                    almost there…
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted-2">
        Reading the real web takes a few seconds — we&apos;d rather be right than fast.
      </p>
    </div>
  );
}
