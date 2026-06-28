"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Sparkles, Search } from "lucide-react";
import { cn } from "./ui";

const EXAMPLES = [
  "MrBeast",
  "AI Agents",
  "Duolingo",
  "OpenAI",
  "Personal Branding",
  "Netflix",
];

export function SearchHero({
  onAnalyze,
  loading,
  compact,
}: {
  onAnalyze: (topic: string) => void;
  loading: boolean;
  compact?: boolean;
}) {
  const [value, setValue] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!loading && value.trim()) onAnalyze(value.trim());
  };

  return (
    <div className={cn("w-full", compact ? "" : "pt-2")}>
      {!compact && (
        <div className="mb-8 text-center animate-fade-up">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-muted">
            <Sparkles size={13} className="text-violet" />
            Powered by live web research + AI gap analysis
          </div>
          <h1 className="font-display text-4xl font-700 leading-[1.05] tracking-tight sm:text-6xl">
            <span className="text-gradient">Never make a video</span>
            <br />
            that&apos;s already been made.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-balance text-base text-muted sm:text-lg">
            Enter any topic. Creator Copilot scans the web, maps what everyone&apos;s
            already covering, and hands you the angles{" "}
            <span className="text-foreground">nobody is talking about.</span>
          </p>
        </div>
      )}

      <form onSubmit={submit} className="mx-auto max-w-2xl animate-fade-up">
        <div className="glow-ring flex items-center gap-2 rounded-2xl bg-surface/80 p-2 shadow-2xl shadow-black/40">
          <Search size={20} className="ml-3 shrink-0 text-muted-2" />
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            disabled={loading}
            placeholder="Enter a topic, brand, or niche…"
            className="w-full bg-transparent px-1 py-3 text-base text-foreground outline-none placeholder:text-muted-2 disabled:opacity-60 sm:text-lg"
            autoFocus
            spellCheck={false}
            maxLength={120}
          />
          <button
            type="submit"
            disabled={loading || !value.trim()}
            className={cn(
              "group flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-600 transition",
              "bg-gradient-to-r from-violet to-indigo text-white",
              "hover:brightness-110 active:scale-[0.98]",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            {loading ? "Analyzing…" : "Analyze"}
            {!loading && (
              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-0.5"
              />
            )}
          </button>
        </div>
      </form>

      {!compact && (
        <div className="mx-auto mt-5 flex max-w-2xl flex-wrap items-center justify-center gap-2 animate-fade-up">
          <span className="text-xs text-muted-2">Try:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              disabled={loading}
              onClick={() => {
                setValue(ex);
                onAnalyze(ex);
              }}
              className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-muted transition hover:border-violet/40 hover:text-foreground disabled:opacity-50"
            >
              {ex}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
