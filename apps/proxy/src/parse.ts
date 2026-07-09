import * as cheerio from "cheerio";
import { ExtractedRecipeSchema, extractRecipeFromJsonLd, type ExtractedRecipe } from "@reciclip/shared";

/**
 * Server-side extraction: try the same JSON-LD path the on-device client
 * tries first (shared logic, so results are consistent across tiers), then
 * fall back to a Cheerio-based CSS/microdata heuristic. This is a *separate*
 * implementation from the on-device WebView heuristic (apps/mobile) because
 * the two run in different environments — Cheerio's static parse5 tree here
 * vs a real DOM inside the WebView — but they aim for the same shape.
 */
export function extractRecipe(html: string, sourceUrl: string): ExtractedRecipe | null {
  const fromJsonLd = extractRecipeFromJsonLd(html, sourceUrl);
  if (fromJsonLd) return fromJsonLd;

  return extractRecipeFromMicrodata(html, sourceUrl);
}

function deriveSourceName(sourceUrl: string): string {
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return sourceUrl;
  }
}

function extractRecipeFromMicrodata(html: string, sourceUrl: string): ExtractedRecipe | null {
  const $ = cheerio.load(html);

  const title = text($, '[itemprop="name"]') || text($, "h1") || $("title").first().text().trim();

  const ingredients = uniqueNonEmpty([
    ...$('[itemprop="recipeIngredient"], [itemprop="ingredients"]').map((_, el) => $(el).text().trim()).get(),
    ...$('.recipe-ingredient, .ingredient, li[class*="ingredient"]').map((_, el) => $(el).text().trim()).get(),
  ]);

  const steps = uniqueNonEmpty([
    ...$('[itemprop="recipeInstructions"] li, [itemprop="recipeInstructions"] p')
      .map((_, el) => $(el).text().trim())
      .get(),
    ...$('.recipe-instructions li, .instructions li, li[class*="instruction"], li[class*="direction"]')
      .map((_, el) => $(el).text().trim())
      .get(),
  ]);

  if (!title || ingredients.length === 0 || steps.length === 0) {
    return null; // not enough signal to trust this as a recipe
  }

  const imageUrl = $('[itemprop="image"]').first().attr("src") ?? $('meta[property="og:image"]').attr("content");

  const candidate = {
    sourceUrl,
    sourceName: deriveSourceName(sourceUrl),
    title,
    imageUrl: imageUrl || undefined,
    ingredients,
    steps,
  };

  const result = ExtractedRecipeSchema.safeParse(candidate);
  return result.success ? result.data : null;
}

function text($: cheerio.CheerioAPI, selector: string): string {
  return $(selector).first().text().trim();
}

function uniqueNonEmpty(values: string[]): string[] {
  return Array.from(new Set(values.map((v) => v.trim()).filter(Boolean)));
}
