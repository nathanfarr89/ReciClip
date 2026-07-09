import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";
import * as schema from "./schema";

const sqliteDb = openDatabaseSync("recipes.db", { enableChangeListener: true });

export const db = drizzle(sqliteDb, { schema });
