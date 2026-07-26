import { describe, it, expect } from "vitest";
import {
  AIWorld,
  cellKey,
  bfsFirstStep,
  fallbackDir,
  decideDirection,
} from "./pathfinding";

function makeWorld(blockedCells: [number, number][] = []): AIWorld {
  const blocked = new Set<string>();
  for (const [col, row] of blockedCells) blocked.add(cellKey(col, row));
  return { blocked, minCol: 0, maxCol: 20, minRow: 0, maxRow: 10 };
}

const RIGHT = { dx: 1, dy: 0 };

describe("bfsFirstStep", () => {
  it("steps right toward a target on the same row", () => {
    const world = makeWorld();
    const step = bfsFirstStep(world, { col: 2, row: 5 }, { col: 8, row: 5 }, RIGHT);
    expect(step).toEqual({ dx: 1, dy: 0 });
  });

  it("routes around a wall between start and target", () => {
    // Vertical wall at col 4, rows 3..7; start row 5 -> must go up or down first
    const wall: [number, number][] = [];
    for (let row = 3; row <= 7; row++) wall.push([4, row]);
    const world = makeWorld(wall);
    const step = bfsFirstStep(world, { col: 3, row: 5 }, { col: 8, row: 5 }, RIGHT);
    expect(step).not.toBeNull();
    expect(step!.dx === 0 && (step!.dy === 1 || step!.dy === -1)).toBe(true);
  });

  it("returns null when the target is unreachable", () => {
    // Box the start completely
    const world = makeWorld([
      [4, 5], [6, 5], [5, 4], [5, 6],
    ]);
    const step = bfsFirstStep(world, { col: 5, row: 5 }, { col: 10, row: 5 }, RIGHT);
    expect(step).toBeNull();
  });

  it("never reverses direction", () => {
    // Target directly behind while moving right
    const world = makeWorld();
    const step = bfsFirstStep(world, { col: 5, row: 5 }, { col: 2, row: 5 }, RIGHT);
    // Must not be { dx: -1, dy: 0 } as the FIRST step
    expect(step).not.toEqual({ dx: -1, dy: 0 });
  });

  it("returns null when the target cell itself is blocked", () => {
    const world = makeWorld([[8, 5]]);
    const step = bfsFirstStep(world, { col: 5, row: 5 }, { col: 8, row: 5 }, RIGHT);
    expect(step).toBeNull();
  });
});

describe("fallbackDir", () => {
  it("prefers moving right when free", () => {
    const world = makeWorld();
    expect(fallbackDir(world, { col: 5, row: 5 }, RIGHT)).toEqual({ dx: 1, dy: 0 });
  });

  it("dodges when right is blocked", () => {
    const world = makeWorld([[6, 5]]);
    const d = fallbackDir(world, { col: 5, row: 5 }, RIGHT);
    expect(d.dx).toBe(0);
    expect(Math.abs(d.dy)).toBe(1);
  });

  it("keeps current direction when completely boxed in", () => {
    const world = makeWorld([[4, 5], [6, 5], [5, 4], [5, 6]]);
    expect(fallbackDir(world, { col: 5, row: 5 }, RIGHT)).toEqual(RIGHT);
  });
});

describe("decideDirection (ROI)", () => {
  it("chases a close boost that beats its detour cost", () => {
    const world = makeWorld();
    // Boost 2 rows up (net 8 - 4 = 4 > 0): deviate up toward it.
    const d = decideDirection(world, { col: 2, row: 5 }, RIGHT, [
      { pos: { col: 2, row: 3 }, value: 8 },
    ]);
    expect(d).toEqual({ dx: 0, dy: -1 });
  });

  it("ignores a far boost whose detour costs more than it is worth", () => {
    const world = makeWorld();
    // Boost 5 rows down (net 8 - 10 = -2 < 0): run straight.
    const d = decideDirection(world, { col: 2, row: 5 }, RIGHT, [
      { pos: { col: 2, row: 10 }, value: 8 },
    ]);
    expect(d).toEqual({ dx: 1, dy: 0 });
  });

  it("prefers the higher-net pickup", () => {
    const world = makeWorld();
    // Up: 2 off, net 4. Down: 1 off, net 6 -> down wins.
    const d = decideDirection(world, { col: 5, row: 5 }, RIGHT, [
      { pos: { col: 5, row: 3 }, value: 8 },
      { pos: { col: 5, row: 6 }, value: 8 },
    ]);
    expect(d).toEqual({ dx: 0, dy: 1 });
  });

  it("runs straight when no pickup is worth a detour", () => {
    const world = makeWorld();
    const d = decideDirection(world, { col: 5, row: 5 }, RIGHT, [
      { pos: { col: 7, row: 10 }, value: 8 }, // 5 off-line, net -2
    ]);
    expect(d).toEqual({ dx: 1, dy: 0 });
  });

  it("ignores pickups behind and pushes right", () => {
    const world = makeWorld();
    const d = decideDirection(world, { col: 10, row: 5 }, RIGHT, [
      { pos: { col: 2, row: 5 }, value: 8 },
    ]);
    expect(d).toEqual({ dx: 1, dy: 0 });
  });

  it("steals a break-even pickup sitting next to the rival head", () => {
    const world = makeWorld();
    // Both 4 off-line (net 0); the one by the rival gets +2 and wins.
    const d = decideDirection(
      world,
      { col: 10, row: 5 },
      RIGHT,
      [
        { pos: { col: 10, row: 1 }, value: 8 },
        { pos: { col: 10, row: 9 }, value: 8 },
      ],
      { col: 10, row: 10 }
    );
    expect(d).toEqual({ dx: 0, dy: 1 });
  });
});
