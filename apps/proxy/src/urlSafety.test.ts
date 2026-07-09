import { describe, expect, it } from "vitest";
import { assertSafeRecipeUrl } from "./urlSafety";

describe("assertSafeRecipeUrl", () => {
  it("allows a normal https recipe URL", () => {
    expect(() => assertSafeRecipeUrl("https://example.com/recipes/chili")).not.toThrow();
  });

  it("rejects non-http(s) protocols", () => {
    expect(() => assertSafeRecipeUrl("file:///etc/passwd")).toThrow();
    expect(() => assertSafeRecipeUrl("ftp://example.com/x")).toThrow();
  });

  it("rejects loopback and private IP literals", () => {
    expect(() => assertSafeRecipeUrl("http://127.0.0.1/")).toThrow();
    expect(() => assertSafeRecipeUrl("http://localhost/")).toThrow();
    expect(() => assertSafeRecipeUrl("http://10.0.0.5/")).toThrow();
    expect(() => assertSafeRecipeUrl("http://192.168.1.1/")).toThrow();
    expect(() => assertSafeRecipeUrl("http://169.254.169.254/latest/meta-data")).toThrow();
  });

  it("rejects malformed URLs", () => {
    expect(() => assertSafeRecipeUrl("not a url")).toThrow();
  });
});
