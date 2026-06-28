import { researchTopic, findExistingVideos } from "@/lib/research";
import { analyzeTopic } from "@/lib/analyze";
import type { AnalyzeEvent } from "@/lib/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_TOPIC_LEN = 120;

/** Turn raw client/provider errors into something a creator can act on. */
function humanizeError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/\b503\b|overloaded|UNAVAILABLE|high demand/i.test(msg)) {
    return "The AI model is briefly overloaded. Give it a few seconds and try again.";
  }
  if (/\b429\b|rate.?limit/i.test(msg)) {
    return "We're hitting rate limits right now. Wait a moment and try again.";
  }
  if (/abort|timeout|timed out/i.test(msg)) {
    return "That took too long to come back. Try again — it's usually faster.";
  }
  if (/valid report|parse|schema/i.test(msg)) {
    return "The analysis came back malformed. Try again, or tweak the topic.";
  }
  return "Something went wrong while analyzing this topic. Please try again.";
}

/**
 * POST /api/analyze  { topic: string }
 * Streams NDJSON `AnalyzeEvent`s: status updates, a sources count, then the final
 * report (or an error event). Streaming powers the "alive" loading experience.
 */
export async function POST(request: Request) {
  let topic = "";
  try {
    const body = (await request.json()) as { topic?: unknown };
    topic = typeof body.topic === "string" ? body.topic.trim() : "";
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!topic) {
    return Response.json({ error: "A topic is required." }, { status: 400 });
  }
  if (topic.length > MAX_TOPIC_LEN) {
    topic = topic.slice(0, MAX_TOPIC_LEN);
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AnalyzeEvent) => {
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };

      try {
        send({
          type: "status",
          phase: "researching",
          message: `Scanning the web for "${topic}"…`,
          progress: 10,
        });

        // Research the web and find the real existing videos in parallel.
        const [corpus, videos] = await Promise.all([
          researchTopic(topic),
          findExistingVideos(topic),
        ]);

        if (corpus.results.length === 0) {
          send({
            type: "error",
            message:
              "No web results came back for that topic. Try rephrasing or a more specific term.",
          });
          controller.close();
          return;
        }

        send({ type: "sources", count: corpus.results.length });
        if (videos.length > 0) send({ type: "videos", count: videos.length });
        send({
          type: "status",
          phase: "reading",
          message:
            videos.length > 0
              ? `Found ${videos.length} videos already made · reading ${corpus.results.length} sources…`
              : `Reading ${corpus.results.length} sources across ${corpus.queryCount} angles…`,
          progress: 40,
        });

        send({
          type: "status",
          phase: "analyzing",
          message: "Finding the gaps nobody is covering…",
          progress: 65,
        });

        const report = await analyzeTopic(topic, corpus.results, videos);

        send({
          type: "status",
          phase: "finalizing",
          message: "Packaging your content opportunities…",
          progress: 90,
        });

        send({ type: "report", report });
        send({
          type: "status",
          phase: "done",
          message: "Done.",
          progress: 100,
        });
      } catch (err) {
        console.error("[/api/analyze] error:", err);
        send({ type: "error", message: humanizeError(err) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
