import { useCallback } from "react";
import * as Crypto from "expo-crypto";
import type { ExtractedRecipe } from "@reciclip/shared";
import { useWebRecipeStore } from "../state/webRecipeStore";

export function useSaveRecipe() {
  const addRecipe = useWebRecipeStore((state) => state.addRecipe);
  return useCallback(
    async (extracted: ExtractedRecipe): Promise<string> => {
      const id = Crypto.randomUUID();
      addRecipe({ ...extracted, id, savedAt: new Date().toISOString() });
      return id;
    },
    [addRecipe],
  );
}

export function useDeleteRecipe() {
  const deleteRecipe = useWebRecipeStore((state) => state.deleteRecipe);
  return useCallback(
    async (id: string): Promise<void> => {
      deleteRecipe(id);
    },
    [deleteRecipe],
  );
}
