import { z } from "zod";

/**
 * The Content Gap Report — the single structured artifact the whole app produces.
 * This schema is the contract between the LLM, the API route, and the UI.
 * It is intentionally strict so the UI can render confidently.
 */

export const SourceSchema = z.object({
  title: z.string(),
  url: z.string(),
  // A one-line note on what this source contributes (optional; nice-to-have).
  note: z.string().optional().default(""),
});

export const UntappedAngleSchema = z.object({
  title: z.string(),
  // Why this angle is open / underserved.
  why: z.string(),
  // The concrete video idea a creator could make.
  idea: z.string(),
  // 1-5: how strong this opportunity is.
  potential: z.number().min(1).max(5),
});

export const ThumbnailConceptSchema = z.object({
  concept: z.string(),
  // Short text that would appear on the thumbnail.
  text: z.string(),
});

/**
 * A real video that already exists on YouTube for this topic. Populated
 * deterministically from the Anakin YouTube search (never invented by the LLM),
 * so URLs and thumbnails are always real.
 */
export const ExistingVideoSchema = z.object({
  title: z.string(),
  url: z.string(),
  thumbnail: z.string().default(""),
  channel: z.string().default(""),
  views: z.string().default(""),
});

export const ReportSchema = z.object({
  topic: z.string(),
  overview: z.string(),
  // Real videos already made on this topic (set server-side, not by the LLM).
  existingVideos: z.array(ExistingVideoSchema).default([]),
  // What everyone is already making — the saturated territory.
  existingAngles: z.array(z.string()).min(1),
  // 0-100. Higher = more saturated / crowded.
  saturationScore: z.number().min(0).max(100),
  // 0-100. Higher = more whitespace / opportunity.
  opportunityScore: z.number().min(0).max(100),
  // One-line verdict creators read first.
  verdict: z.string(),
  // THE hero feature.
  untappedAngles: z.array(UntappedAngleSchema).min(1),
  interestingFacts: z.array(z.string()).min(1),
  viralHooks: z.array(z.string()).min(1),
  suggestedTitles: z.array(z.string()).min(1),
  thumbnailConcepts: z.array(ThumbnailConceptSchema).min(1),
  scriptOutline: z.array(z.string()).min(1),
  sources: z.array(SourceSchema).default([]),
});

export type Source = z.infer<typeof SourceSchema>;
export type UntappedAngle = z.infer<typeof UntappedAngleSchema>;
export type ThumbnailConcept = z.infer<typeof ThumbnailConceptSchema>;
export type ExistingVideo = z.infer<typeof ExistingVideoSchema>;
export type Report = z.infer<typeof ReportSchema>;

/** Progress events streamed to the client over NDJSON. */
export type AnalyzeEvent =
  | { type: "status"; phase: AnalyzePhase; message: string; progress: number }
  | { type: "sources"; count: number }
  | { type: "videos"; count: number }
  | { type: "report"; report: Report }
  | { type: "error"; message: string };

export type AnalyzePhase =
  | "researching"
  | "reading"
  | "analyzing"
  | "finalizing"
  | "done";
