import { describe, expect, it } from "vitest";
import { parseIsoDurationToMinutes } from "./isoDuration";

describe("parseIsoDurationToMinutes", () => {
  it("parses hours and minutes", () => {
    expect(parseIsoDurationToMinutes("PT1H30M")).toBe(90);
  });

  it("parses minutes only", () => {
    expect(parseIsoDurationToMinutes("PT45M")).toBe(45);
  });

  it("parses hours only", () => {
    expect(parseIsoDurationToMinutes("PT2H")).toBe(120);
  });

  it("rounds seconds into minutes", () => {
    expect(parseIsoDurationToMinutes("PT1M30S")).toBe(2);
  });

  it("returns undefined for missing or malformed input", () => {
    expect(parseIsoDurationToMinutes(undefined)).toBeUndefined();
    expect(parseIsoDurationToMinutes("not-a-duration")).toBeUndefined();
    expect(parseIsoDurationToMinutes("PT0M")).toBeUndefined();
  });
});
