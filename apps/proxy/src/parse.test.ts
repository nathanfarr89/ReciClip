import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { extractRecipe } from "./parse";

function fixture(name: string): string {
  return readFileSync(join(__dirname, "..", "fixtures", name), "utf-8");
}

describe("extractRecipe", () => {
  it("falls back to microdata heuristics when there's no JSON-LD", () => {
    const recipe = extractRecipe(fixture("microdata-only.html"), "https://example.com/chili");

    expect(recipe).not.toBeNull();
    expect(recipe?.title).toBe("Old-School Chili");
    expect(recipe?.ingredients).toHaveLength(3);
    expect(recipe?.steps).toEqual([
      "Brown the beef in a large pot.",
      "Add beans, chili powder, and simmer for 45 minutes.",
    ]);
    expect(recipe?.imageUrl).toBe("https://example.com/images/chili.jpg");
  });

  it("returns null when the page has neither JSON-LD nor recognizable microdata", () => {
    const recipe = extractRecipe(fixture("no-recipe.html"), "https://example.com/home");
    expect(recipe).toBeNull();
  });
});
