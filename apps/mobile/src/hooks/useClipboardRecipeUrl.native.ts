import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useUiStore } from "../state/uiStore";

function looksLikeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Watches the clipboard whenever the app comes to the foreground and
 * surfaces a detected recipe URL, so the "Add" screen can offer a
 * "Paste recipe link?" prompt. A dismissed URL won't be re-suggested until
 * the clipboard content changes.
 */
export function useClipboardRecipeUrl() {
  const [detectedUrl, setDetectedUrl] = useState<string | null>(null);
  const dismissedUrl = useUiStore((state) => state.dismissedClipboardUrl);
  const dismissClipboardUrl = useUiStore((state) => state.dismissClipboardUrl);

  const checkClipboard = useCallback(async () => {
    const hasString = await Clipboard.hasStringAsync();
    if (!hasString) {
      setDetectedUrl(null);
      return;
    }
    const content = (await Clipboard.getStringAsync()).trim();
    setDetectedUrl(content && looksLikeHttpUrl(content) && content !== dismissedUrl ? content : null);
  }, [dismissedUrl]);

  useEffect(() => {
    // Intentional: check once on mount (the clipboard is an external system,
    // not derived from props/state) in addition to subscribing below.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkClipboard();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") checkClipboard();
    });
    return () => subscription.remove();
  }, [checkClipboard]);

  const dismiss = useCallback(() => {
    if (detectedUrl) dismissClipboardUrl(detectedUrl);
    setDetectedUrl(null);
  }, [detectedUrl, dismissClipboardUrl]);

  return { detectedUrl, dismiss };
}
