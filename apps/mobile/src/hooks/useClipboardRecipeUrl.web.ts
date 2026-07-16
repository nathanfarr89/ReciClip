/**
 * No automatic clipboard polling on web: there's no "app foreground" event
 * to hook, and browsers gate programmatic clipboard reads behind a user
 * gesture (and often a permission prompt) — polling on a timer would mostly
 * just throw. Pasting into the URL field with Cmd/Ctrl+V already works via
 * the browser's native paste handling, so this tier simply does nothing.
 */
export function useClipboardRecipeUrl() {
  return { detectedUrl: null as string | null, dismiss: () => {} };
}
