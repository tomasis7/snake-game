import { Entity } from "./entity";
import { SPRITES } from "./art/sprites";
import { drawSprite } from "./art/drawsprite";

// The robot-trap power-up: when a human grabs it, the robot is stunned.
export class TrapItem extends Entity {
  constructor(x: number, y: number) {
    super(createVector(x, y), createVector(32, 32), 0, 0, createVector(0, 0));
  }

  draw(): void {
    if (this.isRemoved) return;
    // Menacing pulse.
    const pulse = 1 + Math.sin(millis() / 200) * 0.08;
    drawSprite(
      SPRITES.trap,
      this.position.x,
      this.position.y,
      this.size.x * pulse,
      this.size.y * pulse
    );
  }
}
