import type { SavedRecipe } from "@reciclip/shared";
import { rowToSavedRecipe, savedRecipeToRow } from "./mappers";

const recipe: SavedRecipe = {
  id: "abc-123",
  sourceUrl: "https://example.com/chili",
  sourceName: "example.com",
  title: "Chili",
  description: undefined,
  imageUrl: undefined,
  servings: "6",
  prepTimeMinutes: 10,
  cookTimeMinutes: undefined,
  totalTimeMinutes: undefined,
  ingredients: ["beef", "beans"],
  steps: ["brown the beef", "simmer"],
  savedAt: "2026-07-09T00:00:00.000Z",
};

describe("db row <-> SavedRecipe mappers", () => {
  it("round-trips a recipe through row conversion, treating null and undefined as equivalent", () => {
    const row = savedRecipeToRow(recipe);
    const roundTripped = rowToSavedRecipe(row as any);
    expect(roundTripped).toEqual(recipe);
  });

  it("converts optional-missing fields to null on the way to a row", () => {
    const row = savedRecipeToRow(recipe);
    expect(row.description).toBeNull();
    expect(row.cookTimeMinutes).toBeNull();
  });
});
