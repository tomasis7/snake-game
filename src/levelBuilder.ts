// Builds the race levels as number[][] grids. Two lanes separated by a central
// wall: player 1 races the upper lane (line row 6), the robot the lower (row 18).
//
// Fairness: the validator counts only walls/tetris as impassable, so mirroring
// ONLY the hard-block "gates" about the divider guarantees the two lanes have
// equal minimum-turn cost — while power-ups and soft hazards (plants/ghosts) are
// placed freely per lane, so the fields look and play differently but tie
// mathematically. Power-up distances off each lane's line follow the movement
// model: a speed boost is worth 8 cells, so a detour of d≤3 rows pays, d≥5 is
// bait that loses the race.

export const H = 25;
export const DIVIDER = 12;
export const UPPER_LINE = 6; // player 1 start row
export const LOWER_LINE = 18; // robot start row
const UPPER_TOP = 1;
const UPPER_BOTTOM = 11;
const LOWER_TOP = 13;
const LOWER_BOTTOM = 23;
const START_CLEAR = 14; // columns kept fully open at the start
const FINISH_W = 2;

const EMPTY = 0;
const WALL = 1;
const TETRIS = 6;
const FINISH = 7;

export interface GateSpec {
  col: number;
  gapRow: number; // top row of the gap in the UPPER lane
  gapH: number; // gap height (rows the snake can pass through)
  tile?: number; // WALL or TETRIS (appearance only)
}

export interface ItemSpec {
  row: number;
  col: number;
  tile: number; // 2 speed, 3 heart, 4 plant, 5 ghost, 8 phase, 9 trap
}

export interface LevelSpec {
  width: number;
  gates: GateSpec[]; // mirrored into both lanes
  upperItems: ItemSpec[]; // placed as-is (upper lane / anywhere)
  lowerItems: ItemSpec[];
}

function blankGrid(width: number): number[][] {
  const g = Array.from({ length: H }, () => new Array<number>(width).fill(EMPTY));
  for (let c = 0; c < width; c++) {
    g[0][c] = WALL;
    g[H - 1][c] = WALL;
    g[DIVIDER][c] = WALL;
  }
  return g;
}

function stampFinish(g: number[][], width: number): void {
  for (let r = 1; r < H - 1; r++) {
    if (r === DIVIDER) continue;
    for (let c = width - FINISH_W; c < width; c++) g[r][c] = FINISH;
  }
}

// Mirror a gap in the upper lane to the equivalent gap in the lower lane, so
// both lanes cost the same number of turns to thread.
function stampGate(g: number[][], gate: GateSpec): void {
  const tile = gate.tile ?? TETRIS;
  const { col, gapRow, gapH } = gate;
  for (let r = UPPER_TOP; r <= UPPER_BOTTOM; r++) {
    if (r >= gapRow && r < gapRow + gapH) continue;
    g[r][col] = tile;
  }
  const lowerGapRow = 24 - (gapRow + gapH - 1); // mirror about the divider
  for (let r = LOWER_TOP; r <= LOWER_BOTTOM; r++) {
    if (r >= lowerGapRow && r < lowerGapRow + gapH) continue;
    g[r][col] = tile;
  }
}

export function buildLevel(spec: LevelSpec): number[][] {
  const g = blankGrid(spec.width);
  for (const gate of spec.gates) {
    if (gate.col < START_CLEAR || gate.col >= spec.width - FINISH_W) continue;
    stampGate(g, gate);
  }
  stampFinish(g, spec.width);
  for (const it of [...spec.upperItems, ...spec.lowerItems]) {
    if (it.col >= 0 && it.col < spec.width && it.row > 0 && it.row < H - 1) {
      g[it.row][it.col] = it.tile;
    }
  }
  return g;
}

// Tiles for readability in the specs below.
const SPEED = 2;
const HEART = 3;
const PLANT = 4;
const GHOST = 5;
const PHASE = 8;
const TRAP = 9;

// ---- Level 1: Teach ----------------------------------------------------------
// Open lanes; two worth-it boosts (d=2), one bait boost (d=5), and a phase orb
// on the line just before a thick wall whose only gap forces a real detour.
const LEVEL1: LevelSpec = {
  width: 130,
  gates: [
    // A thick wall with its gap 3 rows off the line -> ~3-turn detour, or phase
    // straight through with the orb placed on the line at col 86.
    { col: 90, gapRow: 9, gapH: 2, tile: TETRIS },
    { col: 91, gapRow: 9, gapH: 2, tile: TETRIS },
    { col: 92, gapRow: 9, gapH: 2, tile: TETRIS },
  ],
  upperItems: [
    { row: UPPER_LINE - 2, col: 34, tile: SPEED }, // d=2, worth it
    { row: UPPER_LINE + 2, col: 60, tile: SPEED }, // d=2, worth it
    { row: UPPER_TOP, col: 48, tile: SPEED }, // d=5, bait
    { row: UPPER_LINE, col: 86, tile: PHASE }, // on the line before the wall
    { row: UPPER_LINE - 2, col: 110, tile: HEART },
  ],
  lowerItems: [
    { row: LOWER_LINE + 2, col: 34, tile: SPEED },
    { row: LOWER_LINE - 2, col: 60, tile: SPEED },
    { row: LOWER_BOTTOM, col: 48, tile: SPEED }, // d=5 bait (mirrored side)
    { row: LOWER_LINE, col: 86, tile: PHASE },
    { row: LOWER_LINE + 2, col: 110, tile: HEART },
  ],
};

// ---- Level 2: Complicate -----------------------------------------------------
// A slalom of gates (marginal detours), a plant-lined short route with a heart,
// boosts mixing d=3 (worth) and d=5 (bait), and a phase-gate.
const LEVEL2: LevelSpec = {
  width: 130,
  gates: [
    { col: 30, gapRow: 8, gapH: 3, tile: TETRIS },
    { col: 48, gapRow: 3, gapH: 3, tile: WALL },
    { col: 70, gapRow: 8, gapH: 2, tile: TETRIS },
    { col: 96, gapRow: 5, gapH: 2, tile: WALL },
    { col: 97, gapRow: 5, gapH: 2, tile: WALL },
  ],
  upperItems: [
    { row: UPPER_LINE - 3, col: 40, tile: SPEED }, // d=3, worth it
    { row: UPPER_TOP, col: 58, tile: SPEED }, // d=5, bait
    { row: UPPER_LINE, col: 78, tile: PLANT }, // hazard on the short line
    { row: UPPER_LINE - 1, col: 74, tile: HEART }, // shield/heart to survive it
    { row: UPPER_LINE, col: 92, tile: PHASE },
    { row: UPPER_LINE + 3, col: 112, tile: SPEED },
  ],
  lowerItems: [
    { row: LOWER_LINE + 3, col: 40, tile: SPEED },
    { row: LOWER_BOTTOM, col: 58, tile: SPEED }, // bait
    { row: LOWER_LINE, col: 78, tile: GHOST }, // different hazard, same idea
    { row: LOWER_LINE + 1, col: 74, tile: HEART },
    { row: LOWER_LINE, col: 92, tile: PHASE },
    { row: LOWER_LINE - 3, col: 112, tile: SPEED },
  ],
};

// ---- Level 3: Master ---------------------------------------------------------
// Dense tight gates, lots of bait, hazard gauntlet, a phase-gate, and a trap on
// each lane's line.
const LEVEL3: LevelSpec = {
  width: 130,
  gates: [
    { col: 26, gapRow: 8, gapH: 2, tile: TETRIS },
    { col: 40, gapRow: 2, gapH: 2, tile: WALL },
    { col: 54, gapRow: 9, gapH: 2, tile: TETRIS },
    { col: 68, gapRow: 3, gapH: 2, tile: WALL },
    { col: 88, gapRow: 6, gapH: 2, tile: TETRIS },
    { col: 89, gapRow: 6, gapH: 2, tile: TETRIS },
    { col: 106, gapRow: 9, gapH: 2, tile: WALL },
  ],
  upperItems: [
    { row: UPPER_LINE - 2, col: 34, tile: SPEED }, // worth
    { row: UPPER_TOP, col: 46, tile: SPEED }, // bait
    { row: UPPER_LINE + 4, col: 60, tile: SPEED }, // marginal
    { row: UPPER_LINE, col: 72, tile: PLANT },
    { row: UPPER_LINE, col: 73, tile: PLANT },
    { row: UPPER_LINE - 1, col: 70, tile: HEART },
    { row: UPPER_LINE, col: 84, tile: PHASE },
    { row: UPPER_LINE + 2, col: 100, tile: TRAP }, // stun the robot
  ],
  lowerItems: [
    { row: LOWER_LINE + 2, col: 34, tile: SPEED },
    { row: LOWER_BOTTOM, col: 46, tile: SPEED }, // bait
    { row: LOWER_LINE - 4, col: 60, tile: SPEED },
    { row: LOWER_LINE, col: 72, tile: GHOST },
    { row: LOWER_LINE, col: 73, tile: GHOST },
    { row: LOWER_LINE + 1, col: 70, tile: HEART },
    { row: LOWER_LINE, col: 84, tile: PHASE },
    { row: LOWER_LINE - 2, col: 100, tile: TRAP },
  ],
};

export const RACE_LEVEL_1 = buildLevel(LEVEL1);
export const RACE_LEVEL_2 = buildLevel(LEVEL2);
export const RACE_LEVEL_3 = buildLevel(LEVEL3);
