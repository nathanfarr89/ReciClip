import { ExtractedRecipeSchema, type ExtractedRecipe } from "@reciclip/shared";

// Set via app.config.ts / EAS environment variables. EXPO_PUBLIC_ vars are
// inlined at build time and are not secret — that's fine here, this just
// points at a public, stateless extraction endpoint.
const PROXY_BASE_URL = process.env.EXPO_PUBLIC_PROXY_URL;

/**
 * Tier 3: last-resort fallback. Asks the stateless Cloudflare Worker
 * (apps/proxy) to fetch and parse the page server-side. Used only when both
 * on-device tiers fail — e.g. the site blocks the phone's network request
 * outright, or has neither JSON-LD nor recognizable microdata for the
 * WebView heuristic to find.
 */
export async function extractViaProxy(url: string): Promise<ExtractedRecipe | null> {
  if (!PROXY_BASE_URL) {
    console.warn("EXPO_PUBLIC_PROXY_URL is not configured; skipping proxy fallback.");
    return null;
  }

  const response = await fetch(`${PROXY_BASE_URL}/?url=${encodeURIComponent(url)}`);
  if (!response.ok) return null;

  const body = (await response.json()) as { recipe?: unknown };
  const result = ExtractedRecipeSchema.safeParse(body.recipe);
  return result.success ? result.data : null;
}
