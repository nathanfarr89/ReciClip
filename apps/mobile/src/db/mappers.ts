import type { SavedRecipe } from "@reciclip/shared";
import type { recipes } from "./schema";

type RecipeRow = typeof recipes.$inferSelect;
type NewRecipeRow = typeof recipes.$inferInsert;

/** Drizzle/SQLite represents "no value" as null; our shared schema uses undefined. */
export function rowToSavedRecipe(row: RecipeRow): SavedRecipe {
  return {
    id: row.id,
    sourceUrl: row.sourceUrl,
    sourceName: row.sourceName,
    title: row.title,
    description: row.description ?? undefined,
    imageUrl: row.imageUrl ?? undefined,
    servings: row.servings ?? undefined,
    prepTimeMinutes: row.prepTimeMinutes ?? undefined,
    cookTimeMinutes: row.cookTimeMinutes ?? undefined,
    totalTimeMinutes: row.totalTimeMinutes ?? undefined,
    ingredients: row.ingredients,
    steps: row.steps,
    savedAt: row.savedAt,
  };
}

export function savedRecipeToRow(recipe: SavedRecipe): NewRecipeRow {
  return {
    id: recipe.id,
    sourceUrl: recipe.sourceUrl,
    sourceName: recipe.sourceName,
    title: recipe.title,
    description: recipe.description ?? null,
    imageUrl: recipe.imageUrl ?? null,
    servings: recipe.servings ?? null,
    prepTimeMinutes: recipe.prepTimeMinutes ?? null,
    cookTimeMinutes: recipe.cookTimeMinutes ?? null,
    totalTimeMinutes: recipe.totalTimeMinutes ?? null,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    savedAt: recipe.savedAt,
  };
}
