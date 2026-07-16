import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import { db } from "./db/client";
import migrations from "../drizzle/migrations";

/** Gates rendering until SQLite migrations have run. */
export function useAppReady() {
  const { success, error } = useMigrations(db, migrations);
  return { ready: success, error };
}
