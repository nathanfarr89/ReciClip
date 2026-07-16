import { useMemo } from "react";
import { useWebRecipeStore } from "../state/webRecipeStore";

/** Reactive list of all saved recipes, newest first — auto-updates when the store changes. */
export function useSavedRecipes() {
  const recipes = useWebRecipeStore((state) => state.recipes);
  const sorted = useMemo(() => [...recipes].sort((a, b) => b.savedAt.localeCompare(a.savedAt)), [recipes]);
  return { recipes: sorted, error: null };
}

/** Reactive single recipe by id. */
export function useSavedRecipe(id: string | undefined) {
  const recipe = useWebRecipeStore((state) => state.recipes.find((r) => r.id === id));
  return { recipe, error: null };
}
