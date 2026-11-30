// Vérifications headless de la progression M3 (aucun navigateur requis).

import assert from "node:assert/strict";
import { Game } from "../src/game.js";
import { TILE_CRACKED, TILE_FLOOR } from "../src/map.js";

const TILE = 16;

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

// Démarrage.
input.pressed.add("Enter");
step(game, input);
assert.equal(game.state, "playing");

// Coffre de la lame (salle 1).
game.map.goTo(1, "S");
game.enemies = [];
game.transitionLock = 0;
const bladeChest = game.map.rooms[1].chests[0];
game.player.setCenter((bladeChest.tx + 0.5) * TILE, (bladeChest.ty + 0.5) * TILE);
step(game, input);
assert.equal(game.relics.blade, true, "la lame doit être trouvée");
assert.equal(bladeChest.opened, true);
assert.equal(game.player.attackDamage, 2, "la lame double les dégâts");
assert.equal(game.player.attackReach, 18, "la lame allonge la portée");

// Coffre de la bombe (salle 4).
game.map.goTo(4, "E");
game.enemies = [];
game.transitionLock = 0;
const bombChest = game.map.rooms[4].chests[0];
game.player.setCenter((bombChest.tx + 0.5) * TILE, (bombChest.ty + 0.5) * TILE);
step(game, input);
assert.equal(game.relics.bomb, true, "la bombe doit être trouvée");
assert.equal(bombChest.opened, true);

// Mur fissuré : intact avant la bombe, détruit après.
game.map.goTo(5, "N");
game.enemies = [];
game.transitionLock = 0;
assert.equal(game.map.tileAt(20, 5), TILE_CRACKED);
game.player.setCenter(20.5 * TILE, 5.5 * TILE);
input.pressed.add("KeyB");
step(game, input);
assert.equal(game.map.tileAt(20, 5), TILE_FLOOR, "la bombe doit briser le mur");

// Coffre de la clé, dans la chambre scellée.
const keyChest = game.map.rooms[5].chests[0];
game.player.setCenter((keyChest.tx + 0.5) * TILE, (keyChest.ty + 0.5) * TILE);
step(game, input);
assert.equal(game.relics.key, true, "la clé doit être trouvée");
assert.equal(keyChest.opened, true);

// Porte verrouillée : bloquée sans clé, franchissable avec.
const input2 = makeInput();
const game2 = new Game(input2);
input2.pressed.add("Enter");
step(game2, input2);
game2.enemies = [];
game2.transitionLock = 0;
game2.map.goTo(2, "W");
assert.equal(game2.map.isLockedDoor("S"), true);
const door = game2.map.rooms[2].doors.S;
game2.player.setCenter((door.x + 0.5) * TILE, (door.y + 0.5) * TILE);
step(game2, input2);
assert.equal(game2.map.current, 2, "sans clé, la porte doit rester fermée");
assert.ok(game2.messages.some((m) => m.text.includes("VERROUILLEE")));
game2.relics.key = true;
game2.transitionLock = 0;
game2.player.setCenter((door.x + 0.5) * TILE, (door.y + 0.5) * TILE);
step(game2, input2);
assert.equal(game2.map.current, 6, "avec la clé, la porte doit s'ouvrir");

// Inventaire : ouverture et fermeture.
input2.pressed.add("KeyI");
step(game2, input2);
assert.equal(game2.state, "inventory");
input2.pressed.add("KeyI");
step(game2, input2);
assert.equal(game2.state, "playing");

// Mort puis redémarrage : reliques, coffres et murs sont réinitialisés.
game.player.hp = 1;
game.player.invuln = 0;
game.player.hit(1);
step(game, input);
assert.equal(game.state, "gameover");
input.pressed.add("KeyR");
step(game, input);
assert.equal(game.state, "playing");
assert.equal(game.relics.blade, false);
assert.equal(game.relics.bomb, false);
assert.equal(game.relics.key, false);
assert.equal(game.player.attackDamage, 1);
assert.equal(game.player.attackReach, 14);
assert.equal(game.map.rooms[5].chests[0].opened, false);
assert.equal(game.map.rooms[5].grid[5][20], TILE_CRACKED, "le mur doit être restauré");

console.log("M3 LOGIC OK | chests=ok blade=ok bomb=ok key=ok inventory=ok reset=ok");
