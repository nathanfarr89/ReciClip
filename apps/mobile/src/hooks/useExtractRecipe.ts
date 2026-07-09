import { useMutation } from "@tanstack/react-query";
import type { ExtractionResult } from "@reciclip/shared";
import { useRecipeExtraction } from "../extraction/useRecipeExtraction";

/**
 * TanStack Query drives loading/error/retry state for the extraction
 * pipeline (the genuinely async, network-touching part of the app); the
 * hidden WebView element it exposes must be rendered by the caller while a
 * mutation is in flight.
 */
export function useExtractRecipe() {
  const { extract, pendingWebViewUrl, handleWebViewMessage, handleWebViewError } = useRecipeExtraction();

  const mutation = useMutation<ExtractionResult, Error, string>({
    mutationFn: extract,
  });

  return { ...mutation, pendingWebViewUrl, handleWebViewMessage, handleWebViewError };
}
