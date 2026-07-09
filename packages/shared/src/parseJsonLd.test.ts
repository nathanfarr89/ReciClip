import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { extractRecipeFromJsonLd } from "./parseJsonLd";

function fixture(name: string): string {
  return readFileSync(join(__dirname, "..", "fixtures", name), "utf-8");
}

describe("extractRecipeFromJsonLd", () => {
  it("parses a straightforward Recipe node with string[] instructions", () => {
    const recipe = extractRecipeFromJsonLd(fixture("simple-recipe.html"), "https://example.com/cornbread");

    expect(recipe).not.toBeNull();
    expect(recipe?.title).toBe("Simple Skillet Cornbread");
    expect(recipe?.sourceName).toBe("example.com");
    expect(recipe?.servings).toBe("8 servings");
    expect(recipe?.prepTimeMinutes).toBe(10);
    expect(recipe?.cookTimeMinutes).toBe(25);
    expect(recipe?.totalTimeMinutes).toBe(35);
    expect(recipe?.ingredients).toHaveLength(5);
    expect(recipe?.steps).toHaveLength(4);
  });

  it("flattens HowToSection/HowToStep nested instructions", () => {
    const recipe = extractRecipeFromJsonLd(fixture("howto-sections.html"), "https://example.com/lasagna");

    expect(recipe).not.toBeNull();
    expect(recipe?.steps).toEqual([
      "Boil the lasagna noodles until al dente.",
      "Mix ricotta with an egg and chopped basil.",
      "Layer noodles, ricotta mixture, and sauce in a baking dish.",
      "Bake at 375F for 45 minutes covered, then 15 minutes uncovered.",
    ]);
  });

  it("finds a Recipe node nested in an @graph array with multi-type entries", () => {
    const recipe = extractRecipeFromJsonLd(fixture("graph-wrapped.html"), "https://www.example.com/fried-rice");

    expect(recipe).not.toBeNull();
    expect(recipe?.title).toBe("Weeknight Fried Rice");
    expect(recipe?.sourceName).toBe("example.com"); // www. stripped
    expect(recipe?.imageUrl).toBe("https://example.com/images/fried-rice.jpg");
    expect(recipe?.totalTimeMinutes).toBe(20);
    expect(recipe?.steps).toHaveLength(3);
  });

  it("returns null when the page has no JSON-LD Recipe", () => {
    const recipe = extractRecipeFromJsonLd(fixture("no-jsonld.html"), "https://example.com/stew");
    expect(recipe).toBeNull();
  });
});
