import { env } from "./env";

export interface LlmRequest {
  system: string;
  user: string;
  /** Ask the provider to return strict JSON. */
  json?: boolean;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 90_000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Provider-agnostic text completion. Gemini is the default; the switch keeps the
 * rest of the app decoupled from any single vendor. Returns raw model text.
 */
export async function llmComplete(req: LlmRequest): Promise<string> {
  switch (env.llmProvider) {
    case "gemini":
      return geminiComplete(req);
    case "anthropic":
      return anthropicComplete(req);
    case "openai":
      return openaiComplete(req);
    default:
      throw new Error(`Unsupported LLM_PROVIDER: ${env.llmProvider}`);
  }
}

/* ----------------------------- Gemini ----------------------------- */

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
}

/**
 * Model fallback chain. If the configured model is overloaded (503), move down
 * the chain across different backends so the demo doesn't break. The configured
 * model is always tried first.
 */
function geminiModelChain(): string[] {
  const primary = env.llmModel;
  const fallbacks = [
    "gemini-flash-latest",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
  ];
  return [primary, ...fallbacks.filter((m) => m !== primary)];
}

async function geminiComplete(req: LlmRequest): Promise<string> {
  const body = {
    systemInstruction: { parts: [{ text: req.system }] },
    contents: [{ role: "user", parts: [{ text: req.user }] }],
    generationConfig: {
      temperature: req.temperature ?? 0.7,
      maxOutputTokens: req.maxOutputTokens ?? 8192,
      ...(req.json ? { responseMimeType: "application/json" } : {}),
      // Keep latency demo-friendly while preserving some reasoning.
      thinkingConfig: { thinkingBudget: 1024 },
    },
  };

  const callModel = (model: string) =>
    withRetry(async () => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const res = await fetchWithTimeout(
        url,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.llmApiKey,
          },
          body: JSON.stringify(body),
        },
        req.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      );
      // 503 == model overloaded: common and transient.
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        const retryable = res.status === 429 || res.status >= 500;
        throw new RetryableError(
          `Gemini error (${res.status}): ${errText.slice(0, 200)}`,
          retryable,
        );
      }
      const data = (await res.json()) as GeminiResponse;
      if (data.promptFeedback?.blockReason) {
        throw new RetryableError(
          `Gemini blocked the prompt: ${data.promptFeedback.blockReason}`,
          false,
        );
      }
      const parts = data.candidates?.[0]?.content?.parts ?? [];
      const out = parts.map((p) => p.text ?? "").join("").trim();
      if (!out) throw new RetryableError("Gemini returned an empty response", true);
      return out;
    }, 2);

  const chain = geminiModelChain();
  let lastError: unknown;
  for (const model of chain) {
    try {
      return await callModel(model);
    } catch (err) {
      lastError = err;
      const retryable = err instanceof RetryableError ? err.retryable : true;
      if (!retryable) throw err;
      console.warn(`[llm] model "${model}" failed, trying next:`, String(err));
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini models failed");
}

/* --------------------------- Anthropic --------------------------- */

interface AnthropicResponse {
  content?: Array<{ type: string; text?: string }>;
}

async function anthropicComplete(req: LlmRequest): Promise<string> {
  const url = "https://api.anthropic.com/v1/messages";
  const system = req.json
    ? `${req.system}\n\nRespond ONLY with valid JSON. No markdown, no prose.`
    : req.system;

  return withRetry(async () => {
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": env.llmApiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: env.llmModel,
          max_tokens: req.maxOutputTokens ?? 8192,
          temperature: req.temperature ?? 0.7,
          system,
          messages: [{ role: "user", content: req.user }],
        }),
      },
      req.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new RetryableError(
        `Anthropic error (${res.status}): ${errText.slice(0, 300)}`,
        res.status === 429 || res.status >= 500,
      );
    }
    const data = (await res.json()) as AnthropicResponse;
    const out = (data.content ?? [])
      .filter((b) => b.type === "text")
      .map((b) => b.text ?? "")
      .join("")
      .trim();
    if (!out) throw new RetryableError("Anthropic returned empty", true);
    return out;
  });
}

/* ----------------------------- OpenAI ----------------------------- */

interface OpenAIResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

async function openaiComplete(req: LlmRequest): Promise<string> {
  const url = "https://api.openai.com/v1/chat/completions";
  return withRetry(async () => {
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.llmApiKey}`,
        },
        body: JSON.stringify({
          model: env.llmModel,
          temperature: req.temperature ?? 0.7,
          max_tokens: req.maxOutputTokens ?? 8192,
          ...(req.json ? { response_format: { type: "json_object" } } : {}),
          messages: [
            { role: "system", content: req.system },
            { role: "user", content: req.user },
          ],
        }),
      },
      req.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new RetryableError(
        `OpenAI error (${res.status}): ${errText.slice(0, 300)}`,
        res.status === 429 || res.status >= 500,
      );
    }
    const data = (await res.json()) as OpenAIResponse;
    const out = data.choices?.[0]?.message?.content?.trim() ?? "";
    if (!out) throw new RetryableError("OpenAI returned empty", true);
    return out;
  });
}

/* ----------------------------- helpers ----------------------------- */

class RetryableError extends Error {
  retryable: boolean;
  constructor(message: string, retryable: boolean) {
    super(message);
    this.retryable = retryable;
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const retryable = err instanceof RetryableError ? err.retryable : true;
      if (!retryable || attempt === retries) break;
      await sleep(600 * (attempt + 1));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("LLM request failed");
}
