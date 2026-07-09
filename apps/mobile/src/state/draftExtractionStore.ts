import { create } from "zustand";
import type { ExtractedRecipe } from "@reciclip/shared";

interface DraftExtractionState {
  /** Holds the just-extracted-but-not-yet-saved recipe while the user reviews/edits it on the review screen. */
  draft: ExtractedRecipe | null;
  setDraft: (draft: ExtractedRecipe | null) => void;
}

export const useDraftExtractionStore = create<DraftExtractionState>((set) => ({
  draft: null,
  setDraft: (draft) => set({ draft }),
}));
