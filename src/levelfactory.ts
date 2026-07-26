import { Entity } from "./entity";
import { Block } from "./block";
import { Star } from "./star";
import { Heart } from "./heart";
import { Plant } from "./plant";
import { Ghost } from "./ghost";
import { TetrisBlock } from "./tetrisBlocks";
import { WinBlock } from "./winBlock";
import { PhaseOrb } from "./phaseOrb";
import { TrapItem } from "./trapItem";
import {
  RACE_LEVEL_1,
  RACE_LEVEL_2,
  RACE_LEVEL_3,
} from "./levelBuilder";

export interface LevelConfig {
  layout: number[][];
  scrollSpeed: number;
  robotMistakeChance: number;
}

export class LevelFactory {
  public gridSize: number = 32;
  public level1: number[][];
  public level2: number[][];
  public level3: number[][];
  public static readonly LEVEL_COUNT = 3;

  constructor() {
    // Levels are built from the two-lane race builder (see levelBuilder.ts):
    // provably-fair equal-minimal-turn lanes with ROI-placed power-ups.
    // Tile legend: 0 empty, 1 block, 2 star (speed), 3 heart, 4 plant, 5 ghost,
    // 6 tetris, 7 finish, 8 phase orb, 9 trap.
    this.level1 = RACE_LEVEL_1;
    this.level2 = RACE_LEVEL_2;
    this.level3 = RACE_LEVEL_3;
  }

  public createEntitiesForLevel(level: number[][]): Entity[] {
    const entities: Entity[] = [];

    const ENTITY_MAP: { [key: number]: (x: number, y: number) => Entity } = {
      1: (x, y) => new Block(x, y),
      2: (x, y) => new Star(x, y),
      3: (x, y) => new Heart(x, y),
      4: (x, y) => new Plant(x, y),
      5: (x, y) => new Ghost(x, y),
      6: (x, y) => new TetrisBlock(x, y),
      7: (x, y) => new WinBlock(x, y),
      8: (x, y) => new PhaseOrb(x, y),
      9: (x, y) => new TrapItem(x, y),
    };

    for (let row = 0; row < level.length; row++) {
      for (let col = 0; col < level[row].length; col++) {
        const entityType = level[row][col];
        const x = col * this.gridSize + this.gridSize / 2;
        const y = row * this.gridSize + this.gridSize / 2;
        if (ENTITY_MAP[entityType]) {
          entities.push(ENTITY_MAP[entityType](x, y));
        }
      }
    }

    return entities;
  }

  public getLevelConfig(levelNumber: number): LevelConfig {
    const configs: LevelConfig[] = [
      { layout: this.level1, scrollSpeed: 1.5, robotMistakeChance: 0.25 },
      { layout: this.level2, scrollSpeed: 2.0, robotMistakeChance: 0.1 },
      { layout: this.level3, scrollSpeed: 2.5, robotMistakeChance: 0 },
    ];
    const index = Math.min(Math.max(levelNumber, 1), LevelFactory.LEVEL_COUNT);
    return configs[index - 1];
  }
}
