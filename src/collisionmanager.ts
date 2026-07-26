import { Entity } from "./entity";
import { Player } from "./player";
import { Ghost } from "./ghost";
import { TetrisBlock } from "./tetrisBlocks";
import { Block } from "./block";
import { Star } from "./star";
import { Heart } from "./heart";
import { Plant } from "./plant";
import { WinBlock } from "./winBlock";
import { PhaseOrb } from "./phaseOrb";
import { TrapItem } from "./trapItem";
import { RobotPlayer } from "./robotplayer";
import { Effects } from "./effects/effects";

export class CollisionManager {
  players: Player[];
  entities: Entity[];
  private removeEntityCallback: (entity: Entity) => void;
  private onFinish: (playerNumber: number) => void;
  private onEliminate: (playerNumber: number) => void;
  private effects: Effects;

  constructor(
    players: Player[],
    entities: Entity[],
    removeEntityCallback: (entity: Entity) => void,
    onFinish: (playerNumber: number) => void,
    onEliminate: (playerNumber: number) => void,
    effects: Effects
  ) {
    this.players = players;
    this.entities = entities;
    this.removeEntityCallback = removeEntityCallback;
    this.onFinish = onFinish;
    this.onEliminate = onEliminate;
    this.effects = effects;
  }

  // A hazard costs one life and stuns, throttled by the collision cooldown so a
  // single overlap can't drain lives every frame. Phase mode passes straight
  // through; a shield absorbs one hit instead of costing a life.
  private handleHazard(player: Player): void {
    const now = Date.now();
    if (now - player.lastCollisionTime < player.collisionCooldown) return;
    player.lastCollisionTime = now;

    if (player.canPassThroughObstacles) return;

    if (player.consumeShield()) {
      sounds.gainheart.play();
      this.effects.flash("#45FF8C");
      this.effects.burst(player.trail[0].x, player.trail[0].y, "#f4f4f4", 12);
      this.effects.floatText(
        player.trail[0].x,
        player.trail[0].y - 8,
        "BLOCKED!",
        "#45FF8C"
      );
      player.isColliding = true;
      return;
    }

    sounds.blockCollision.play();
    this.effects.shake(10);
    this.effects.flash("#ff2d55");
    this.effects.burst(player.trail[0].x, player.trail[0].y, "#ff2d55", 10);
    player.applyStun(600);
    player.isColliding = true;
    player.lives -= 1;

    if (player.lives <= 0) {
      player.lives = 0;
      if (music.backgroundMusic.isPlaying()) {
        music.backgroundMusic.stop();
      }
      this.onEliminate(player.getPlayerNumber());
    }
  }

  private handleFinish(player: Player): void {
    sounds.goalline.play();
    this.effects.flash("#45FF8C");
    this.onFinish(player.getPlayerNumber());
  }

  // Star = speed boost.
  private handleStarCollision(player: Player, star: Entity): void {
    if (star.isRemoved) return;
    sounds.starPickUp.play();
    player.applySpeedBoost(4000);
    this.effects.burst(star.position.x, star.position.y, "#ffd93b");
    this.effects.floatText(star.position.x, star.position.y - 8, "SPEED!", "#ffd93b");
    star.isRemoved = true;
    this.removeEntityCallback(star);
  }

  // Heart = extra life, or a one-hit shield when already at full lives.
  private handleHeartCollision(player: Player, heart: Entity): void {
    if (heart.isRemoved) return;
    sounds.gainheart.play();
    this.effects.burst(heart.position.x, heart.position.y, "#e8384f");
    if (player.lives < player.maxLives) {
      player.lives += 1;
      this.effects.floatText(heart.position.x, heart.position.y - 8, "+1", "#e8384f");
    } else {
      player.applyShield();
      this.effects.floatText(heart.position.x, heart.position.y - 8, "SHIELD!", "#45FF8C");
    }
    heart.isRemoved = true;
    this.removeEntityCallback(heart);
  }

  // Phase orb = pass through obstacles for a few seconds.
  private handlePhaseCollision(player: Player, orb: Entity): void {
    if (orb.isRemoved) return;
    sounds.starPickUp.play();
    player.enableObstaclePassing(3000);
    this.effects.burst(orb.position.x, orb.position.y, "#35c4ff");
    this.effects.floatText(orb.position.x, orb.position.y - 8, "PHASE!", "#35c4ff");
    orb.isRemoved = true;
    this.removeEntityCallback(orb);
  }

  // Trap = when a human grabs it, the robot is stunned. No effect if the robot
  // grabs its own trap.
  private handleTrapCollision(collector: Player, trap: Entity): void {
    if (trap.isRemoved) return;
    sounds.blockCollision.play();
    this.effects.burst(trap.position.x, trap.position.y, "#e8384f");

    if (!(collector instanceof RobotPlayer)) {
      const robot = this.players.find((p) => p instanceof RobotPlayer);
      if (robot) {
        robot.applyStun(1000);
        this.effects.burst(robot.trail[0].x, robot.trail[0].y, "#e8384f", 12);
        this.effects.floatText(
          robot.trail[0].x,
          robot.trail[0].y - 24,
          "TRAPPED!",
          "#FF00FF"
        );
      }
    }
    trap.isRemoved = true;
    this.removeEntityCallback(trap);
  }

  private handleGhostProximity(player: Player, ghost: Entity): void {
    const distance = dist(
      player.trail[0].x,
      player.trail[0].y,
      ghost.position.x,
      ghost.position.y
    );

    if (distance < 200) {
      if (!ghost.isSoundPlaying) {
        sounds.ghost.play();
        ghost.isSoundPlaying = true;
      } else {
        sounds.ghost.stop();
        ghost.isSoundPlaying = false;
      }
    }
  }

  checkCollision(): void {
    for (const player of this.players) {
      const head = player.trail[0];
      const headLeft = head.x;
      const headRight = head.x + player.size.x;
      const headTop = head.y;
      const headBottom = head.y + player.size.y;

      let hasCollision = false;

      for (const entity of this.entities) {
        if (entity instanceof Ghost) {
          this.handleGhostProximity(player, entity);
        }

        const entityLeft = entity.position.x;
        const entityRight = entity.position.x + entity.size.x;
        const entityTop = entity.position.y;
        const entityBottom = entity.position.y + entity.size.y;

        const isColliding =
          headRight > entityLeft &&
          headLeft < entityRight &&
          headBottom > entityTop &&
          headTop < entityBottom;

        if (isColliding) {
          hasCollision = true;

          if (!player.isColliding) {
            if (
              entity instanceof TetrisBlock ||
              entity instanceof Block ||
              entity instanceof Plant ||
              entity instanceof Ghost
            ) {
              this.handleHazard(player);
            } else if (entity instanceof Star) {
              this.handleStarCollision(player, entity);
            } else if (entity instanceof Heart) {
              this.handleHeartCollision(player, entity);
            } else if (entity instanceof PhaseOrb) {
              this.handlePhaseCollision(player, entity);
            } else if (entity instanceof TrapItem) {
              this.handleTrapCollision(player, entity);
            } else if (entity instanceof WinBlock) {
              this.handleFinish(player);
            }

            break;
          }
        }

        if (!hasCollision) {
          player.isColliding = false;
        }
      }
    }
  }
}
