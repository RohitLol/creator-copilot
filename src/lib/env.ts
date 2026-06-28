/**
 * Centralized, validated access to server-side environment variables.
 * Throwing here (lazily, per-getter) keeps failures explicit and debuggable
 * instead of producing confusing downstream errors.
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Add it to .env.local (see .env.example).`,
    );
  }
  return value.trim();
}

function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() !== "" ? value.trim() : fallback;
}

export const env = {
  get anakinApiKey() {
    return required("ANAKIN_API_KEY");
  },
  get anakinBaseUrl() {
    return optional("ANAKIN_BASE_URL", "https://api.anakin.io/v1");
  },
  get llmProvider() {
    return optional("LLM_PROVIDER", "gemini").toLowerCase();
  },
  get llmApiKey() {
    return required("LLM_API_KEY");
  },
  get llmModel() {
    return optional("LLM_MODEL", "gemini-2.5-flash");
  },
};
