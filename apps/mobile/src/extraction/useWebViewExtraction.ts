import { useCallback, useRef, useState } from "react";
import type { WebViewMessageEvent } from "react-native-webview";
import type { ExtractedRecipe } from "@reciclip/shared";
import { normalizeWebViewResult } from "./normalizeWebViewResult";

const WEBVIEW_TIMEOUT_MS = 12_000;

/**
 * Tier 2: loads the page in a hidden WebView (a real DOM + JS engine, so it
 * can pick up content the page renders client-side, and survives simple
 * bot-check JS challenges a bare fetch can't) and runs a CSS/microdata
 * heuristic against it. Exposes an imperative `extract(url)` promise; the
 * caller must render `webView` somewhere in the tree while a request is in
 * flight.
 */
export function useWebViewExtraction() {
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  const resolverRef = useRef<((recipe: ExtractedRecipe | null) => void) | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const settle = useCallback((recipe: ExtractedRecipe | null) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    resolverRef.current?.(recipe);
    resolverRef.current = null;
    setPendingUrl(null);
  }, []);

  const extract = useCallback(
    (url: string): Promise<ExtractedRecipe | null> => {
      return new Promise((resolve) => {
        resolverRef.current = resolve;
        setPendingUrl(url);
        timeoutRef.current = setTimeout(() => settle(null), WEBVIEW_TIMEOUT_MS);
      });
    },
    [settle],
  );

  const handleMessage = useCallback(
    (event: WebViewMessageEvent, sourceUrl: string) => {
      let raw: unknown = null;
      try {
        raw = JSON.parse(event.nativeEvent.data);
      } catch {
        raw = null;
      }
      settle(normalizeWebViewResult(raw, sourceUrl));
    },
    [settle],
  );

  const handleError = useCallback(() => settle(null), [settle]);

  return { pendingUrl, extract, handleMessage, handleError };
}
