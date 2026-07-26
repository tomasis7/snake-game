// The strategy math, in one place. Everything is measured in CELLS (32px grid
// units) of forward progress toward the goal. Pure — shared by the robot AI and
// the level validator so the game and its levels agree on the trade-offs.
//
// A snake steps one cell every MS_PER_CELL normally (player moveTimer runs
// -100..200); a vertical step advances 0 cells toward the goal, so a detour is
// pure opportunity cost. A speed boost is worth a fixed number of forward cells,
// which gives every pickup a break-even distance: chase one further than that
// and grabbing it actually loses the race.

export const MS_PER_CELL = 300;
export const SPEED_BOOST_FACTOR = 1.6;
export const SPEED_BOOST_MS = 4000;
export const PHASE_MS = 3000;
export const TRAP_STUN_MS = 1000;

// Forward cells gained by taking a speed boost versus not, over its duration.
// Rounded to 2 dp so the break-even math is exact (dodges float drift).
export function speedBoostValueCells(): number {
  const boostedCells = SPEED_BOOST_MS / (MS_PER_CELL / SPEED_BOOST_FACTOR);
  const normalCells = SPEED_BOOST_MS / MS_PER_CELL;
  return Math.round((boostedCells - normalCells) * 100) / 100;
}

// A pickup `offLineRows` off the through-line costs this many forward cells to
// fetch and return (up and back).
export function detourCostCells(offLineRows: number): number {
  return 2 * offLineRows;
}

// Net forward cells from grabbing a pickup worth `valueCells` that sits
// `offLineRows` off the line. Positive = worth the detour.
export function detourNetCells(valueCells: number, offLineRows: number): number {
  return valueCells - detourCostCells(offLineRows);
}

// The largest off-line distance still worth a detour for a pickup of this value.
export function breakEvenDetourRows(valueCells: number): number {
  return Math.floor(valueCells / 2);
}

// Forward cells the robot loses while stunned by a trap.
export function trapValueCells(): number {
  return TRAP_STUN_MS / MS_PER_CELL;
}
