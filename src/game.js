// Machine à états du jeu : title -> playing <-> paused.
// M1 ajoute les salles, les collisions, la caméra et les portes.
// Le combat (M2) et le boss (M4) viendront ensuite.

import {
  COLORS, DOOR_COOLDOWN, TITLE, VIRTUAL_H, VIRTUAL_W, VERSION,
} from "./config.js";
import { Player } from "./entities.js";
import { drawRoom, GameMap, OPPOSITE } from "./map.js";
import { clear, grid, panel, rect, text } from "./render.js";

export class Game {
  constructor(input) {
    this.input = input;
    this.state = "title";
    this.time = 0;
    this.transitionLock = 0;

    this.map = new GameMap();
    this.player = new Player(
      this.map.room.width / 2,
      this.map.room.height / 2
    );
    this.camera = { x: 0, y: 0 };
    this._updateCamera();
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

    if (this.transitionLock > 0) this.transitionLock -= dt;

    const axis = this.input.axis();
    this.player.update(dt, axis, this.map);

    const side = this.map.doorAt(this.player.centerX, this.player.centerY);
    if (side && this.transitionLock <= 0) {
      const target = this.map.room.links[side];
      if (target !== undefined) {
        const spawn = this.map.goTo(target, OPPOSITE[side]);
        this.player.setCenter(spawn.x, spawn.y);
        this.transitionLock = DOOR_COOLDOWN;
      }
    }

    this._updateCamera();

    if (this.input.wasPressed("Escape")) this.state = "paused";
  }

  draw(ctx) {
    clear(ctx);

    if (this.state === "title") {
      this._drawTitle(ctx);
      return;
    }

    drawRoom(ctx, this.map.room, this.camera);
    this.player.draw(ctx, this.camera);
    this._drawHud(ctx);

    if (this.state === "paused") this._drawPause(ctx);
  }

  _updateCamera() {
    const maxX = Math.max(0, this.map.room.width - VIRTUAL_W);
    const maxY = Math.max(0, this.map.room.height - VIRTUAL_H);
    this.camera.x = Math.max(0, Math.min(maxX, Math.round(this.player.centerX - VIRTUAL_W / 2)));
    this.camera.y = Math.max(0, Math.min(maxY, Math.round(this.player.centerY - VIRTUAL_H / 2)));
  }

  _drawTitle(ctx) {
    grid(ctx, 16);
    text(ctx, TITLE, VIRTUAL_W / 2, 84, {
      size: 12, color: COLORS.cyan, align: "center",
    });
    text(ctx, "CROSSOVER AVEC STARFALL", VIRTUAL_W / 2, 102, {
      size: 6, color: COLORS.magenta, align: "center",
    });
    text(ctx, VERSION + " — LES RUINES", VIRTUAL_W / 2, 114, {
      size: 6, color: COLORS.grey, align: "center",
    });

    const blink = 0.55 + 0.45 * Math.sin(this.time * 4);
    text(ctx, "ENTREE / ESPACE : DEMARRER", VIRTUAL_W / 2, 150, {
      size: 7, color: COLORS.gold, align: "center", alpha: blink,
    });
    text(ctx, "Fleches / WASD : deplacer   |   Echap : pause", VIRTUAL_W / 2, 180, {
      size: 5, color: COLORS.grey, align: "center",
    });
  }

  _drawHud(ctx) {
    panel(ctx, 0, 0, VIRTUAL_W, 12, COLORS.panel, COLORS.stone);
    text(ctx, this.map.room.name, 5, 6, { size: 6, color: COLORS.cyan });
    text(ctx, `SALLE ${this.map.current + 1}/7`, VIRTUAL_W - 5, 6, {
      size: 6, color: COLORS.grey, align: "right",
    });

    panel(ctx, 4, VIRTUAL_H - 14, VIRTUAL_W - 8, 10, COLORS.panel, COLORS.stoneDark);
    text(ctx, "Fleches/WASD : deplacer   Echap : pause", VIRTUAL_W / 2, VIRTUAL_H - 9, {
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
