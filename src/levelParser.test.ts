import { describe, it, expect } from "vitest";
import { parseLevel, CHAR_TO_TILE } from "./levelParser";

describe("parseLevel", () => {
  it("maps each character to its tile number", () => {
    const grid = parseLevel([".#*HPGTFOX"]);
    expect(grid).toEqual([[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]]);
  });

  it("preserves rows and columns", () => {
    const grid = parseLevel([
      "###",
      ".*.",
      "..F",
    ]);
    expect(grid.length).toBe(3);
    expect(grid[0]).toEqual([1, 1, 1]);
    expect(grid[1]).toEqual([0, 2, 0]);
    expect(grid[2]).toEqual([0, 0, 7]);
  });

  it("throws on ragged rows", () => {
    expect(() => parseLevel(["###", "##"])).toThrow(/same length/i);
  });

  it("throws on an unknown character", () => {
    expect(() => parseLevel(["#?#"])).toThrow(/unknown/i);
  });

  it("exposes the char map for authoring reference", () => {
    expect(CHAR_TO_TILE["."]).toBe(0);
    expect(CHAR_TO_TILE["F"]).toBe(7);
    expect(CHAR_TO_TILE["O"]).toBe(8);
    expect(CHAR_TO_TILE["X"]).toBe(9);
  });
});
