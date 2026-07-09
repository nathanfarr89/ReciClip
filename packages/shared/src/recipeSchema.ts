import { z } from "zod";

/**
 * What an extractor (on-device or proxy) produces from a URL, before the
 * user has reviewed/edited it and before it's been assigned a local id.
 */
export const ExtractedRecipeSchema = z.object({
  sourceUrl: z.string().url(),
  sourceName: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  imageUrl: z.string().url().optional(),
  servings: z.string().optional(),
  prepTimeMinutes: z.number().int().positive().optional(),
  cookTimeMinutes: z.number().int().positive().optional(),
  totalTimeMinutes: z.number().int().positive().optional(),
  ingredients: z.array(z.string().min(1)).min(1),
  steps: z.array(z.string().min(1)).min(1),
});

export type ExtractedRecipe = z.infer<typeof ExtractedRecipeSchema>;

/**
 * A recipe as stored on-device: an ExtractedRecipe the user has reviewed
 * (and possibly edited) plus local bookkeeping fields assigned at save time.
 */
export const SavedRecipeSchema = ExtractedRecipeSchema.extend({
  id: z.string().min(1),
  savedAt: z.string().datetime(),
});

export type SavedRecipe = z.infer<typeof SavedRecipeSchema>;

export type ExtractionSource = "jsonld" | "webview-heuristic" | "proxy";

export interface ExtractionResult {
  recipe: ExtractedRecipe;
  source: ExtractionSource;
}
