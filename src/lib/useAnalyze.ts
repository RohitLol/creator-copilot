"use client";

import { useCallback, useRef, useState } from "react";
import type { AnalyzeEvent, AnalyzePhase, Report } from "./schema";

export interface AnalyzeState {
  status: "idle" | "loading" | "done" | "error";
  phase: AnalyzePhase | null;
  message: string;
  progress: number;
  sourceCount: number;
  videoCount: number;
  report: Report | null;
  error: string | null;
  topic: string;
}

const initialState: AnalyzeState = {
  status: "idle",
  phase: null,
  message: "",
  progress: 0,
  sourceCount: 0,
  videoCount: 0,
  report: null,
  error: null,
  topic: "",
};

/**
 * Drives the /api/analyze NDJSON stream and exposes live progress + final report.
 * Parses newline-delimited JSON events as they arrive so the UI feels alive.
 */
export function useAnalyze() {
  const [state, setState] = useState<AnalyzeState>(initialState);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState(initialState);
  }, []);

  const analyze = useCallback(async (topic: string) => {
    const trimmed = topic.trim();
    if (!trimmed) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState({
      ...initialState,
      status: "loading",
      topic: trimmed,
      phase: "researching",
      message: "Warming up the research engine…",
      progress: 5,
    });

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: trimmed }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          (data as { error?: string }).error ||
            `Request failed (${res.status})`,
        );
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line) continue;
          handleEvent(JSON.parse(line) as AnalyzeEvent, setState);
        }
      }
      // Flush any trailing event.
      const tail = buffer.trim();
      if (tail) handleEvent(JSON.parse(tail) as AnalyzeEvent, setState);

      setState((s) =>
        s.status === "error"
          ? s
          : s.report
            ? { ...s, status: "done", progress: 100 }
            : {
                ...s,
                status: "error",
                error: s.error ?? "No report was produced.",
              },
      );
    } catch (err) {
      if (controller.signal.aborted) return;
      setState((s) => ({
        ...s,
        status: "error",
        error: err instanceof Error ? err.message : "Unexpected error",
      }));
    }
  }, []);

  return { state, analyze, reset };
}

function handleEvent(
  event: AnalyzeEvent,
  setState: React.Dispatch<React.SetStateAction<AnalyzeState>>,
) {
  switch (event.type) {
    case "status":
      setState((s) => ({
        ...s,
        phase: event.phase,
        message: event.message,
        progress: Math.max(s.progress, event.progress),
      }));
      break;
    case "sources":
      setState((s) => ({ ...s, sourceCount: event.count }));
      break;
    case "videos":
      setState((s) => ({ ...s, videoCount: event.count }));
      break;
    case "report":
      setState((s) => ({ ...s, report: event.report }));
      break;
    case "error":
      setState((s) => ({ ...s, status: "error", error: event.message }));
      break;
  }
}
