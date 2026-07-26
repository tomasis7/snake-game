import { Entity } from "./entity";
import { SPRITES } from "./art/sprites";
import { drawSprite } from "./art/drawsprite";

// The phase power-up: collecting it lets a racer pass through obstacles briefly.
export class PhaseOrb extends Entity {
  constructor(x: number, y: number) {
    super(createVector(x, y), createVector(32, 32), 0, 0, createVector(0, 0));
  }

  draw(): void {
    if (this.isRemoved) return;
    // Gentle bob so it reads as an active pickup.
    const bob = Math.sin(millis() / 300) * 2;
    drawSprite(
      SPRITES.phase,
      this.position.x,
      this.position.y + bob,
      this.size.x,
      this.size.y
    );
  }
}
