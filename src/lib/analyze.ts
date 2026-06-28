import { llmComplete } from "./llm";
import { corpusToPrompt, videosToPrompt } from "./research";
import type { AnakinResult } from "./anakin";
import { ReportSchema, type ExistingVideo, type Report } from "./schema";

const SYSTEM_PROMPT = `You are Creator Copilot — a sharp content strategist for YouTubers and short-form creators.

Your single most important job: find the CONTENT GAP. Given real web research about a topic, you determine what EVERYONE is already making (saturated angles) and, crucially, what almost NOBODY is making yet but viewers would love (untapped angles).

You are given the ACTUAL videos already made on YouTube for this topic. Treat them
as ground truth for what already exists. Your judgments must be consistent with them.

Principles:
- Be specific and concrete. "AI Agents explained" is generic; "Why most AI agent demos quietly fail in production — and the 3 patterns that actually ship" is a gap.
- Untapped angles must be genuinely underserved: they must NOT already be covered by the listed existing videos, and must be backed by signals in the research. Never invent fake statistics.
- GROUND the scores in the real video landscape. Saturation score (0-100): how crowded this topic already is — driven by how many existing videos there are and how much their angles overlap (many videos hitting the same obvious angles = high saturation). Opportunity score (0-100): how much fertile whitespace remains given what's already been made. They are NOT required to sum to 100.
- existingAngles should summarize the angles those real videos already cover.
- Hooks are first lines that stop the scroll. Titles are click-worthy but not clickbait-dishonest. Thumbnails are visual concepts with punchy on-image text.
- Ground everything in the provided sources. Cite real source titles/URLs in "sources".
- Write with energy and clarity. No corporate filler.

Return ONLY a JSON object matching this exact TypeScript type (no markdown, no commentary):

{
  "topic": string,
  "overview": string,                  // 2-3 punchy sentences framing the topic for a creator
  "existingAngles": string[],          // 4-7 angles that are already saturated
  "saturationScore": number,           // 0-100
  "opportunityScore": number,          // 0-100
  "verdict": string,                   // one bold sentence: should a creator make this, and how?
  "untappedAngles": [                  // 4-6 items — the hero of the report
    { "title": string, "why": string, "idea": string, "potential": number }  // potential 1-5
  ],
  "interestingFacts": string[],        // 4-6 genuinely surprising, source-grounded facts
  "viralHooks": string[],              // 5-7 scroll-stopping opening lines
  "suggestedTitles": string[],         // 5-7 strong video titles
  "thumbnailConcepts": [               // 3-5 items
    { "concept": string, "text": string }   // text = words ON the thumbnail (short)
  ],
  "scriptOutline": string[],           // 5-9 beats for a strong video on the best untapped angle
  "sources": [ { "title": string, "url": string, "note": string } ]  // 4-8 of the most useful sources
}`;

function buildUserPrompt(
  topic: string,
  results: AnakinResult[],
  videos: ExistingVideo[],
): string {
  const corpus = corpusToPrompt(results);
  return `TOPIC: ${topic}

=== VIDEOS ALREADY MADE ON YOUTUBE (${videos.length}) ===
These are the real videos that already exist for this topic. This is your evidence
for what has already been made — anchor the saturation score and the existing angles
to this list, and make sure your untapped angles are NOT already covered here.

${videosToPrompt(videos)}

=== LIVE WEB RESEARCH (${results.length} sources) ===

${corpus}

=== END ===

Now produce the JSON report. Prioritize the "untappedAngles" — make them specific, surprising, and clearly distinct from both "existingAngles" and the videos already made. Use only sources that actually appear above.`;
}

/** Best-effort extraction of a JSON object from a model response. */
function extractJson(text: string): string {
  let t = text.trim();
  // Strip code fences if present.
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  // Slice to the outermost braces.
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    t = t.slice(first, last + 1);
  }
  return t;
}

/**
 * Runs the LLM analysis over the research corpus and returns a validated Report.
 * Falls back to one stricter re-ask if the first parse/validation fails.
 */
export async function analyzeTopic(
  topic: string,
  results: AnakinResult[],
  videos: ExistingVideo[] = [],
): Promise<Report> {
  const user = buildUserPrompt(topic, results, videos);

  const raw = await llmComplete({
    system: SYSTEM_PROMPT,
    user,
    json: true,
    temperature: 0.75,
    maxOutputTokens: 8192,
  });

  const parsed = tryParse(raw);
  if (parsed.success) return normalize(parsed.report, topic, results, videos);

  // One repair attempt: feed back the broken output and demand valid JSON.
  const repaired = await llmComplete({
    system: SYSTEM_PROMPT,
    user: `${user}\n\nYour previous response could not be parsed/validated (${parsed.error}). Return ONLY a corrected, complete JSON object that matches the schema exactly.`,
    json: true,
    temperature: 0.4,
    maxOutputTokens: 8192,
  });

  const reparsed = tryParse(repaired);
  if (reparsed.success) return normalize(reparsed.report, topic, results, videos);

  throw new Error(`Analysis failed to produce valid report: ${reparsed.error}`);
}

type ParseResult =
  | { success: true; report: Report }
  | { success: false; error: string };

function tryParse(raw: string): ParseResult {
  let obj: unknown;
  try {
    obj = JSON.parse(extractJson(raw));
  } catch (e) {
    return { success: false, error: `JSON parse error: ${(e as Error).message}` };
  }
  const result = ReportSchema.safeParse(obj);
  if (!result.success) {
    return {
      success: false,
      error: result.error.issues
        .slice(0, 4)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    };
  }
  return { success: true, report: result.data };
}

/**
 * Guarantees the topic is set and that the sources list is non-empty by
 * backfilling from the real research corpus when the model under-cites.
 */
function normalize(
  report: Report,
  topic: string,
  results: AnakinResult[],
  videos: ExistingVideo[],
): Report {
  const sources =
    report.sources.length > 0
      ? report.sources
      : results.slice(0, 6).map((r) => ({ title: r.title, url: r.url, note: "" }));
  // existingVideos are always the real, deterministic list — never the LLM's.
  return { ...report, topic: report.topic || topic, sources, existingVideos: videos };
}
