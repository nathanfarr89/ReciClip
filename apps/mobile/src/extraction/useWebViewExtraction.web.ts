import { useCallback } from "react";
import type { ExtractedRecipe } from "@reciclip/shared";

/**
 * `react-native-webview` has no web implementation, so this tier can't run
 * in a browser build at all. Rather than rendering a WebView that will
 * never mount and waiting out the native build's timeout, resolve `null`
 * immediately so extraction falls straight through to the proxy tier.
 */
export function useWebViewExtraction() {
  const extract = useCallback(async (_url: string): Promise<ExtractedRecipe | null> => null, []);

  return {
    pendingUrl: null as string | null,
    extract,
    handleMessage: () => {},
    handleError: () => {},
  };
}
