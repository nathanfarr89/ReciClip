import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const recipes = sqliteTable("recipes", {
  id: text("id").primaryKey(),
  sourceUrl: text("source_url").notNull(),
  sourceName: text("source_name").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  servings: text("servings"),
  prepTimeMinutes: integer("prep_time_minutes"),
  cookTimeMinutes: integer("cook_time_minutes"),
  totalTimeMinutes: integer("total_time_minutes"),
  ingredients: text("ingredients", { mode: "json" }).$type<string[]>().notNull(),
  steps: text("steps", { mode: "json" }).$type<string[]>().notNull(),
  savedAt: text("saved_at").notNull(),
});
