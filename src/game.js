// Machine à états : title -> playing <-> paused / inventory, gameover.
// M3 ajoute les coffres, les reliques, l'inventaire, la bombe et les portes
// verrouillées. Le combat (M2) et la caméra (M1) sont réutilisés tels quels.

import {
  COLORS, DOOR_COOLDOWN, TILE, TITLE, VIRTUAL_H, VIRTUAL_W, VERSION,
} from "./config.js";
import { Enemy, Player } from "./entities.js";
import { drawRoom, GameMap, OPPOSITE } from "./map.js";
import { clear, grid, panel, rect, text } from "./render.js";

const RELIC_INFO = {
  blade: { name: "LAME RUNIQUE", desc: "Epee longue, 2 degats" },
  bomb: { name: "BOMBE RUINIQUE", desc: "B : brise les murs fissures" },
  key: { name: "CLE DU GARDIEN", desc: "Ouvre les portes dorees" },
};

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

    this.relics = { blade: false, bomb: false, key: false };
    this.messages = [];
    this.lockTimer = 0;
    this.bombFlash = 0;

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
    this.map.reset();
    this.cleared.clear();
    this.relics = { blade: false, bomb: false, key: false };
    this.player.attackDamage = 1;
    this.player.attackReach = 14;
    this.player.revive(this.map.rooms[0].width / 2, this.map.rooms[0].height / 2);
    this.messages = [];
    this.lockTimer = 0;
    this.bombFlash = 0;
    this.state = "playing";
    this._enterRoom(0, null);
    this.player.invuln = 1.2;
  }

  addMessage(text, duration = 2.5) {
    this.messages.push({ text, timer: duration });
    if (this.messages.length > 3) this.messages.shift();
  }

  // Appui "une fois" consommé immédiatement : plusieurs pas fixes peuvent
  // s'exécuter dans une même frame, il ne faut pas traiter la touche deux fois.
  _pressed(code) {
    if (!this.input.wasPressed(code)) return false;
    this.input.consume(code);
    return true;
  }

  _chestBox(chest) {
    return {
      x: (chest.tx + 0.12) * TILE,
      y: (chest.ty + 0.3) * TILE,
      w: 12,
      h: 10,
    };
  }

  update(dt) {
    this.time += dt;
    this.lockTimer = Math.max(0, this.lockTimer - dt);
    this.bombFlash = Math.max(0, this.bombFlash - dt);
    for (const message of this.messages) message.timer -= dt;
    this.messages = this.messages.filter((message) => message.timer > 0);

    if (this.state === "title") {
      if (this._pressed("Enter") || this._pressed("Space")) {
        this.state = "playing";
      }
      return;
    }

    if (this.state === "paused") {
      if (this._pressed("Escape") || this._pressed("Enter")) {
        this.state = "playing";
      }
      return;
    }

    if (this.state === "inventory") {
      if (this._pressed("KeyI") || this._pressed("Escape")) {
        this.state = "playing";
      }
      return;
    }

    if (this.state === "gameover") {
      if (this._pressed("KeyR") || this._pressed("Enter")) {
        this._restart();
      }
      return;
    }

    if (this._pressed("KeyI")) {
      this.state = "inventory";
      return;
    }
    if (this._pressed("Escape")) {
      this.state = "paused";
      return;
    }

    if (this.transitionLock > 0) this.transitionLock -= dt;

    const axis = this.input.axis();
    this.player.update(dt, axis, this.map, this._pressed("Space"));

    // L'épée frappe les ennemis dans une boîte devant le joueur.
    if (this.player.attackTimer > 0 && this.player.alive) {
      const blade = this.player.attackBox();
      for (const enemy of this.enemies) {
        if (enemy.alive && overlaps(blade, enemy.box)) {
          enemy.damage(this.player.attackDamage);
        }
      }
    }

    // Coffres : ouverture automatique au contact.
    for (const chest of this.map.room.chests) {
      if (!chest.opened && overlaps(this.player.box, this._chestBox(chest))) {
        chest.opened = true;
        this.relics[chest.relic] = true;
        if (chest.relic === "blade") {
          this.player.attackDamage = 2;
          this.player.attackReach = 18;
        }
        this.addMessage(`RELIQUE TROUVEE : ${RELIC_INFO[chest.relic].name}`);
      }
    }

    // Bombe : détruit les murs fissurés à portée.
    if (this._pressed("KeyB") && this.relics.bomb) {
      const broken = this.map.breakCrackedNear(
        this.player.centerX, this.player.centerY, 28
      );
      this.bombFlash = 0.3;
      this.addMessage(broken > 0 ? "MUR FISSURE BRISE !" : "Rien a briser ici", 1.6);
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
        if (target !== undefined) {
          if (this.map.isLockedDoor(side) && !this.relics.key) {
            if (this.lockTimer <= 0) {
              this.addMessage("PORTE VERROUILLEE : CLE REQUISE", 1.6);
              this.lockTimer = 1.6;
            }
          } else {
            this._enterRoom(target, OPPOSITE[side]);
          }
        }
      }
    }

    this._updateCamera();

    if (!this.player.alive) this.state = "gameover";
  }

  draw(ctx) {
    clear(ctx);

    if (this.state === "title") {
      this._drawTitle(ctx);
      return;
    }

    drawRoom(ctx, this.map.room, this.camera, this.time);
    for (const enemy of this.enemies) enemy.draw(ctx, this.camera);
    for (const bullet of this.bullets) bullet.draw(ctx, this.camera);
    this.player.draw(ctx, this.camera);
    if (this.bombFlash > 0) {
      rect(ctx, 0, 0, VIRTUAL_W, VIRTUAL_H, "rgba(224, 112, 60, 0.16)");
    }
    this._drawHud(ctx);
    this._drawMessages(ctx);

    if (this.state === "paused") this._drawPause(ctx);
    if (this.state === "inventory") this._drawInventory(ctx);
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
    text(ctx, TITLE, VIRTUAL_W / 2, 72, {
      size: 12, color: COLORS.cyan, align: "center",
    });
    text(ctx, "CROSSOVER AVEC STARFALL", VIRTUAL_W / 2, 92, {
      size: 6, color: COLORS.magenta, align: "center",
    });
    text(ctx, VERSION + " — LES RUINES", VIRTUAL_W / 2, 104, {
      size: 6, color: COLORS.grey, align: "center",
    });

    const blink = 0.55 + 0.45 * Math.sin(this.time * 4);
    text(ctx, "ENTREE / ESPACE : DEMARRER", VIRTUAL_W / 2, 136, {
      size: 7, color: COLORS.gold, align: "center", alpha: blink,
    });
    text(ctx, "Fleches/WASD : deplacer   Espace : epee   B : bombe", VIRTUAL_W / 2, 166, {
      size: 5, color: COLORS.grey, align: "center",
    });
    text(ctx, "I : inventaire   Echap : pause", VIRTUAL_W / 2, 178, {
      size: 5, color: COLORS.grey, align: "center",
    });
  }

  _drawRelicIcon(ctx, kind, x, y) {
    const owned = this.relics[kind];
    const alpha = owned ? 1 : 0.25;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (kind === "blade") {
      rect(ctx, x + 6, y, 2, 8, COLORS.bladeRelic);
      rect(ctx, x + 4, y + 2, 6, 2, COLORS.sword);
      rect(ctx, x + 3, y + 8, 4, 2, COLORS.gold);
    } else if (kind === "bomb") {
      rect(ctx, x + 2, y + 3, 7, 6, COLORS.bombRelic);
      rect(ctx, x + 4, y + 1, 3, 2, COLORS.chestTrim);
      rect(ctx, x + 5, y, 1, 2, COLORS.white);
    } else {
      rect(ctx, x + 1, y + 5, 6, 2, COLORS.keyRelic);
      rect(ctx, x + 6, y + 3, 2, 5, COLORS.keyRelic);
      rect(ctx, x + 1, y + 3, 2, 2, COLORS.keyRelic);
    }
    ctx.restore();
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

    this._drawRelicIcon(ctx, "blade", 140, 3);
    this._drawRelicIcon(ctx, "bomb", 156, 3);
    this._drawRelicIcon(ctx, "key", 172, 3);
    this._drawHearts(ctx, 192, 3);

    text(ctx, `SALLE ${this.map.current + 1}/7`, VIRTUAL_W - 5, 6, {
      size: 6, color: COLORS.grey, align: "right",
    });

    panel(ctx, 4, VIRTUAL_H - 14, VIRTUAL_W - 8, 10, COLORS.panel, COLORS.stoneDark);
    const status = this.enemies.length > 0
      ? `COMBAT : ${this.enemies.length} ennemi(s) — portes fermees`
      : "SALLE LIBEREE — I : inventaire";
    text(ctx, status, VIRTUAL_W / 2, VIRTUAL_H - 9, {
      size: 5, color: this.enemies.length > 0 ? COLORS.gold : COLORS.cyan, align: "center",
    });
  }

  _drawMessages(ctx) {
    if (this.messages.length === 0) return;
    const message = this.messages[this.messages.length - 1];
    const alpha = Math.min(1, message.timer * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    panel(ctx, 56, 198, 208, 15, COLORS.panel, COLORS.gold);
    text(ctx, message.text, VIRTUAL_W / 2, 206, {
      size: 6, color: COLORS.doorGlow, align: "center",
    });
    ctx.restore();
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

  _drawInventory(ctx) {
    rect(ctx, 0, 0, VIRTUAL_W, VIRTUAL_H, "rgba(5, 5, 12, 0.82)");
    panel(ctx, 68, 44, 184, 152, COLORS.panel, COLORS.cyan);
    text(ctx, "INVENTAIRE", VIRTUAL_W / 2, 60, {
      size: 9, color: COLORS.cyan, align: "center",
    });

    const order = ["blade", "bomb", "key"];
    order.forEach((kind, index) => {
      const y = 78 + index * 34;
      rect(ctx, 82, y, 148, 28, COLORS.deep, COLORS.stone);
      this._drawRelicIcon(ctx, kind, 88, y + 8);
      text(ctx, RELIC_INFO[kind].name, 104, y + 9, {
        size: 6, color: this.relics[kind] ? COLORS.white : COLORS.grey,
      });
      text(ctx, RELIC_INFO[kind].desc, 104, y + 19, {
        size: 5, color: COLORS.grey,
      });
      text(ctx, this.relics[kind] ? "TROUVEE" : "MANQUANTE", 224, y + 14, {
        size: 5, color: this.relics[kind] ? COLORS.cyan : COLORS.red, align: "right",
      });
    });

    text(ctx, "I / Echap : fermer", VIRTUAL_W / 2, 185, {
      size: 5, color: COLORS.gold, align: "center",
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
