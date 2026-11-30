// Machine à états du jeu : title -> playing <-> paused.
// Le contenu de "playing" reste un aperçu M0 : cartes, combat et boss
// arrivent respectivement en M1, M2 et M4.

import {
  COLORS, PLAYER_SIZE, PLAYER_SPEED, TILE, TITLE, VIRTUAL_H, VIRTUAL_W, VERSION,
} from "./config.js";
import { clear, grid, panel, rect, text } from "./render.js";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export class Game {
  constructor(input) {
    this.input = input;
    this.state = "title";
    this.time = 0;
    this.player = {
      x: VIRTUAL_W / 2 - PLAYER_SIZE / 2,
      y: VIRTUAL_H / 2 - PLAYER_SIZE / 2,
    };
  }

  update(dt) {
    this.time += dt;

    if (this.state === "title") {
      if (this.input.wasPressed("Enter") || this.input.wasPressed("Space")) {
        this.state = "playing";
      }
      return;
    }

    if (this.state === "paused") {
      if (this.input.wasPressed("Escape") || this.input.wasPressed("Enter")) {
        this.state = "playing";
      }
      return;
    }

    // État "playing" : simple aperçu de déplacement, sans collision pour l'instant.
    const axis = this.input.axis();
    this.player.x = clamp(
      this.player.x + axis.x * PLAYER_SPEED * dt,
      0,
      VIRTUAL_W - PLAYER_SIZE,
    );
    this.player.y = clamp(
      this.player.y + axis.y * PLAYER_SPEED * dt,
      8,
      VIRTUAL_H - PLAYER_SIZE,
    );

    if (this.input.wasPressed("Escape")) this.state = "paused";
  }

  draw(ctx) {
    clear(ctx);

    if (this.state === "title") {
      this._drawTitle(ctx);
      return;
    }

    this._drawWorld(ctx);
    this._drawHud(ctx);

    if (this.state === "paused") this._drawPause(ctx);
  }

  _drawTitle(ctx) {
    grid(ctx, TILE);
    text(ctx, TITLE, VIRTUAL_W / 2, 92, {
      size: 12, color: COLORS.cyan, align: "center",
    });
    text(ctx, "CROSSOVER AVEC STARFALL", VIRTUAL_W / 2, 110, {
      size: 6, color: COLORS.magenta, align: "center",
    });
    text(ctx, VERSION + " — FONDATIONS", VIRTUAL_W / 2, 122, {
      size: 6, color: COLORS.grey, align: "center",
    });

    const blink = 0.55 + 0.45 * Math.sin(this.time * 4);
    text(ctx, "ENTREE / ESPACE : DEMARRER", VIRTUAL_W / 2, 158, {
      size: 7, color: COLORS.gold, align: "center", alpha: blink,
    });
    text(ctx, "Fleches / WASD : deplacer   |   Echap : pause", VIRTUAL_W / 2, 188, {
      size: 5, color: COLORS.grey, align: "center",
    });
  }

  _drawWorld(ctx) {
    grid(ctx, TILE);
    rect(ctx, 0, 0, VIRTUAL_W, 8, COLORS.deep);

    // Aperçu du héros : un simple carré en attendant les sprites M1.
    rect(
      ctx,
      this.player.x,
      this.player.y,
      PLAYER_SIZE,
      PLAYER_SIZE,
      COLORS.cyan,
    );
    rect(
      ctx,
      this.player.x + 2,
      this.player.y + 2,
      PLAYER_SIZE - 4,
      PLAYER_SIZE - 4,
      COLORS.white,
    );
  }

  _drawHud(ctx) {
    text(ctx, "M0 — FONDATIONS", 6, 4, { size: 6, color: COLORS.grey });
    text(ctx, "APERCU", VIRTUAL_W - 6, 4, {
      size: 6, color: COLORS.grey, align: "right",
    });
    text(ctx, "Echap : pause", VIRTUAL_W / 2, VIRTUAL_H - 8, {
      size: 5, color: COLORS.grey, align: "center",
    });
  }

  _drawPause(ctx) {
    rect(ctx, 0, 0, VIRTUAL_W, VIRTUAL_H, "rgba(5, 5, 12, 0.78)");
    panel(ctx, 96, 100, 128, 36, COLORS.panel, COLORS.cyan);
    text(ctx, "PAUSE", VIRTUAL_W / 2, 113, {
      size: 10, color: COLORS.white, align: "center",
    });
    text(ctx, "Echap / Entree : reprendre", VIRTUAL_W / 2, 127, {
      size: 5, color: COLORS.grey, align: "center",
    });
  }
}
