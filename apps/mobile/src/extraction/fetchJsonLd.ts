import { extractRecipeFromJsonLd, type ExtractedRecipe } from "@reciclip/shared";

/**
 * Tier 1: fetch the page directly from the device and look for schema.org
 * Recipe JSON-LD. React Native's fetch runs outside a browser context, so
 * it isn't subject to the CORS restrictions a website's own fetch would hit.
 */
export async function extractViaJsonLd(url: string): Promise<ExtractedRecipe | null> {
  const response = await fetch(url, {
    headers: { Accept: "text/html,application/xhtml+xml" },
  });
  if (!response.ok) return null;

  const html = await response.text();
  return extractRecipeFromJsonLd(html, url);
}
