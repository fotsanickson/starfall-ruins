// Machine à états : title -> playing <-> paused, playing -> gameover.
// M2 ajoute l'épée, les PV, les 4 ennemis crossover et les projectiles.

import {
  COLORS, DOOR_COOLDOWN, TITLE, VIRTUAL_H, VIRTUAL_W, VERSION,
} from "./config.js";
import { Enemy, Player } from "./entities.js";
import { drawRoom, GameMap, OPPOSITE } from "./map.js";
import { clear, grid, panel, rect, text } from "./render.js";

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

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
    this.enemies = [];
    this.bullets = [];
    this.cleared = new Set();
    this.camera = { x: 0, y: 0 };

    this._enterRoom(0, null);
  }

  _enterRoom(index, entrySide) {
    if (entrySide) {
      const spawn = this.map.goTo(index, entrySide);
      this.player.setCenter(spawn.x, spawn.y);
    } else {
      this.map.current = index;
      this.map.room = this.map.rooms[index];
      this.player.setCenter(this.map.room.width / 2, this.map.room.height / 2);
    }

    this.enemies = this.cleared.has(index)
      ? []
      : this.map.room.spawns.map((spawn) => new Enemy(spawn.kind, spawn.x, spawn.y));
    this.bullets = [];
    this.transitionLock = DOOR_COOLDOWN;
    this._updateCamera();
  }

  _restart() {
    this.cleared.clear();
    this.player.revive(this.map.rooms[0].width / 2, this.map.rooms[0].height / 2);
    this.state = "playing";
    this._enterRoom(0, null);
    this.player.invuln = 1.2;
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

    if (this.state === "gameover") {
      if (this.input.wasPressed("KeyR") || this.input.wasPressed("Enter")) {
        this._restart();
      }
      return;
    }

    if (this.transitionLock > 0) this.transitionLock -= dt;

    const axis = this.input.axis();
    this.player.update(dt, axis, this.map, this.input.wasPressed("Space"));

    // L'épée frappe les ennemis dans une boîte devant le joueur.
    if (this.player.attackTimer > 0 && this.player.alive) {
      const blade = this.player.attackBox();
      for (const enemy of this.enemies) {
        if (enemy.alive && overlaps(blade, enemy.box)) enemy.damage(1);
      }
    }

    for (const enemy of this.enemies) enemy.update(dt, this);

    for (const bullet of this.bullets) {
      bullet.update(dt, this.map);
      if (bullet.alive && this.player.alive && overlaps(bullet.box, this.player.box)) {
        this.player.hit(bullet.damage);
        bullet.alive = false;
      }
    }

    this.enemies = this.enemies.filter((enemy) => enemy.alive);
    this.bullets = this.bullets.filter((bullet) => bullet.alive);

    if (this.enemies.length === 0) this.cleared.add(this.map.current);

    // Les portes restent fermées tant que la salle n'est pas libérée.
    if (this.enemies.length === 0 && this.transitionLock <= 0) {
      const side = this.map.doorAt(this.player.centerX, this.player.centerY);
      if (side) {
        const target = this.map.room.links[side];
        if (target !== undefined) this._enterRoom(target, OPPOSITE[side]);
      }
    }

    this._updateCamera();

    if (!this.player.alive) this.state = "gameover";
    if (this.input.wasPressed("Escape")) this.state = "paused";
  }

  draw(ctx) {
    clear(ctx);

    if (this.state === "title") {
      this._drawTitle(ctx);
      return;
    }

    drawRoom(ctx, this.map.room, this.camera);
    for (const enemy of this.enemies) enemy.draw(ctx, this.camera);
    for (const bullet of this.bullets) bullet.draw(ctx, this.camera);
    this.player.draw(ctx, this.camera);
    this._drawHud(ctx);

    if (this.state === "paused") this._drawPause(ctx);
    if (this.state === "gameover") this._drawGameOver(ctx);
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
    text(ctx, "Deplacement : fleches/WASD   Epee : Espace   Pause : Echap", VIRTUAL_W / 2, 180, {
      size: 5, color: COLORS.grey, align: "center",
    });
  }

  _drawHearts(ctx, x, y) {
    for (let i = 0; i < this.player.maxHp; i += 1) {
      const color = i < this.player.hp ? COLORS.heart : COLORS.heartEmpty;
      rect(ctx, x + 1, y, 2, 1, color);
      rect(ctx, x + 5, y, 2, 1, color);
      rect(ctx, x, y + 1, 8, 2, color);
      rect(ctx, x + 1, y + 3, 6, 1, color);
      rect(ctx, x + 2, y + 4, 4, 1, color);
      rect(ctx, x + 3, y + 5, 2, 1, color);
      x += 11;
    }
  }

  _drawHud(ctx) {
    panel(ctx, 0, 0, VIRTUAL_W, 12, COLORS.panel, COLORS.stone);
    text(ctx, this.map.room.name, 5, 6, { size: 6, color: COLORS.cyan });
    this._drawHearts(ctx, 192, 3);
    text(ctx, `SALLE ${this.map.current + 1}/7`, VIRTUAL_W - 5, 6, {
      size: 6, color: COLORS.grey, align: "right",
    });

    panel(ctx, 4, VIRTUAL_H - 14, VIRTUAL_W - 8, 10, COLORS.panel, COLORS.stoneDark);
    const status = this.enemies.length > 0
      ? `COMBAT : ${this.enemies.length} ennemi(s) — portes fermees`
      : "SALLE LIBEREE — portes ouvertes";
    text(ctx, status, VIRTUAL_W / 2, VIRTUAL_H - 9, {
      size: 5, color: this.enemies.length > 0 ? COLORS.gold : COLORS.cyan, align: "center",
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

  _drawGameOver(ctx) {
    rect(ctx, 0, 0, VIRTUAL_W, VIRTUAL_H, "rgba(5, 5, 12, 0.82)");
    panel(ctx, 88, 96, 144, 48, COLORS.panel, COLORS.red);
    text(ctx, "GAME OVER", VIRTUAL_W / 2, 112, {
      size: 11, color: COLORS.red, align: "center",
    });
    text(ctx, "R / ENTREE : REJOUER", VIRTUAL_W / 2, 132, {
      size: 6, color: COLORS.gold, align: "center",
    });
  }
}
