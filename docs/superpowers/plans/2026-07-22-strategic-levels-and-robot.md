# Redesign Levels + Smarter Robot: Strategic Racing

## Context

The game is now a race to the right-side finish, but the 3 levels are leftover
collectathon scatter (25×264 int grids of random tetris blocks) with no racing
intent, and the robot greedily grabs the nearest valuable pickup. The user wants
**strategy grounded in math**:

- **Straight is fastest.** Every vertical move is a step with zero forward
  progress, so a power-up `d` rows off your line costs ~`2d` cells of race. A
  speed boost is only worth a fixed amount of forward progress, so there's a
  break-even distance — chasing a far boost literally makes you *slower*. The
  player (and robot) must weigh each detour's ROI.
- **Fairness.** The two snakes start on different rows (player 1 row 6, robot
  row 18). Their fields may *look* different but must be **mathematically equal
  in minimal-turn distance to the goal**, proven by a validator.
- **A smarter robot** that does this same ROI math instead of greedy grabbing.

Outcome: 3 hand-authored, escalating, provably-fair levels where the optimal
line is "run straight, detour only for positive-ROI power-ups," contested by a
robot that plays that same strategy.

## The movement-cost model (the math)

The snake steps one cell every **300 ms** normally (`moveTimer` runs −100→200 in
`src/player.ts`); a speed boost (`speedFactor()` ×1.6) makes it **187.5 ms/cell**.
A vertical step advances 0 cells toward the goal.

- **Detour cost:** visiting a pickup `d` rows off your through-line and returning
  costs `2d` forward-cells.
- **Speed boost value:** over its 4 s, boosted travel = 4000/187.5 = 21.3 cells
  vs normal 13.3 → **+8 cells**. Break-even detour `d = 4`; **worth it if d ≤ 3,
  marginal at 4, bait at ≥ 5** (grabbing it loses the race — exactly the intended
  tension).
- **Phase orb (3 s):** lets you pass straight through ~10 cells of wall instead of
  going around; worth a small detour when the go-around cost is high.
- **Robot trap:** stuns the robot 1 s ≈ robot loses ~3.3 cells; worth a ≤1-row
  detour when the race is close.
- **Shield/heart:** unlocks a hazard-lined short route that saves `k` cells; worth
  it when `k` exceeds the detour to the shield.

These constants live in one pure module, `src/movementModel.ts` (new), reused by
the robot AI and the level validator so the game and its levels agree on the math.
Power-up magnitudes (boost ×1.6/4 s etc.) may be tuned there so break-even lands
on clean cell counts.

## Fairness: equal-cost dual fields + validator

Cost metric = **minimal turns (vertical steps)** on the optimal path to the
finish. Both starts must tie.

- `src/levelValidator.ts` (new, pure, tested): BFS from each start counting the
  minimum vertical steps to reach the finish column; returns
  `{ reachableFrom1, reachableFrom2, turns1, turns2, balanced }`. A unit test
  asserts all 3 levels are reachable and `turns1 === turns2`.
- Author levels from **equal-cost challenge-block pairs**: each column-range gets
  a top motif (player 1's band, around row 6) and a bottom motif (robot's band,
  around row 18) that look different but cost the same turns — e.g. "over a
  2-wall" vs "under a 2-wall" (both 2 turns), or mirrored slaloms. The validator
  is the safety net that catches any imbalance.

## Smarter robot (detour-ROI targeting)

Today `decideDirection`/`buildWorld` (`src/ai/pathfinding.ts`, `src/robotplayer.ts`)
pick the nearest pickup by `distance/value`. Replace with ROI:

- Default target = straight right (the fastest line) / the finish.
- For each visible power-up, compute `netCells = value − 2·offLineDistance` using
  `movementModel` (speed = 8, phase = go-around-cost, trap = 0 for the robot).
  Pursue the best **positive-net** power-up only; otherwise run straight.
- Keep the existing survival rule (never fall behind the kill line) and obstacle
  avoidance. Ignore traps and bait (negative net) — like a smart human.

This is pure logic in `pathfinding.ts` (unit-tested: picks a d=2 boost, ignores a
d=6 boost, takes a phase-gated shortcut, refuses a losing detour).

## Readable level authoring (ASCII)

Replace the giant int arrays with legible text so levels are intentional and
editable:

- `src/levelParser.ts` (new, pure, tested): each level is an array of equal-length
  strings; chars → tile ints (`.`=empty, `#`=block, `T`=tetris, `*`=star/speed,
  `H`=heart, `O`=phase, `X`=trap, `P`=plant, `G`=ghost, `F`=finish). Returns the
  `number[][]` that `createEntitiesForLevel` already consumes.
- `src/levelfactory.ts`: replace `level1/2/3` int literals with parsed ASCII
  levels (~130 cols × 25 rows), keep `getLevelConfig`. **Remove** the Phase-2
  star→phase/trap auto-conversion in `createEntitiesForLevel` — power-ups are now
  placed deliberately in the ASCII (tiles 2/3/8/9 map directly).

## The 3 levels (escalation), authored + validated

- **L1 – Teach:** open straight lane; 2–3 obvious worth-it boosts (d≤3); one
  phase-gated shortcut that clearly pays; gentle. Robot mistake 0.25.
- **L2 – Complicate:** marginal boosts (d=3–4) mixed with bait (d=5–6); a
  hazard-lined short route with a shield nearby; forced routing around walls.
  Robot mistake 0.10.
- **L3 – Master:** dense bait, tight phase-gates, hazard gauntlets, a trap on the
  robot's line; demands precise ROI judgment. Robot mistake 0 + ROI targeting.

All three built from equal-cost block pairs and passed through the validator.

## Critical files

- New: `src/movementModel.ts`, `src/levelParser.ts`, `src/levelValidator.ts`
  (+ their `.test.ts`).
- Modify: `src/ai/pathfinding.ts` (ROI targeting), `src/robotplayer.ts` (feed
  power-up types + model), `src/levelfactory.ts` (ASCII levels, drop the
  auto-conversion), possibly `src/player.ts`/`src/collisionmanager.ts` (tune
  boost magnitude/duration to match the model).
- Unaffected: `RaceManager`, `camera.ts` (zoom-to-fit already shows the full
  height so vertical detours are visible), sprites, effects.

## Implementation phases

1. **Model + smarter robot:** `movementModel.ts`, ROI targeting in
   `pathfinding.ts`/`robotplayer.ts`, unit tests. (No visible level change yet;
   robot gets strategic on the current levels.)
2. **Authoring tooling:** `levelParser.ts` + `levelValidator.ts` + tests; wire
   `levelfactory` to parse ASCII; drop the star-conversion hack.
3. **Content:** author L1–L3 as equal-cost ASCII, validate (fairness +
   reachability), browser playtest, tune the math/placements.

## Verification

- **Unit tests (vitest):** movement-model break-even math; validator proves each
  level reachable + `turns1===turns2`; ROI targeting picks close boosts / ignores
  far ones / takes phase shortcuts / refuses losing detours; parser round-trips
  ASCII→grid.
- **Browser (chrome-devtools MCP):** on each level, confirm straight-running is
  viable, a near boost pays off while a far one doesn't (measure finish time with
  vs without the detour), the robot runs mostly straight and only detours for
  positive-ROI pickups, and both racers' optimal paths feel equally hard. Tune
  boost value / bait distances so decisions are close, not obvious.
- Build + `tsc --noEmit` clean after each phase.
