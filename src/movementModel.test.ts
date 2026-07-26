import { describe, it, expect } from "vitest";
import {
  speedBoostValueCells,
  detourCostCells,
  detourNetCells,
  trapValueCells,
  breakEvenDetourRows,
} from "./movementModel";

describe("movement cost model", () => {
  it("values a speed boost at 8 forward cells", () => {
    expect(speedBoostValueCells()).toBeCloseTo(8, 5);
  });

  it("charges 2 cells per off-line row for a detour", () => {
    expect(detourCostCells(0)).toBe(0);
    expect(detourCostCells(3)).toBe(6);
    expect(detourCostCells(5)).toBe(10);
  });

  it("nets positive for a close boost and negative for a far one", () => {
    const v = speedBoostValueCells();
    expect(detourNetCells(v, 2)).toBeGreaterThan(0); // 8-4 = 4
    expect(detourNetCells(v, 3)).toBeGreaterThan(0); // 8-6 = 2
    expect(detourNetCells(v, 4)).toBe(0); // break-even
    expect(detourNetCells(v, 5)).toBeLessThan(0); // 8-10 = -2, bait
  });

  it("breaks even for the boost at 4 off-line rows", () => {
    expect(breakEvenDetourRows(speedBoostValueCells())).toBe(4);
  });

  it("values a trap at the cells the robot loses while stunned", () => {
    expect(trapValueCells()).toBeCloseTo(3.333, 2);
  });
});
