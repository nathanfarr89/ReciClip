import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { SavedRecipe } from "@reciclip/shared";

interface WebRecipeState {
  recipes: SavedRecipe[];
  addRecipe: (recipe: SavedRecipe) => void;
  deleteRecipe: (id: string) => void;
}

/**
 * Web-only storage. GitHub Pages can't set the COOP/COEP response headers
 * expo-sqlite's wasm build needs, so rather than fighting that hosting
 * limitation (e.g. a service-worker shim), the web build swaps SQLite for a
 * plain localStorage-backed store. See "Web deployment" in the README.
 */
export const useWebRecipeStore = create<WebRecipeState>()(
  persist(
    (set) => ({
      recipes: [],
      addRecipe: (recipe) => set((state) => ({ recipes: [recipe, ...state.recipes] })),
      deleteRecipe: (id) => set((state) => ({ recipes: state.recipes.filter((r) => r.id !== id) })),
    }),
    {
      name: "reciclip-recipes",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
