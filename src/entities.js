// Entités — M2 : joueur avec épée/PV, ennemis crossover et projectiles.
// Les Aurent repris en M4 pour le boss.

import { COLORS, PLAYER_SIZE, PLAYER_SPEED } from "./config.js";
import { circle, ellipse, line, poly, rect } from "./render.js";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Player {
  constructor(x, y) {
    this.width = PLAYER_SIZE;
    this.height = PLAYER_SIZE;
    this.setCenter(x, y);
    this.facing = "down";

    this.maxHp = 3;
    this.hp = 3;
    this.alive = true;
    this.invuln = 0;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.deadTimer = 0;

    // Amélioré par la relique lame (M3).
    this.attackDamage = 1;
    this.attackReach = 14;
  }

  get centerX() {
    return this.x + this.width / 2;
  }

  get centerY() {
    return this.y + this.height / 2;
  }

  get box() {
    return { x: this.x, y: this.y, w: this.width, h: this.height };
  }

  setCenter(x, y) {
    this.x = x - this.width / 2;
    this.y = y - this.height / 2;
  }

  revive(x, y) {
    this.hp = this.maxHp;
    this.alive = true;
    this.invuln = 1.2;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.deadTimer = 0;
    this.facing = "down";
    this.setCenter(x, y);
  }

  update(dt, axis, map, wantsAttack) {
    if (!this.alive) {
      this.deadTimer += dt;
      return;
    }

    this.invuln = Math.max(0, this.invuln - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    if (wantsAttack && this.attackCooldown <= 0) {
      this.attackTimer = 0.18;
      this.attackCooldown = 0.34;
    }

    if (axis.x !== 0) this.facing = axis.x > 0 ? "right" : "left";
    else if (axis.y !== 0) this.facing = axis.y > 0 ? "down" : "up";

    const dx = axis.x * PLAYER_SPEED * dt;
    if (!map.collides(this.x + dx, this.y, this.width, this.height)) this.x += dx;
    const dy = axis.y * PLAYER_SPEED * dt;
    if (!map.collides(this.x, this.y + dy, this.width, this.height)) this.y += dy;

    this.x = clamp(this.x, 0, map.room.width - this.width);
    this.y = clamp(this.y, 0, map.room.height - this.height);
  }

  attackBox() {
    const reach = this.attackReach;
    const thick = 10;
    switch (this.facing) {
      case "up": return { x: this.centerX - thick / 2, y: this.y - reach + 2, w: thick, h: reach };
      case "down": return { x: this.centerX - thick / 2, y: this.y + this.height - 2, w: thick, h: reach };
      case "left": return { x: this.x - reach + 2, y: this.centerY - thick / 2, w: reach, h: thick };
      default: return { x: this.x + this.width - 2, y: this.centerY - thick / 2, w: reach, h: thick };
    }
  }

  hit(damage) {
    if (!this.alive || this.invuln > 0) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.invuln = 0.95;
    if (this.hp === 0) {
      this.alive = false;
      this.deadTimer = 0;
    }
    return true;
  }

  draw(ctx, camera) {
    if (!this.alive) {
      const t = Math.min(1, this.deadTimer / 0.6);
      rect(ctx, this.x - camera.x, this.y - camera.y - t * 6, this.width, 2, COLORS.red);
      return;
    }

    // Clignotement pendant l'invulnérabilité.
    if (this.invuln > 0 && Math.floor(this.invuln * 14) % 2 === 0) return;

    const x = Math.round(this.x - camera.x);
    const y = Math.round(this.y - camera.y);

    // Ombre portée au sol.
    ellipse(ctx, x + 5, y + 10, 6, 2, COLORS.shadow);

    // Manteau trapézoïdal avec contour sombre et pli latéral.
    poly(ctx, [[x, y + 4], [x + 10, y + 4], [x + 11, y + 10], [x - 1, y + 10]], COLORS.shadow);
    poly(ctx, [[x + 1, y + 4], [x + 9, y + 4], [x + 10, y + 9], [x, y + 9]], COLORS.cloth);
    poly(ctx, [[x + 2, y + 5], [x + 5, y + 4], [x + 4, y + 9], [x + 1, y + 9]], COLORS.deep);
    rect(ctx, x + 1, y + 7, 8, 1, COLORS.gold);
    rect(ctx, x + 4, y + 7, 2, 1, COLORS.doorGlow);
    rect(ctx, x + 1, y + 9, 3, 1, COLORS.stoneDark);
    rect(ctx, x + 6, y + 9, 3, 1, COLORS.stoneDark);

    // Tête : contour, visage, casque d'or et yeux.
    rect(ctx, x + 1, y, 8, 6, COLORS.shadow);
    rect(ctx, x + 2, y + 1, 6, 4, COLORS.skin);
    rect(ctx, x + 2, y, 6, 2, COLORS.gold);
    rect(ctx, x + 2, y + 2, 1, 1, COLORS.doorGlow);
    rect(ctx, x + 3, y + 3, 1, 1, COLORS.eye);
    rect(ctx, x + 6, y + 3, 1, 1, COLORS.eye);
    rect(ctx, x + 4, y + 5, 2, 1, COLORS.stoneDark);

    // Petite flèche de direction.
    if (this.facing === "up") poly(ctx, [[x + 3, y + 1], [x + 7, y + 1], [x + 5, y - 2]], COLORS.cyan);
    if (this.facing === "down") poly(ctx, [[x + 3, y + 9], [x + 7, y + 9], [x + 5, y + 12]], COLORS.cyan);
    if (this.facing === "left") poly(ctx, [[x + 1, y + 3], [x + 1, y + 7], [x - 2, y + 5]], COLORS.cyan);
    if (this.facing === "right") poly(ctx, [[x + 9, y + 3], [x + 9, y + 7], [x + 12, y + 5]], COLORS.cyan);

    if (this.attackTimer > 0) {
      const blade = this.attackBox();
      const bx = blade.x - camera.x;
      const by = blade.y - camera.y;
      rect(ctx, bx - 1, by - 1, blade.w + 2, blade.h + 2, COLORS.shadow);
      rect(ctx, bx, by, blade.w, blade.h, COLORS.sword);
      rect(ctx, bx + 2, by + 2, Math.max(2, blade.w - 4), Math.max(2, blade.h - 4), COLORS.doorGlow);
    }
  }
}

const ENEMY_STATS = {
  drone: { w: 10, h: 10, hp: 1, speed: 38, damage: 1, color: COLORS.enemyDrone },
  darter: { w: 10, h: 8, hp: 1, speed: 55, damage: 1, color: COLORS.enemyDarter },
  gunner: { w: 10, h: 10, hp: 2, speed: 30, damage: 1, color: COLORS.enemyGunner },
  tank: { w: 14, h: 12, hp: 4, speed: 22, damage: 2, color: COLORS.enemyTank },
};

export class Enemy {
  constructor(kind, x, y) {
    const stats = ENEMY_STATS[kind] || ENEMY_STATS.drone;
    this.kind = kind;
    this.width = stats.w;
    this.height = stats.h;
    this.hp = stats.hp;
    this.speed = stats.speed;
    this.contactDamage = stats.damage;
    this.color = stats.color;
    this.x = x - this.width / 2;
    this.y = y - this.height / 2;
    this.alive = true;
    this.hitFlash = 0;
    this.phase = (x + y) % 6;
    this.cooldown = 0.8 + (x % 40) / 100;
    this.chargeTimer = 0;
    this.lockX = 0;
    this.lockY = 0;
  }

  get box() {
    return { x: this.x, y: this.y, w: this.width, h: this.height };
  }

  update(dt, game) {
    if (!this.alive) return;
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.phase += dt * 4;

    const player = game.player;
    const px = player.centerX;
    const py = player.centerY;
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    const distance = Math.max(1, Math.hypot(px - cx, py - cy));

    let vx = 0;
    let vy = 0;
    let speed = this.speed;

    if (this.kind === "drone") {
      vx = (px - cx) / distance;
      vy = (py - cy) / distance;
      const wobble = Math.sin(this.phase) * 0.9;
      vx += -vy * wobble;
      vy += vx * wobble;
    } else if (this.kind === "darter") {
      if (this.chargeTimer > 0) {
        this.chargeTimer -= dt;
        vx = this.lockX;
        vy = this.lockY;
        speed = this.speed * 2.6;
      } else {
        this.cooldown -= dt;
        vx = ((px - cx) / distance) * 0.35;
        vy = ((py - cy) / distance) * 0.35;
        if (distance < 120 && this.cooldown <= 0) {
          this.lockX = (px - cx) / distance;
          this.lockY = (py - cy) / distance;
          this.chargeTimer = 0.55;
          this.cooldown = 1.9;
        }
      }
    } else if (this.kind === "gunner") {
      if (distance > 100) {
        vx = (px - cx) / distance;
        vy = (py - cy) / distance;
      } else if (distance < 70) {
        vx = (cx - px) / distance;
        vy = (cy - py) / distance;
      } else {
        vx = -(py - cy) / distance;
        vy = (px - cx) / distance;
      }
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        game.bullets.push(new Bullet(
          cx, cy,
          ((px - cx) / distance) * 95,
          ((py - cy) / distance) * 95,
          this.contactDamage
        ));
        this.cooldown = 1.7;
      }
    } else {
      // Tank : avance lourdement vers le joueur.
      vx = (px - cx) / distance;
      vy = (py - cy) / distance;
    }

    const length = Math.hypot(vx, vy) || 1;
    const nx = (vx / length) * speed * dt;
    const ny = (vy / length) * speed * dt;

    if (!game.map.collides(this.x + nx, this.y, this.width, this.height)) this.x += nx;
    if (!game.map.collides(this.x, this.y + ny, this.width, this.height)) this.y += ny;
    this.x = clamp(this.x, 0, game.map.room.width - this.width);
    this.y = clamp(this.y, 0, game.map.room.height - this.height);

    if (player.alive && overlaps(this.box, player.box)) player.hit(this.contactDamage);
  }

  damage(amount) {
    if (!this.alive) return false;
    this.hp -= amount;
    this.hitFlash = 0.12;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
      return true;
    }
    return false;
  }

  draw(ctx, camera) {
    if (!this.alive) return;
    const x = Math.round(this.x - camera.x);
    const y = Math.round(this.y - camera.y);
    const color = this.hitFlash > 0 ? COLORS.white : this.color;
    const w = this.width;
    const h = this.height;

    if (this.kind === "drone") {
      // Ailes triangulaires et corps arrondi.
      poly(ctx, [[x + 1, y + h / 2], [x - 3, y + 1], [x - 3, y + h - 1]], color);
      poly(ctx, [[x + w - 1, y + h / 2], [x + w + 3, y + 1], [x + w + 3, y + h - 1]], color);
      ellipse(ctx, x + w / 2, y + h / 2, 5, 4, color);
      rect(ctx, x + 1, y + 4, w - 2, 2, COLORS.background);
      rect(ctx, x + 4, y + 4, 2, 2, COLORS.red);
    } else if (this.kind === "darter") {
      // Silhouette en flèche.
      poly(ctx, [[x + w, y + h / 2], [x + 2, y], [x, y + h / 2], [x + 2, y + h]], color);
      line(ctx, x, y + h / 2, x - 3, y + h / 2, color, 1);
      rect(ctx, x + w - 3, y + h / 2 - 1, 3, 2, COLORS.white);
      rect(ctx, x + 3, y + h / 2 - 1, 2, 2, COLORS.background);
    } else if (this.kind === "gunner") {
      // Tourelle arrondie avec canon et pattes.
      ellipse(ctx, x + w / 2, y + h / 2, 4, 4, color);
      rect(ctx, x + w - 2, y + h / 2 - 1, 5, 2, COLORS.white);
      rect(ctx, x + 1, y + 1, 3, 3, COLORS.background);
      rect(ctx, x + 1, y + 8, 2, 2, color);
      rect(ctx, x + 6, y + 8, 2, 2, color);
      rect(ctx, x + 4, y + h / 2 - 1, 2, 2, COLORS.red);
    } else {
      // Golem blindé : plaques, rivets et yeux rouges.
      poly(ctx, [
        [x + 2, y], [x + w - 2, y], [x + w, y + 4],
        [x + w - 2, y + h], [x + 2, y + h], [x, y + 4],
      ], color);
      rect(ctx, x + 2, y + 2, w - 4, 2, COLORS.stoneLight);
      rect(ctx, x + 2, y + h - 4, w - 4, 2, COLORS.stoneDark);
      rect(ctx, x + 3, y + 5, 2, 2, COLORS.red);
      rect(ctx, x + w - 5, y + 5, 2, 2, COLORS.red);
      rect(ctx, x + 6, y + 5, 2, 2, COLORS.white);
      rect(ctx, x + 1, y + 3, 1, 1, COLORS.doorGlow);
      rect(ctx, x + w - 2, y + 3, 1, 1, COLORS.doorGlow);
    }
  }
}

export class Bullet {
  constructor(x, y, vx, vy, damage = 1) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.damage = damage;
    this.life = 3;
    this.width = 4;
    this.height = 4;
    this.alive = true;
  }

  get box() {
    return { x: this.x - this.width / 2, y: this.y - this.height / 2, w: this.width, h: this.height };
  }

  update(dt, map) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    if (this.life <= 0 || map.isSolidPixel(this.x, this.y)) this.alive = false;
  }

  draw(ctx, camera) {
    const bx = this.x - camera.x;
    const by = this.y - camera.y;
    line(ctx, bx - this.vx * 0.03, by - this.vy * 0.03, bx, by, COLORS.bullet, 2);
    circle(ctx, bx, by, 3, COLORS.bullet);
    circle(ctx, bx, by, 1, COLORS.white);
  }
}
