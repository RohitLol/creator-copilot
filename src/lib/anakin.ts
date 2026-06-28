import { env } from "./env";

/** A single search result returned by the Anakin Search API. */
export interface AnakinResult {
  title: string;
  url: string;
  snippet: string;
  date?: string;
  last_updated?: string;
}

interface AnakinSearchResponse {
  id?: string;
  results?: AnakinResult[];
}

const DEFAULT_TIMEOUT_MS = 45_000;
const MAX_RETRIES = 2;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calls the Anakin Universal Scraper Search API.
 * `POST {base}/search` with header `X-API-Key`, body `{ prompt, limit }`.
 * Returns clean, deduped-by-this-call results. Resilient to transient failures.
 */
export async function anakinSearch(
  prompt: string,
  limit = 6,
  { timeoutMs = DEFAULT_TIMEOUT_MS }: { timeoutMs?: number } = {},
): Promise<AnakinResult[]> {
  const url = `${env.anakinBaseUrl}/search`;

  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": env.anakinApiKey,
        },
        body: JSON.stringify({ prompt, limit }),
        signal: controller.signal,
      });

      if (!res.ok) {
        // 429 / 5xx are worth retrying; 4xx (except 429) are not.
        if (res.status !== 429 && res.status < 500) {
          const text = await res.text().catch(() => "");
          throw new Error(
            `Anakin search failed (${res.status}): ${text.slice(0, 200)}`,
          );
        }
        throw new Error(`Anakin search transient error (${res.status})`);
      }

      const data = (await res.json()) as AnakinSearchResponse;
      return (data.results ?? []).filter((r) => r && r.url && r.title);
    } catch (err) {
      lastError = err;
      // Don't retry hard client errors.
      if (err instanceof Error && /failed \(4\d\d\)/.test(err.message)) {
        throw err;
      }
      if (attempt < MAX_RETRIES) {
        await sleep(400 * (attempt + 1));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Anakin search failed after retries");
}
