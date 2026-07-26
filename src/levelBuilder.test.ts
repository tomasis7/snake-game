import { describe, it, expect } from "vitest";
import {
  RACE_LEVEL_1,
  RACE_LEVEL_2,
  RACE_LEVEL_3,
  UPPER_LINE,
  LOWER_LINE,
} from "./levelBuilder";
import { validateLevel } from "./levelValidator";

// Snakes start at column 4 (x=144 → col 4) on their lane's line.
const START_COL = 4;
const levels = [
  ["level 1", RACE_LEVEL_1],
  ["level 2", RACE_LEVEL_2],
  ["level 3", RACE_LEVEL_3],
] as const;

describe("race levels are fair and completable", () => {
  it.each(levels)("%s: both lanes reach the finish with equal minimal turns", (_name, grid) => {
    const res = validateLevel(
      grid,
      { row: UPPER_LINE, col: START_COL },
      { row: LOWER_LINE, col: START_COL }
    );
    expect(res.reachable1).toBe(true);
    expect(res.reachable2).toBe(true);
    expect(res.turns1).toBe(res.turns2); // provably fair
    expect(res.balanced).toBe(true);
  });

  it.each(levels)("%s: has a finish column and border/divider walls", (_name, grid) => {
    const w = grid[0].length;
    expect(grid[0].every((t) => t === 1)).toBe(true); // top border
    expect(grid[24].every((t) => t === 1)).toBe(true); // bottom border
    expect(grid[12].every((t) => t === 1)).toBe(true); // divider
    // A finish tile (7) exists in the last column of a playable row.
    expect(grid[UPPER_LINE][w - 1]).toBe(7);
    expect(grid[LOWER_LINE][w - 1]).toBe(7);
  });
});
