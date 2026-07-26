// Readable level authoring: a level is an array of equal-length strings, one
// per grid row, where each character is a tile. Parsed into the number[][] grid
// that LevelFactory.createEntitiesForLevel already consumes. Pure — no p5.
//
//   .  empty        *  star (speed boost)   T  tetris block
//   #  wall block   H  heart (life/shield)  F  finish (win block)
//   P  plant        G  ghost                O  phase orb
//   X  robot trap
export const CHAR_TO_TILE: Record<string, number> = {
  ".": 0,
  "#": 1,
  "*": 2,
  "H": 3,
  "P": 4,
  "G": 5,
  "T": 6,
  "F": 7,
  "O": 8,
  "X": 9,
};

export function parseLevel(rows: string[]): number[][] {
  const width = rows.length > 0 ? rows[0].length : 0;
  return rows.map((row, r) => {
    if (row.length !== width) {
      throw new Error(
        `Level rows must be the same length: row ${r} is ${row.length}, expected ${width}`
      );
    }
    return [...row].map((ch, c) => {
      const tile = CHAR_TO_TILE[ch];
      if (tile === undefined) {
        throw new Error(`Unknown level character "${ch}" at row ${r}, col ${c}`);
      }
      return tile;
    });
  });
}
