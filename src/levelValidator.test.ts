import { describe, it, expect } from "vitest";
import { minTurnsToFinish, validateLevel } from "./levelValidator";
import { parseLevel } from "./levelParser";

describe("minTurnsToFinish", () => {
  it("is 0 for a clear straight shot to the finish", () => {
    const grid = parseLevel([".....F", ".....F", ".....F"]);
    expect(minTurnsToFinish(grid, { row: 1, col: 0 })).toBe(0);
  });

  it("counts the vertical steps forced by a wall", () => {
    // Wall at col 2 blocks rows 0-1; must drop to row 2 (2 down steps).
    const grid = parseLevel(["..#..F", "..#..F", ".....F"]);
    expect(minTurnsToFinish(grid, { row: 0, col: 0 })).toBe(2);
  });

  it("returns null when the finish is walled off", () => {
    const grid = parseLevel([".#..F", ".#..F", ".#..F"]);
    // Full vertical wall at col 1 with no gap: unreachable.
    expect(minTurnsToFinish(grid, { row: 0, col: 0 })).toBeNull();
  });
});

describe("validateLevel", () => {
  it("is balanced when both starts cost the same turns", () => {
    // Mirror-symmetric wall: top start goes down 2, bottom start goes up 2.
    const grid = parseLevel([
      "..#..F",
      "..#..F",
      ".....F",
      "..#..F",
      "..#..F",
    ]);
    const res = validateLevel(grid, { row: 0, col: 0 }, { row: 4, col: 0 });
    expect(res.turns1).toBe(2);
    expect(res.turns2).toBe(2);
    expect(res.balanced).toBe(true);
  });

  it("is unbalanced when one start has an easier path", () => {
    // Top must detour 2; bottom row is already clear (0).
    const grid = parseLevel([
      "..#..F",
      "..#..F",
      ".....F",
    ]);
    const res = validateLevel(grid, { row: 0, col: 0 }, { row: 2, col: 0 });
    expect(res.turns1).toBe(2);
    expect(res.turns2).toBe(0);
    expect(res.balanced).toBe(false);
  });

  it("is not balanced when neither start can reach a sealed finish", () => {
    // Full vertical wall at col 2 seals the finish column off from both starts.
    const grid = parseLevel(["..#F", "..#F", "..#F"]);
    const res = validateLevel(grid, { row: 0, col: 0 }, { row: 2, col: 0 });
    expect(res.reachable1).toBe(false);
    expect(res.reachable2).toBe(false);
    expect(res.balanced).toBe(false);
  });
});
