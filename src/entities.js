// Entités — M1 : uniquement le joueur pour l'instant.
// Les ennemis STARFALL arrivent en M2.

import { COLORS, PLAYER_SIZE, PLAYER_SPEED } from "./config.js";
import { rect } from "./render.js";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export class Player {
  constructor(x, y) {
    this.width = PLAYER_SIZE;
    this.height = PLAYER_SIZE;
    this.setCenter(x, y);
    this.facing = "down";
  }

  get centerX() {
    return this.x + this.width / 2;
  }

  get centerY() {
    return this.y + this.height / 2;
  }

  setCenter(x, y) {
    this.x = x - this.width / 2;
    this.y = y - this.height / 2;
  }

  update(dt, axis, map) {
    if (axis.x !== 0) this.facing = axis.x > 0 ? "right" : "left";
    else if (axis.y !== 0) this.facing = axis.y > 0 ? "down" : "up";

    // Déplacement axe par axe pour glisser le long des murs.
    const dx = axis.x * PLAYER_SPEED * dt;
    if (!map.collides(this.x + dx, this.y, this.width, this.height)) this.x += dx;

    const dy = axis.y * PLAYER_SPEED * dt;
    if (!map.collides(this.x, this.y + dy, this.width, this.height)) this.y += dy;

    this.x = clamp(this.x, 0, map.room.width - this.width);
    this.y = clamp(this.y, 0, map.room.height - this.height);
  }

  draw(ctx, camera) {
    const x = Math.round(this.x - camera.x);
    const y = Math.round(this.y - camera.y);

    rect(ctx, x + 1, y + this.height - 2, this.width - 2, 2, COLORS.shadow);
    rect(ctx, x + 1, y + 3, this.width - 2, this.height - 4, COLORS.cloth);
    rect(ctx, x + 2, y, this.width - 4, 5, COLORS.skin);
    rect(ctx, x + 2, y + 1, 1, 1, COLORS.eye);
    rect(ctx, x + this.width - 3, y + 1, 1, 1, COLORS.eye);
    rect(ctx, x + 1, y + 3, this.width - 2, 1, COLORS.gold);

    // Petit indicateur de direction.
    if (this.facing === "up") rect(ctx, x + 4, y - 1, 2, 1, COLORS.cyan);
    if (this.facing === "down") rect(ctx, x + 4, y + this.height, 2, 1, COLORS.cyan);
    if (this.facing === "left") rect(ctx, x - 1, y + 4, 1, 2, COLORS.cyan);
    if (this.facing === "right") rect(ctx, x + this.width, y + 4, 1, 2, COLORS.cyan);
  }
}
