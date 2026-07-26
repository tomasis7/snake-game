// Fairness + reachability check. The cost that must match between the two
// racers is the MINIMUM NUMBER OF TURNS (vertical steps) on an optimal path to
// the finish: rightward progress is free, only detours cost. Pure — unit-tested.
//
// Computed with a 0-1 BFS: moving right costs 0 turns, moving up/down costs 1.
// Walls and tetris blocks are impassable; hazards (plant/ghost) are passable
// (they cost life, not routing), matching how a smart path treats them.

const BLOCK = 1;
const TETRIS = 6;
const FINISH = 7;

export interface Start {
  row: number;
  col: number;
}

export interface ValidationResult {
  reachable1: boolean;
  reachable2: boolean;
  turns1: number | null;
  turns2: number | null;
  balanced: boolean;
}

function isBlocked(grid: number[][], r: number, c: number): boolean {
  return grid[r][c] === BLOCK || grid[r][c] === TETRIS;
}

// Minimum vertical steps to reach any finish cell, or null if unreachable.
export function minTurnsToFinish(grid: number[][], start: Start): number | null {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  if (h === 0 || w === 0) return null;

  const dist = Array.from({ length: h }, () => new Array(w).fill(Infinity));
  // 0-1 BFS deque: right (weight 0) goes to the front, up/down (weight 1) to
  // the back. Left is never useful for a rightward goal, so it's omitted. Run to
  // completion, then take the min distance over all finish cells.
  const deque: Array<[number, number]> = [];
  dist[start.row][start.col] = 0;
  deque.push([start.row, start.col]);

  while (deque.length > 0) {
    const [r, c] = deque.shift()!;
    const d = dist[r][c];
    const moves: Array<[number, number, number]> = [
      [r, c + 1, 0], // right
      [r - 1, c, 1], // up
      [r + 1, c, 1], // down
    ];
    for (const [nr, nc, wgt] of moves) {
      if (nr < 0 || nr >= h || nc < 0 || nc >= w) continue;
      if (isBlocked(grid, nr, nc)) continue;
      const nd = d + wgt;
      if (nd < dist[nr][nc]) {
        dist[nr][nc] = nd;
        if (wgt === 0) deque.unshift([nr, nc]);
        else deque.push([nr, nc]);
      }
    }
  }

  let best = Infinity;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (grid[r][c] === FINISH) best = Math.min(best, dist[r][c]);
    }
  }
  return best === Infinity ? null : best;
}

// Validates that both starts can reach the finish with equal minimal turns.
export function validateLevel(
  grid: number[][],
  start1: Start,
  start2: Start
): ValidationResult {
  const turns1 = minTurnsToFinish(grid, start1);
  const turns2 = minTurnsToFinish(grid, start2);
  const reachable1 = turns1 !== null;
  const reachable2 = turns2 !== null;
  return {
    reachable1,
    reachable2,
    turns1,
    turns2,
    balanced: reachable1 && reachable2 && turns1 === turns2,
  };
}
