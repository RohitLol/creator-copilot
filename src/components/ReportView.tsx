"use client";

import {
  Telescope,
  Layers,
  Flame,
  Sparkles,
  Type,
  Image as ImageIcon,
  ListOrdered,
  Link2,
  Quote,
  Lightbulb,
  ArrowUpRight,
  Play,
  Film,
} from "lucide-react";
import type { Report } from "@/lib/schema";
import { Badge, Card, CopyButton, SectionHeading, cn } from "./ui";
import { ScoreMeter } from "./ScoreMeter";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Only allow http(s) links to be rendered. Guards against javascript:/data:
 * URLs sneaking in from the external search API (defense-in-depth XSS).
 */
function safeUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? url : "#";
  } catch {
    return "#";
  }
}

function PotentialDots({ value }: { value: number }) {
  const v = Math.max(1, Math.min(5, Math.round(value)));
  return (
    <span className="flex items-center gap-0.5" aria-label={`Potential ${v} of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            i < v ? "bg-violet" : "bg-white/12",
          )}
        />
      ))}
    </span>
  );
}

export function ReportView({ report }: { report: Report }) {
  return (
    <div className="space-y-5">
      {/* ---------- Verdict + scores ---------- */}
      <Card className="animate-fade-up" accent="violet">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <Badge tone="violet">Content Gap Report</Badge>
            <h2 className="mt-3 font-display text-3xl font-700 tracking-tight">
              {report.topic}
            </h2>
            <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted">
              {report.verdict}
            </p>
          </div>
          <div className="flex flex-wrap gap-6 sm:gap-8">
            <ScoreMeter
              kind="saturation"
              value={report.saturationScore}
              label="Saturation"
              caption="How crowded the obvious angles already are."
            />
            <ScoreMeter
              kind="opportunity"
              value={report.opportunityScore}
              label="Opportunity"
              caption="How much fresh whitespace is left to claim."
            />
          </div>
        </div>
      </Card>

      {/* ---------- Overview ---------- */}
      <Card className="animate-fade-up">
        <SectionHeading
          icon={<Lightbulb size={17} />}
          title="Topic Overview"
        />
        <p className="text-[15px] leading-relaxed text-muted">
          {report.overview}
        </p>
      </Card>

      {/* ---------- Videos already made (the proof) ---------- */}
      {report.existingVideos.length > 0 && (
        <Card className="animate-fade-up" accent="rose">
          <SectionHeading
            icon={<Film size={17} className="text-rose" />}
            title="Videos Already Made"
            hint={`${report.existingVideos.length} already on YouTube — this is your competition`}
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {report.existingVideos.map((v, i) => (
              <a
                key={i}
                href={safeUrl(v.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="group overflow-hidden rounded-xl border border-white/8 bg-white/[0.02] transition hover:border-rose/30"
              >
                <div className="relative aspect-video overflow-hidden bg-surface-2">
                  {v.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={v.thumbnail}
                      alt=""
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : null}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition group-hover:opacity-100">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose/90">
                      <Play size={16} className="ml-0.5 text-white" fill="white" />
                    </span>
                  </span>
                  {v.views && (
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      {v.views}
                    </span>
                  )}
                </div>
                <p className="line-clamp-2 px-3 py-2.5 text-sm leading-snug text-foreground/90">
                  {v.title}
                </p>
              </a>
            ))}
          </div>
        </Card>
      )}

      {/* ---------- Untapped angles (HERO) ---------- */}
      <Card className="animate-fade-up" accent="cyan">
        <SectionHeading
          icon={<Telescope size={17} className="text-cyan" />}
          title="Untapped Angles"
          hint="what nobody is covering"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {report.untappedAngles.map((angle, i) => (
            <div
              key={i}
              className="group rounded-xl border border-white/8 bg-gradient-to-b from-white/[0.04] to-transparent p-4 transition hover:border-cyan/30"
            >
              <div className="flex items-start justify-between gap-3">
                <h4 className="font-display text-[15px] font-600 leading-snug text-foreground">
                  {angle.title}
                </h4>
                <PotentialDots value={angle.potential} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {angle.why}
              </p>
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-cyan/[0.06] px-3 py-2">
                <Sparkles size={14} className="mt-0.5 shrink-0 text-cyan" />
                <p className="text-sm text-foreground/90">{angle.idea}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ---------- Existing angles ---------- */}
      <Card className="animate-fade-up">
        <SectionHeading
          icon={<Layers size={17} />}
          title="Existing Content Angles"
          hint="already saturated — avoid or subvert"
        />
        <div className="flex flex-wrap gap-2">
          {report.existingAngles.map((a, i) => (
            <span
              key={i}
              className="rounded-lg border border-white/8 bg-white/[0.03] px-3 py-1.5 text-sm text-muted"
            >
              {a}
            </span>
          ))}
        </div>
      </Card>

      {/* ---------- Hooks + Titles ---------- */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="animate-fade-up" accent="rose">
          <SectionHeading
            icon={<Flame size={17} className="text-rose" />}
            title="Viral Hooks"
            hint="stop the scroll"
          />
          <ul className="space-y-2.5">
            {report.viralHooks.map((hook, i) => (
              <li
                key={i}
                className="flex items-start justify-between gap-3 rounded-lg border border-white/6 bg-white/[0.02] px-3 py-2.5"
              >
                <span className="flex items-start gap-2 text-sm leading-snug text-foreground/90">
                  <Quote size={14} className="mt-0.5 shrink-0 text-rose/70" />
                  {hook}
                </span>
                <CopyButton text={hook} />
              </li>
            ))}
          </ul>
        </Card>

        <Card className="animate-fade-up" accent="amber">
          <SectionHeading
            icon={<Type size={17} className="text-amber" />}
            title="Suggested Titles"
            hint="click-worthy, not clickbait"
          />
          <ul className="space-y-2.5">
            {report.suggestedTitles.map((title, i) => (
              <li
                key={i}
                className="flex items-start justify-between gap-3 rounded-lg border border-white/6 bg-white/[0.02] px-3 py-2.5"
              >
                <span className="text-sm leading-snug text-foreground/90">
                  {title}
                </span>
                <CopyButton text={title} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* ---------- Facts ---------- */}
      <Card className="animate-fade-up">
        <SectionHeading
          icon={<Lightbulb size={17} className="text-emerald" />}
          title="Interesting Facts"
          hint="source-grounded, surprising"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {report.interestingFacts.map((fact, i) => (
            <div
              key={i}
              className="flex gap-3 rounded-xl border border-white/6 bg-white/[0.02] p-3.5"
            >
              <span className="font-display text-sm font-700 text-emerald/80">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="text-sm leading-relaxed text-muted">{fact}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* ---------- Thumbnails ---------- */}
      <Card className="animate-fade-up">
        <SectionHeading
          icon={<ImageIcon size={17} className="text-violet" />}
          title="Thumbnail Concepts"
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {report.thumbnailConcepts.map((t, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-white/8"
            >
              <div className="relative flex aspect-video items-center justify-center bg-gradient-to-br from-violet/25 via-surface-2 to-cyan/20 p-4">
                <span className="text-center font-display text-lg font-700 uppercase leading-tight tracking-tight text-white drop-shadow">
                  {t.text}
                </span>
              </div>
              <p className="bg-white/[0.02] px-3 py-2.5 text-xs leading-snug text-muted">
                {t.concept}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* ---------- Script outline ---------- */}
      <Card className="animate-fade-up" accent="emerald">
        <SectionHeading
          icon={<ListOrdered size={17} className="text-emerald" />}
          title="Script Outline"
          hint="for the strongest untapped angle"
        />
        <ol className="space-y-2.5">
          {report.scriptOutline.map((beat, i) => (
            <li key={i} className="flex gap-3.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-emerald/30 bg-emerald/10 text-xs font-600 text-emerald">
                {i + 1}
              </span>
              <p className="pt-0.5 text-sm leading-relaxed text-foreground/90">
                {beat}
              </p>
            </li>
          ))}
        </ol>
      </Card>

      {/* ---------- Sources ---------- */}
      <Card className="animate-fade-up">
        <SectionHeading
          icon={<Link2 size={17} />}
          title="Sources Used"
          hint={`${report.sources.length} from the live web`}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          {report.sources.map((s, i) => (
            <a
              key={i}
              href={safeUrl(s.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.02] px-3 py-2.5 transition hover:border-violet/30 hover:bg-white/[0.04]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://www.google.com/s2/favicons?domain=${hostOf(s.url)}&sz=64`}
                alt=""
                width={18}
                height={18}
                className="shrink-0 rounded"
                loading="lazy"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-foreground/90">
                  {s.title}
                </span>
                <span className="block truncate text-xs text-muted-2">
                  {hostOf(s.url)}
                </span>
              </span>
              <ArrowUpRight
                size={15}
                className="shrink-0 text-muted-2 transition group-hover:text-violet"
              />
            </a>
          ))}
        </div>
      </Card>
    </div>
  );
}
