import { ExtractedRecipeSchema, type ExtractedRecipe } from "@reciclip/shared";

interface RawWebViewResult {
  title: string;
  ingredients: string[];
  steps: string[];
  imageUrl: string | null;
}

function deriveSourceName(sourceUrl: string): string {
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return sourceUrl;
  }
}

export function normalizeWebViewResult(raw: unknown, sourceUrl: string): ExtractedRecipe | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Partial<RawWebViewResult>;

  const candidate = {
    sourceUrl,
    sourceName: deriveSourceName(sourceUrl),
    title: data.title ?? "",
    imageUrl: data.imageUrl ?? undefined,
    ingredients: data.ingredients ?? [],
    steps: data.steps ?? [],
  };

  const result = ExtractedRecipeSchema.safeParse(candidate);
  return result.success ? result.data : null;
}
