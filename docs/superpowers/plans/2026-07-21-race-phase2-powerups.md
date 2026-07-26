# Race Pivot — Phase 2 "Power-ups" Implementation Plan

> **For agentic workers:** executed inline in-session. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Turn the inert pickups into tactical power-ups: star = speed boost, heart = shield/extra-life, plus two new pickups — phase (pass through obstacles) and robot-trap (stun the robot). The robot values the helpful ones on its route.

**Architecture:** Player gains timed power-up state (`applySpeedBoost`, shield). Phase reuses the existing `enableObstaclePassing`/`canPassThroughObstacles`. Two new entity types (PhaseOrb, TrapItem) with new pixel sprites. LevelFactory sprinkles the new pickups by re-tagging a fraction of the existing star spawns, so no giant layout arrays are hand-edited. CollisionManager applies effects; RobotPlayer weights the helpful pickups and ignores the trap.

**Tech Stack:** TypeScript, p5.js (global mode), Vite, vitest.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-20-race-to-the-finish-design.md` (power-ups section). Branch `feature/race-powerups` off main.
- p5 global mode: never import p5. `game`, `sounds`, `music`, `images`, `customFont` are globals.
- `src/art/sprites.ts` stays pure data; every sprite row must be the same length, `.` transparent, other chars have palette entries (the existing `sprites.test.ts` enforces this — update its expected key list when adding sprites).
- Grid cell 32 px. Effects are cosmetic layers on the existing grid logic; collision geometry unchanged.
- Durations: speed boost 4000 ms (×1.6 speed), phase 3000 ms, robot trap stuns the robot 1000 ms. Shield: heart gives +1 life if below max, else a one-hit shield.
- The trap only fires when a **human** collects it (no-op if the robot does).
- Gates after each task: `npm run build`, `npx tsc --noEmit` clean, vitest suite green.
- Commit messages end with: `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`

---

### Task 1: Phase and trap sprites

**Files:** Modify `src/art/sprites.ts`, `src/art/sprites.test.ts`

- [ ] Add two 16×16 sprites to `SPRITES`: `phase` (a glowing portal ring) and `trap` (a spiky mine). Every row exactly 16 chars.
- [ ] Update `sprites.test.ts` expected-keys list to include `phase` and `trap` (the existing "exposes every sprite" test asserts the exact set).
- [ ] `npx vitest run src/art/sprites.test.ts` passes (rectangular-rows + palette tests validate the new grids).
- [ ] Commit.

### Task 2: PhaseOrb and TrapItem entities + level placement

**Files:** Create `src/phaseOrb.ts`, `src/trapItem.ts`; modify `src/levelfactory.ts`

**Interfaces produced:** `class PhaseOrb extends Entity` (32×32, draws `SPRITES.phase`), `class TrapItem extends Entity` (32×32, draws `SPRITES.trap`). Tiles 8 = phase, 9 = trap in `ENTITY_MAP`.

- [ ] Create the two entity classes (mirror `Star`: 32×32, `draw()` early-returns on `isRemoved`, calls `drawSprite`). PhaseOrb bobs slightly; TrapItem pulses — optional, keep simple.
- [ ] In `createEntitiesForLevel`, register `8: PhaseOrb`, `9: TrapItem`, and add a comment for 8/9. Re-tag a deterministic fraction of star (tile 2) spawns into phase/trap so levels get variety without editing layouts:
  ```
  // Reuse a slice of the star spawns for the new power-ups so every level has
  // speed/phase/trap variety without hand-editing the giant layout arrays.
  ```
  Every 4th star → PhaseOrb, every 4th-offset-by-2 → TrapItem, rest stay Star.
- [ ] Build + tsc clean.
- [ ] Commit.

### Task 3: Player power-up state (speed, shield)

**Files:** Modify `src/player.ts`

**Interfaces produced:** `applySpeedBoost(durationMs)`, `applyShield()`, `consumeShield(): boolean` (true + clears if a shield was up).

- [ ] Add `speedBoostUntil` and `hasShield` fields.
- [ ] `applySpeedBoost(ms)` sets the timestamp; a `speedFactor()` returns 1.6 while active else 1; in `update()` accumulate `this.moveTimer += deltaTime * this.speedFactor()` so a boost steps the snake faster (interpolation already follows the timer).
- [ ] `applyShield()` sets `hasShield = true`; `consumeShield()` returns and clears it.
- [ ] Build + tsc clean.
- [ ] Commit.

### Task 4: CollisionManager wiring

**Files:** Modify `src/collisionmanager.ts`

- [ ] `handleStarCollision` → `player.applySpeedBoost(4000)` + burst + star sound.
- [ ] `handleHeartCollision` → if `lives < maxLives` +1 life else `player.applyShield()`; burst + sound.
- [ ] Add `handlePhaseCollision(player, orb)` → `player.enableObstaclePassing(3000)` + cyan burst; remove orb.
- [ ] Add `handleTrapCollision(collector, trap)` → if collector is not a `RobotPlayer`, find the robot and `applyStun(1000)` + red burst + floatText "TRAPPED!"; remove trap.
- [ ] In `handleHazard`, before the cooldown/stun, if `player.consumeShield()` → absorb: no life loss, no stun, a white burst + brief flash, and return.
- [ ] `checkCollision`: add `instanceof PhaseOrb` and `instanceof TrapItem` branches.
- [ ] Build + tsc clean.
- [ ] Commit.

### Task 5: Robot values the new pickups

**Files:** Modify `src/robotplayer.ts`

- [ ] In `buildWorld`, treat `PhaseOrb` as a pickup (value 3, like a star) and `Heart` stays value 1; `TrapItem` is neither a pickup nor an obstacle for the robot (ignore it — it only helps the human). Star stays value 3.
- [ ] Build + tsc clean.
- [ ] Commit.

### Task 6: Browser verification + tuning

- [ ] Playtest: star gives a visible speed burst; heart adds a life (or a shield when full) and the shield absorbs one hit; phase orb lets the snake pass through a block for 3 s; trap stuns the robot. New sprites render. No console errors.
- [ ] Tune durations / speed factor / distribution density as needed; record changes.
- [ ] Commit any tuning.
