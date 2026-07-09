import { create } from "zustand";

interface UiState {
  /** The last clipboard URL the user dismissed, so we don't re-prompt for it every time the app foregrounds. */
  dismissedClipboardUrl: string | null;
  dismissClipboardUrl: (url: string) => void;
}

export const useUiStore = create<UiState>((set) => ({
  dismissedClipboardUrl: null,
  dismissClipboardUrl: (url) => set({ dismissedClipboardUrl: url }),
}));
