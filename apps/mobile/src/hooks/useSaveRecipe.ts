import { useCallback } from "react";
import { eq } from "drizzle-orm";
import * as Crypto from "expo-crypto";
import type { ExtractedRecipe } from "@reciclip/shared";
import { db } from "../db/client";
import { recipes } from "../db/schema";
import { savedRecipeToRow } from "../db/mappers";

/**
 * Inserts a reviewed/edited extraction into SQLite. No TanStack Query
 * mutation wrapper needed here — the list/detail screens read via Drizzle's
 * `useLiveQuery`, which picks up the change automatically once the insert
 * commits.
 */
export function useSaveRecipe() {
  return useCallback(async (extracted: ExtractedRecipe): Promise<string> => {
    const id = Crypto.randomUUID();
    await db.insert(recipes).values(
      savedRecipeToRow({
        ...extracted,
        id,
        savedAt: new Date().toISOString(),
      }),
    );
    return id;
  }, []);
}

export function useDeleteRecipe() {
  return useCallback(async (id: string): Promise<void> => {
    await db.delete(recipes).where(eq(recipes.id, id));
  }, []);
}
