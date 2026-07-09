import { normalizeWebViewResult } from "./normalizeWebViewResult";

describe("normalizeWebViewResult", () => {
  it("normalizes a well-formed heuristic result", () => {
    const recipe = normalizeWebViewResult(
      {
        title: "Skillet Cornbread",
        ingredients: ["1 cup cornmeal", "1 cup flour"],
        steps: ["Mix dry ingredients.", "Bake at 425F."],
        imageUrl: "https://example.com/cornbread.jpg",
      },
      "https://www.example.com/cornbread",
    );

    expect(recipe).not.toBeNull();
    expect(recipe?.title).toBe("Skillet Cornbread");
    expect(recipe?.sourceName).toBe("example.com");
    expect(recipe?.ingredients).toHaveLength(2);
  });

  it("returns null for null input (heuristic found nothing)", () => {
    expect(normalizeWebViewResult(null, "https://example.com/x")).toBeNull();
  });

  it("returns null when required fields are missing", () => {
    const recipe = normalizeWebViewResult({ title: "Untitled", ingredients: [], steps: [] }, "https://example.com/x");
    expect(recipe).toBeNull();
  });
});
