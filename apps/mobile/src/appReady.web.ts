/**
 * The web build's storage (localStorage via Zustand, see webRecipeStore.ts)
 * needs no migration step, so there's nothing to wait on — and importantly,
 * nothing here imports drizzle-orm/expo-sqlite, so the web bundle never
 * pulls in the native SQLite/migration machinery at all.
 */
export function useAppReady() {
  return { ready: true, error: null as Error | null };
}
