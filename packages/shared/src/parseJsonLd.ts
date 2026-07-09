import { ExtractedRecipeSchema, type ExtractedRecipe } from "./recipeSchema";
import { parseIsoDurationToMinutes } from "./isoDuration";

const JSON_LD_SCRIPT_RE = /<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

type JsonLdNode = Record<string, unknown>;

/** Finds every candidate schema.org `Recipe` node embedded as JSON-LD in the page. */
export function findRecipeJsonLdNodes(html: string): JsonLdNode[] {
  const nodes: JsonLdNode[] = [];

  for (const match of html.matchAll(JSON_LD_SCRIPT_RE)) {
    const raw = match[1].trim();
    if (!raw) continue;

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue; // malformed JSON-LD block — skip, don't fail the whole page
    }

    collectRecipeNodes(parsed, nodes);
  }

  return nodes;
}

function collectRecipeNodes(value: unknown, out: JsonLdNode[]): void {
  if (Array.isArray(value)) {
    for (const item of value) collectRecipeNodes(item, out);
    return;
  }
  if (!value || typeof value !== "object") return;

  const node = value as JsonLdNode;
  if (isRecipeType(node["@type"])) out.push(node);

  // JSON-LD often nests the Recipe inside a top-level @graph array.
  if (Array.isArray(node["@graph"])) collectRecipeNodes(node["@graph"], out);
}

function isRecipeType(type: unknown): boolean {
  if (typeof type === "string") return type === "Recipe";
  if (Array.isArray(type)) return type.includes("Recipe");
  return false;
}

function firstString(value: unknown): string | undefined {
  if (typeof value === "string") return value.trim() || undefined;
  if (Array.isArray(value)) return firstString(value[0]);
  return undefined;
}

function extractImageUrl(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return extractImageUrl(value[0]);
  if (value && typeof value === "object") {
    const obj = value as JsonLdNode;
    if (typeof obj.url === "string") return obj.url;
  }
  return undefined;
}

function extractIngredients(node: JsonLdNode): string[] {
  const raw = node.recipeIngredient ?? node.ingredients;
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());
}

/** Flattens recipeInstructions, which may be a string, string[], HowToStep[], or HowToSection[]. */
function extractSteps(node: JsonLdNode): string[] {
  const raw = node.recipeInstructions;
  if (typeof raw === "string") {
    return raw
      .split(/\r?\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  if (Array.isArray(raw)) {
    const steps: string[] = [];
    for (const item of raw) flattenInstructionItem(item, steps);
    return steps;
  }
  return [];
}

function flattenInstructionItem(item: unknown, out: string[]): void {
  if (typeof item === "string") {
    const trimmed = item.trim();
    if (trimmed) out.push(trimmed);
    return;
  }
  if (!item || typeof item !== "object") return;

  const node = item as JsonLdNode;
  const type = node["@type"];

  if (type === "HowToSection" && Array.isArray(node.itemListElement)) {
    for (const sub of node.itemListElement) flattenInstructionItem(sub, out);
    return;
  }

  const text = typeof node.text === "string" ? node.text : typeof node.name === "string" ? node.name : undefined;
  if (text?.trim()) out.push(text.trim());
}

function deriveSourceName(sourceUrl: string): string {
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return sourceUrl;
  }
}

/** Normalizes a raw JSON-LD Recipe node into our shared, validated shape. Returns null if unusable. */
export function normalizeJsonLdRecipe(node: JsonLdNode, sourceUrl: string): ExtractedRecipe | null {
  const candidate = {
    sourceUrl,
    sourceName: deriveSourceName(sourceUrl),
    title: firstString(node.name) ?? "",
    description: firstString(node.description),
    imageUrl: extractImageUrl(node.image),
    servings: firstString(node.recipeYield) ?? (typeof node.recipeYield === "number" ? String(node.recipeYield) : undefined),
    prepTimeMinutes: parseIsoDurationToMinutes(firstString(node.prepTime)),
    cookTimeMinutes: parseIsoDurationToMinutes(firstString(node.cookTime)),
    totalTimeMinutes: parseIsoDurationToMinutes(firstString(node.totalTime)),
    ingredients: extractIngredients(node),
    steps: extractSteps(node),
  };

  const result = ExtractedRecipeSchema.safeParse(candidate);
  return result.success ? result.data : null;
}

/** Top-level entry point: scans raw HTML for a usable Recipe and normalizes it. */
export function extractRecipeFromJsonLd(html: string, sourceUrl: string): ExtractedRecipe | null {
  for (const node of findRecipeJsonLdNodes(html)) {
    const recipe = normalizeJsonLdRecipe(node, sourceUrl);
    if (recipe) return recipe;
  }
  return null;
}
