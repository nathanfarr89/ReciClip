import { useCallback } from "react";
import type { ExtractionResult } from "@reciclip/shared";
import { extractViaJsonLd } from "./fetchJsonLd";
import { extractViaProxy } from "./proxyClient";
import { useWebViewExtraction } from "./useWebViewExtraction";

/**
 * The three-tier extraction pipeline: on-device JSON-LD, then on-device
 * WebView heuristic, then the stateless proxy. Each tier only runs if the
 * previous one couldn't find a usable recipe.
 */
export function useRecipeExtraction() {
  const webView = useWebViewExtraction();

  const extract = useCallback(
    async (url: string): Promise<ExtractionResult> => {
      const fromJsonLd = await extractViaJsonLd(url).catch(() => null);
      if (fromJsonLd) return { recipe: fromJsonLd, source: "jsonld" };

      const fromWebView = await webView.extract(url);
      if (fromWebView) return { recipe: fromWebView, source: "webview-heuristic" };

      const fromProxy = await extractViaProxy(url).catch(() => null);
      if (fromProxy) return { recipe: fromProxy, source: "proxy" };

      throw new Error("Couldn't find a recipe on that page. You can still enter it manually.");
    },
    [webView],
  );

  return {
    extract,
    pendingWebViewUrl: webView.pendingUrl,
    handleWebViewMessage: webView.handleMessage,
    handleWebViewError: webView.handleError,
  };
}
