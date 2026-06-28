"use client";

import { useRef } from "react";
import { AlertTriangle, RotateCcw, Globe, Compass } from "lucide-react";
import { useAnalyze } from "@/lib/useAnalyze";
import { SearchHero } from "@/components/SearchHero";
import { AnalyzeProgress } from "@/components/AnalyzeProgress";
import { ReportView } from "@/components/ReportView";

export default function Home() {
  const { state, analyze, reset } = useAnalyze();
  const resultsRef = useRef<HTMLDivElement>(null);

  const isHome = state.status === "idle";
  const isLoading = state.status === "loading";
  const hasReport = state.status === "done" && state.report;

  return (
    <main className="relative flex flex-1 flex-col">
      {/* top bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <button
          onClick={reset}
          className="flex items-center gap-2 text-sm font-600 tracking-tight transition hover:opacity-80"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet to-cyan">
            <Compass size={16} className="text-white" />
          </span>
          <span className="font-display">Creator Copilot</span>
        </button>
        <a
          href="https://anakin.io"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs text-muted-2 transition hover:text-muted"
        >
          <Globe size={14} />
          Built with Anakin
        </a>
      </header>

      {/* hero / search — centered on home, pinned to top otherwise */}
      <section
        className={
          isHome
            ? "mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 pb-24"
            : "mx-auto w-full max-w-5xl px-5 pt-2"
        }
      >
        <SearchHero onAnalyze={analyze} loading={isLoading} compact={!isHome} />
      </section>

      {/* results */}
      <section
        ref={resultsRef}
        className="mx-auto w-full max-w-5xl px-5 pb-24 pt-8"
      >
        {isLoading && (
          <AnalyzeProgress
            phase={state.phase}
            message={state.message}
            progress={state.progress}
            sourceCount={state.sourceCount}
            topic={state.topic}
          />
        )}

        {state.status === "error" && (
          <div className="mx-auto max-w-xl animate-fade-up">
            <div className="glass rounded-2xl border-rose/20 p-6 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose/10">
                <AlertTriangle size={20} className="text-rose" />
              </div>
              <h3 className="font-display text-lg font-600">
                Couldn&apos;t finish that analysis
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                {state.error}
              </p>
              <button
                onClick={() => analyze(state.topic)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2 text-sm font-600 transition hover:bg-white/10"
              >
                <RotateCcw size={15} />
                Try again
              </button>
            </div>
          </div>
        )}

        {hasReport && state.report && <ReportView report={state.report} />}
      </section>

      {isHome && (
        <footer className="mx-auto w-full max-w-5xl px-5 pb-8 text-center text-xs text-muted-2">
          Research powered by the Anakin Universal Scraper · Analysis by Gemini
        </footer>
      )}
    </main>
  );
}
