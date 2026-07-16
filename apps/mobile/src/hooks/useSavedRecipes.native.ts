import { desc, eq } from "drizzle-orm";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { db } from "../db/client";
import { recipes } from "../db/schema";
import { rowToSavedRecipe } from "../db/mappers";

/** Reactive list of all saved recipes, newest first — auto-updates when the DB changes. */
export function useSavedRecipes() {
  const { data, error } = useLiveQuery(db.select().from(recipes).orderBy(desc(recipes.savedAt)));
  return { recipes: (data ?? []).map(rowToSavedRecipe), error };
}

/** Reactive single recipe by id. */
export function useSavedRecipe(id: string | undefined) {
  const { data, error } = useLiveQuery(
    db
      .select()
      .from(recipes)
      .where(eq(recipes.id, id ?? "")),
  );
  return { recipe: data?.[0] ? rowToSavedRecipe(data[0]) : undefined, error };
}
