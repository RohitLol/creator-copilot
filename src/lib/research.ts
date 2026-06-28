import { anakinSearch, type AnakinResult } from "./anakin";
import type { ExistingVideo } from "./schema";

/**
 * Angle-seeking query templates. Instead of one search, we fan out across the
 * dimensions that reveal *saturation vs. whitespace*: what everyone covers
 * (overview/explainer), the friction (criticism/controversy), the comparisons,
 * the hard data, and the forward-looking takes. This breadth is what lets the
 * LLM distinguish crowded angles from untapped ones.
 */
function buildQueries(topic: string): string[] {
  const t = topic.trim();
  return [
    `${t} overview — what it is and why it matters`,
    `${t} criticism, controversy and problems`,
    `${t} surprising facts, statistics and data`,
    `${t} vs alternatives — comparisons and debates`,
    `${t} future, predictions and what's next`,
    `${t} behind the scenes, untold or lesser-known story`,
  ];
}

export interface ResearchCorpus {
  results: AnakinResult[];
  queryCount: number;
  failedQueries: number;
}

/** Normalize a URL for dedupe (strip protocol, trailing slash, www, hash). */
function dedupeKey(url: string): string {
  return url
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[#?].*$/, "")
    .replace(/\/$/, "")
    .toLowerCase();
}

/**
 * Runs the angle fan-out in parallel, tolerates partial failure, dedupes by URL,
 * and caps the corpus so the LLM prompt stays within a sensible size.
 */
export async function researchTopic(
  topic: string,
  { maxResults = 18, perQuery = 5 }: { maxResults?: number; perQuery?: number } = {},
): Promise<ResearchCorpus> {
  const queries = buildQueries(topic);

  const settled = await Promise.allSettled(
    queries.map((q) => anakinSearch(q, perQuery)),
  );

  const seen = new Set<string>();
  const merged: AnakinResult[] = [];
  let failedQueries = 0;

  for (const outcome of settled) {
    if (outcome.status === "rejected") {
      failedQueries++;
      continue;
    }
    for (const r of outcome.value) {
      const key = dedupeKey(r.url);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({
        ...r,
        // Trim very long snippets so the corpus stays balanced across sources.
        snippet: (r.snippet ?? "").slice(0, 1600),
      });
    }
  }

  return {
    results: merged.slice(0, maxResults),
    queryCount: queries.length,
    failedQueries,
  };
}

/** Extracts a YouTube video ID from a watch / youtu.be URL, or null. */
function youTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.slice(1).split("/")[0] || null;
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(?:embed|shorts|v)\/([^/?]+)/);
      if (m) return m[1];
    }
  } catch {
    /* ignore */
  }
  return null;
}

/** Best-effort "1.2M views" style extraction from a snippet, else "". */
function parseViews(snippet: string): string {
  const m = (snippet || "").match(/([\d.,]+\s?[KMB]?)\s+views/i);
  return m ? `${m[1].trim()} views` : "";
}

/**
 * Finds the REAL videos already made on this topic via a YouTube-targeted Anakin
 * search. Returns deterministic, real video cards (title + url + thumbnail) — the
 * LLM never invents these, so links and thumbnails are always genuine. This is the
 * evidence that grounds the saturation score and the "what's already been made".
 */
export async function findExistingVideos(
  topic: string,
  { limit = 10, max = 8 }: { limit?: number; max?: number } = {},
): Promise<ExistingVideo[]> {
  let results: AnakinResult[] = [];
  try {
    results = await anakinSearch(`best YouTube videos about ${topic.trim()}`, limit);
  } catch {
    return [];
  }

  const seen = new Set<string>();
  const videos: ExistingVideo[] = [];
  for (const r of results) {
    const id = youTubeId(r.url);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    videos.push({
      title: (r.title || "").replace(/\s+/g, " ").trim(),
      url: `https://www.youtube.com/watch?v=${id}`,
      thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
      channel: "",
      views: parseViews(r.snippet || ""),
    });
    if (videos.length >= max) break;
  }
  return videos;
}

/** Renders the real existing videos as evidence for the LLM prompt. */
export function videosToPrompt(videos: ExistingVideo[]): string {
  if (videos.length === 0) return "(no clear existing videos found)";
  return videos
    .map((v, i) => `[V${i + 1}] ${v.title}${v.views ? ` — ${v.views}` : ""}`)
    .join("\n");
}

/** Renders the corpus into a compact, numbered block for the LLM prompt. */
export function corpusToPrompt(results: AnakinResult[]): string {
  return results
    .map((r, i) => {
      const date = r.date ? ` (${r.date})` : "";
      return `[${i + 1}] ${r.title}${date}\nURL: ${r.url}\n${r.snippet}`;
    })
    .join("\n\n---\n\n");
}
