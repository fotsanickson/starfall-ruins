// Vérifications headless du combat M2 (aucun navigateur requis).

import assert from "node:assert/strict";
import { Enemy } from "../src/entities.js";
import { Game } from "../src/game.js";

function makeInput() {
  return {
    pressed: new Set(),
    isDown() { return false; },
    wasPressed(code) { return this.pressed.has(code); },
    consume(code) { this.pressed.delete(code); },
    axis() { return { x: 0, y: 0 }; },
  };
}

function step(game, input, dt = 1 / 60) {
  game.update(dt);
  input.pressed.clear();
}

const input = makeInput();
const game = new Game(input);

assert.equal(game.state, "title");
input.pressed.add("Enter");
step(game, input);
assert.equal(game.state, "playing");
assert.ok(game.enemies.length >= 2, "la salle 1 doit contenir des ennemis");

// L'épée retire un PV à un ennemi proche.
const enemy = game.enemies[0];
const hpBefore = enemy.hp;
game.player.setCenter(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2 + 12);
game.player.facing = "up";
game.player.attackTimer = 0.18;
step(game, input);
assert.ok(!enemy.alive || enemy.hp < hpBefore, "l'épée doit toucher l'ennemi");

// Invulnérabilité après un coup reçu.
game.player.invuln = 0;
const playerHp = game.player.hp;
assert.equal(game.player.hit(1), true);
assert.equal(game.player.hit(1), false);
assert.equal(game.player.hp, playerHp - 1);

// Le Gunner tire des projectiles, le Tank est blindé.
const gunner = new Enemy("gunner", 100, 100);
gunner.cooldown = 0;
gunner.update(1 / 60, game);
assert.ok(game.bullets.length > 0, "le gunner doit créer une balle");
const tank = new Enemy("tank", 60, 60);
assert.equal(tank.hp, 4);

// Portes fermées tant qu'il reste des ennemis.
game.enemies = [new Enemy("drone", 200, 200)];
game.transitionLock = 0;
const door = game.map.rooms[0].doors.N;
game.player.setCenter((door.x + 0.5) * 16, (door.y + 0.5) * 16);
step(game, input);
assert.equal(game.map.current, 0, "la porte doit rester fermée en combat");

// Porte ouverte une fois la salle libérée.
game.enemies = [];
game.transitionLock = 0;
game.player.setCenter((door.x + 0.5) * 16, (door.y + 0.5) * 16);
step(game, input);
assert.equal(game.map.current, 1, "la porte doit laisser passer après le combat");

// Mort puis redémarrage complet.
game.player.hp = 1;
game.player.invuln = 0;
game.player.hit(1);
step(game, input);
assert.equal(game.state, "gameover");
input.pressed.add("KeyR");
step(game, input);
assert.equal(game.state, "playing");
assert.equal(game.player.hp, game.player.maxHp);
assert.equal(game.map.current, 0);

console.log("M2 LOGIC OK | sword=ok invuln=ok bullets=ok doors=ok gameover=ok");
