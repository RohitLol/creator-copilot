# Creator Copilot

> **Never make a video that's already been made.**

Creator Copilot helps content creators validate ideas *before* they spend hours
scripting and editing. Enter any topic — a brand, a person, a niche — and it
researches the live web, maps what everyone is already covering, and surfaces the
**content gaps**: the angles nobody is talking about yet.

It feels like Perplexity, but built specifically for creators.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TS](https://img.shields.io/badge/TypeScript-strict-blue)

---

## What it does

1. You type a topic and hit **Analyze**.
2. It fires a fan-out of angle-seeking searches at the **Anakin Universal Scraper**
   (overview, criticism, data/stats, comparisons, future, untold story), dedupes
   the results, and builds a research corpus from the live web.
3. **Gemini** analyzes that corpus to produce a structured **Content Gap Report**.
4. Progress streams live (NDJSON) so the loading experience feels alive.

### The report

- **Topic Overview**
- **Saturation Score** & **Opportunity Score** (animated radial gauges)
- **Verdict** — should you make this, and how?
- **Untapped Angles** ⭐ — the hero: specific, source-grounded ideas nobody's covering
- **Existing Content Angles** — the saturated territory to avoid or subvert
- **Interesting Facts** — surprising, source-cited
- **Viral Hooks** & **Suggested Titles** — one-click copy
- **Thumbnail Concepts** — visual idea + on-image text
- **Script Outline** — beats for the strongest untapped angle, with source citations
- **Sources Used** — every claim is backed by the live web

---

## Tech stack

- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript** (strict)
- **TailwindCSS v4** · custom dark design system · **lucide-react** icons
- **Zod** for a strict report contract
- **Anakin Universal Scraper** `POST /v1/search` for web research
- **Google Gemini** (`gemini-2.5-flash`) for analysis, with an automatic model
  **fallback chain** so an overloaded model never breaks the demo
- Streaming **NDJSON** route handler for live progress

---

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your keys
npm run dev                  # http://localhost:3000
```

### Environment variables (`.env.local`)

```bash
ANAKIN_API_KEY=ask_xxx                 # https://anakin.io/dashboard
ANAKIN_BASE_URL=https://api.anakin.io/v1

LLM_PROVIDER=gemini                    # gemini | anthropic | openai
LLM_API_KEY=your_llm_key
LLM_MODEL=gemini-2.5-flash
```

The LLM client is provider-agnostic — set `LLM_PROVIDER` to `anthropic` or
`openai` (with the matching key/model) and everything else works unchanged.

---

## Scripts

```bash
npm run dev        # dev server (Turbopack)
npm run build      # production build
npm run start      # serve the build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

---

## Architecture

```
src/
  app/
    api/analyze/route.ts   # orchestrates research -> analysis, streams NDJSON
    page.tsx               # single-page app: hero -> progress -> report
    layout.tsx, globals.css
  lib/
    anakin.ts              # Anakin Search client (retries, timeout)
    research.ts            # angle fan-out + dedupe + corpus building
    llm.ts                 # provider-agnostic LLM (Gemini + fallback chain)
    schema.ts              # Zod Report contract + stream event types
    analyze.ts             # prompt + JSON parse/repair + validation
    env.ts                 # validated env access
    useAnalyze.ts          # client hook that reads the NDJSON stream
  components/
    SearchHero, AnalyzeProgress, ReportView, ScoreMeter, ui
```

**Resilience built in:** the research fan-out tolerates partial query failure;
the LLM client retries transient errors and falls back across models; the report
is Zod-validated with one repair re-ask; and the API always streams a friendly
error event instead of hanging.

---

Research powered by the Anakin Universal Scraper · Analysis by Gemini.
