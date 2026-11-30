// Salles, tuiles, collisions, portes et progression — M1 à M3.
// Les 7 salles forment un petit graphe : le joueur passe d'une salle à
// l'autre en marchant sur une porte, placée au milieu d'un côté.
// M3 ajoute les coffres, les murs fissurés et les portes verrouillées.

import {
  COLORS, ROOM_COLS, ROOM_H, ROOM_ROWS, ROOM_W, TILE, VIRTUAL_H, VIRTUAL_W,
} from "./config.js";
import { ellipse, line, poly, rect } from "./render.js";

export const TILE_FLOOR = 0;
export const TILE_WALL = 1;
export const TILE_DOOR = 2;
export const TILE_CRACKED = 3;
export const TILE_LOCKED_DOOR = 4;

export const OPPOSITE = Object.freeze({ N: "S", S: "N", E: "W", W: "E" });

const ROOM_NAMES = [
  "COUR DES ETOILES",
  "GALERIE NORD",
  "AILE ORIENTALE",
  "CRYPTE SUD",
  "CAVE OCCIDENTALE",
  "CHAPELLE EN RUINES",
  "ABORDS DU GARDIEN",
];

// Grille logique :
//       [1]
//   [4] [0] [2]
//   [5] [3] [6]
const LINKS = [
  { N: 1, E: 2, S: 3, W: 4 },
  { S: 0 },
  { W: 0, S: 6 },
  { N: 0, W: 5, E: 6 },
  { E: 0, S: 5 },
  { N: 4, E: 3 },
  { N: 2, W: 3 },
];

// Toutes les portes menant à la salle 6 (le Gardien) exigent la clé.
const LOCKED_ROOM = 6;

// Coffres : salle -> position en tuiles -> relique.
const CHESTS = {
  1: [{ tx: 15, ty: 4, relic: "blade" }],
  4: [{ tx: 8, ty: 15, relic: "bomb" }],
  5: [{ tx: 22, ty: 5, relic: "key" }],
};

// La chapelle (salle 5) cache la clé derrière une chambre scellée.
const SEALED_ROOM = 5;

function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export class GameMap {
  constructor() {
    this.rooms = LINKS.map((links, index) => this._buildRoom(index, links));
    this.current = 0;
    this.room = this.rooms[this.current];
  }

  _buildRoom(index, links) {
    const grid = Array.from({ length: ROOM_ROWS }, () =>
      Array(ROOM_COLS).fill(TILE_FLOOR)
    );

    // Murs extérieurs.
    for (let x = 0; x < ROOM_COLS; x += 1) {
      grid[0][x] = TILE_WALL;
      grid[ROOM_ROWS - 1][x] = TILE_WALL;
    }
    for (let y = 0; y < ROOM_ROWS; y += 1) {
      grid[y][0] = TILE_WALL;
      grid[y][ROOM_COLS - 1] = TILE_WALL;
    }

    // Blocs de pierre intérieurs, déterministes pour chaque salle.
    const rand = makeRandom(index * 7919 + 13);
    for (let i = 0; i < 22; i += 1) {
      const x = 3 + Math.floor(rand() * (ROOM_COLS - 6));
      const y = 2 + Math.floor(rand() * (ROOM_ROWS - 4));
      const width = 1 + Math.floor(rand() * 3);
      const height = 1 + Math.floor(rand() * 2);
      for (let yy = y; yy < y + height; yy += 1) {
        for (let xx = x; xx < x + width; xx += 1) {
          if (grid[yy] && grid[yy][xx] === TILE_FLOOR) grid[yy][xx] = TILE_WALL;
        }
      }
    }

    // Portes aux milieux des côtés reliés.
    const doors = {};
    const lockedDoors = new Set();
    const cx = Math.floor(ROOM_COLS / 2);
    const cy = Math.floor(ROOM_ROWS / 2);
    const addDoor = (side, x, y) => {
      const locked = index === LOCKED_ROOM || links[side] === LOCKED_ROOM;
      grid[y][x] = locked ? TILE_LOCKED_DOOR : TILE_DOOR;
      doors[side] = { x, y, locked };
      if (locked) lockedDoors.add(side);
    };
    if (links.N !== undefined) addDoor("N", cx, 0);
    if (links.S !== undefined) addDoor("S", cx, ROOM_ROWS - 1);
    if (links.W !== undefined) addDoor("W", 0, cy);
    if (links.E !== undefined) addDoor("E", ROOM_COLS - 1, cy);

    // On dégage l'accès à chaque porte pour éviter un mur bloquant.
    for (const door of Object.values(doors)) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const x = door.x + dx;
          const y = door.y + dy;
          if (x < 0 || y < 0 || x >= ROOM_COLS || y >= ROOM_ROWS) continue;
          if (grid[y][x] !== TILE_DOOR && grid[y][x] !== TILE_LOCKED_DOOR) {
            grid[y][x] = TILE_FLOOR;
          }
        }
      }
    }

    // Chambre scellée de la chapelle : le pourtour est fissuré, l'intérieur
    // contient le coffre de la clé. Il faut la bombe pour y entrer.
    if (index === SEALED_ROOM) {
      for (let y = 2; y <= 8; y += 1) {
        for (let x = 19; x <= 25; x += 1) grid[y][x] = TILE_FLOOR;
      }
      for (let y = 3; y <= 7; y += 1) {
        for (let x = 20; x <= 24; x += 1) {
          if (x === 20 || x === 24 || y === 3 || y === 7) {
            grid[y][x] = TILE_CRACKED;
          }
        }
      }
    }

    // Coffres : on dégage une petite zone autour de chaque emplacement.
    const roomChests = (CHESTS[index] || []).map((chest) => ({ ...chest, opened: false }));
    for (const chest of roomChests) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const x = chest.tx + dx;
          const y = chest.ty + dy;
          if (x > 0 && y > 0 && x < ROOM_COLS - 1 && y < ROOM_ROWS - 1) {
            grid[y][x] = TILE_FLOOR;
          }
        }
      }
    }

    // Apparitions d'ennemis, déterministes et éloignées du centre.
    const pool = index === 0
      ? ["drone", "drone"]
      : index < 3
        ? ["drone", "darter", "gunner"]
        : ["drone", "darter", "gunner", "tank"];
    const count = 2 + Math.min(3, index);
    const spawns = [];
    for (let i = 0; i < count; i += 1) {
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const tx = 2 + Math.floor(rand() * (ROOM_COLS - 4));
        const ty = 2 + Math.floor(rand() * (ROOM_ROWS - 4));
        const farFromCenter = Math.hypot(tx - ROOM_COLS / 2, ty - ROOM_ROWS / 2) > 4;
        const farFromDoors = Object.values(doors).every(
          (door) => Math.hypot(tx - door.x, ty - door.y) > 2
        );
        const farFromChests = roomChests.every(
          (chest) => Math.hypot(tx - chest.tx, ty - chest.ty) > 3
        );
        if (grid[ty][tx] === TILE_FLOOR && farFromCenter && farFromDoors && farFromChests) {
          spawns.push({
            kind: pool[i % pool.length],
            x: (tx + 0.5) * TILE,
            y: (ty + 0.5) * TILE,
          });
          break;
        }
      }
    }

    return {
      index,
      name: ROOM_NAMES[index],
      grid,
      doors,
      lockedDoors,
      links,
      spawns,
      chests: roomChests,
      initialGrid: grid.map((row) => [...row]),
      width: ROOM_W,
      height: ROOM_H,
    };
  }

  tileAt(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= ROOM_COLS || ty >= ROOM_ROWS) return TILE_WALL;
    return this.room.grid[ty][tx];
  }

  isSolidPixel(x, y) {
    const tile = this.tileAt(Math.floor(x / TILE), Math.floor(y / TILE));
    return tile === TILE_WALL || tile === TILE_CRACKED;
  }

  // Collision AABB : on teste les quatre coins de la boîte.
  collides(x, y, width, height) {
    return (
      this.isSolidPixel(x, y) ||
      this.isSolidPixel(x + width - 0.01, y) ||
      this.isSolidPixel(x, y + height - 0.01) ||
      this.isSolidPixel(x + width - 0.01, y + height - 0.01)
    );
  }

  doorAt(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    for (const [side, door] of Object.entries(this.room.doors)) {
      if (door.x === tx && door.y === ty) return side;
    }
    return null;
  }

  isLockedDoor(side) {
    return this.room.lockedDoors.has(side);
  }

  // La bombe détruit les tuiles fissurées proches du joueur.
  breakCrackedNear(x, y, radius = 26) {
    let broken = 0;
    for (let ty = 0; ty < ROOM_ROWS; ty += 1) {
      for (let tx = 0; tx < ROOM_COLS; tx += 1) {
        if (this.room.grid[ty][tx] !== TILE_CRACKED) continue;
        const dx = (tx + 0.5) * TILE - x;
        const dy = (ty + 0.5) * TILE - y;
        if (Math.hypot(dx, dy) <= radius) {
          this.room.grid[ty][tx] = TILE_FLOOR;
          broken += 1;
        }
      }
    }
    return broken;
  }

  // Point d'arrivée dans la salle courante, un peu à l'intérieur.
  spawnPoint(side) {
    const door = this.room.doors[side];
    if (!door) return { x: ROOM_W / 2, y: ROOM_H / 2 };
    let dx = 0;
    let dy = 0;
    if (side === "N") dy = 1;
    if (side === "S") dy = -1;
    if (side === "W") dx = 1;
    if (side === "E") dx = -1;
    return {
      x: (door.x + 0.5 + dx) * TILE,
      y: (door.y + 0.5 + dy) * TILE,
    };
  }

  goTo(index, entrySide) {
    this.current = index;
    this.room = this.rooms[index];
    return this.spawnPoint(entrySide);
  }

  // Remet coffres et murs fissurés dans leur état initial (nouvelle run).
  reset() {
    for (const room of this.rooms) {
      room.grid = room.initialGrid.map((row) => [...row]);
      for (const chest of room.chests) chest.opened = false;
    }
    this.current = 0;
    this.room = this.rooms[0];
  }
}

export function drawRoom(ctx, room, camera, time = 0) {
  const firstX = Math.max(0, Math.floor(camera.x / TILE));
  const lastX = Math.min(ROOM_COLS - 1, Math.floor((camera.x + VIRTUAL_W) / TILE));
  const firstY = Math.max(0, Math.floor(camera.y / TILE));
  const lastY = Math.min(ROOM_ROWS - 1, Math.floor((camera.y + VIRTUAL_H) / TILE));

  for (let ty = firstY; ty <= lastY; ty += 1) {
    for (let tx = firstX; tx <= lastX; tx += 1) {
      const px = tx * TILE - camera.x;
      const py = ty * TILE - camera.y;
      const tile = room.grid[ty][tx];

      if (tile === TILE_WALL) {
        rect(ctx, px, py, TILE, TILE, COLORS.stoneDark);
        // Joints de briques décalés d'une rangée sur l'autre.
        rect(ctx, px, py, TILE, 1, COLORS.stoneLight);
        rect(ctx, px, py + 8, TILE, 1, COLORS.stone);
        const offset = ty % 2 === 0 ? 4 : 11;
        rect(ctx, px + offset, py + 1, 1, 7, COLORS.stone);
        rect(ctx, px + ((offset + 8) % TILE), py + 9, 1, 7, COLORS.stone);
        rect(ctx, px + 1, py + 1, 3, 1, COLORS.stoneLight);
        rect(ctx, px + offset + 1, py + 9, 3, 1, COLORS.stoneLight);
      } else if (tile === TILE_CRACKED) {
        rect(ctx, px, py, TILE, TILE, COLORS.crackedDark);
        rect(ctx, px + 1, py + 1, TILE - 2, TILE - 2, COLORS.cracked);
        line(ctx, px + 2, py + 2, px + 7, py + 8, COLORS.crackedDark);
        line(ctx, px + 7, py + 8, px + 5, py + 14, COLORS.crackedDark);
        line(ctx, px + 7, py + 8, px + 13, py + 6, COLORS.crackedDark);
        line(ctx, px + 11, py + 12, px + 14, py + 14, COLORS.crackedDark);
      } else if (tile === TILE_LOCKED_DOOR || tile === TILE_DOOR) {
        const locked = tile === TILE_LOCKED_DOOR;
        const glow = locked ? COLORS.lockedGlow : COLORS.doorGlow;
        const body = locked ? COLORS.locked : COLORS.door;
        rect(ctx, px, py, TILE, TILE, glow);
        poly(ctx, [
          [px + 3, py + TILE], [px + 3, py + 6], [px + 8, py + 2],
          [px + 13, py + 6], [px + 13, py + TILE],
        ], body);
        rect(ctx, px + 5, py + 8, 6, 8, COLORS.background);
        line(ctx, px + 8, py + 8, px + 8, py + 15, glow);
        if (locked) {
          rect(ctx, px + 7, py + 10, 2, 2, COLORS.keyRelic);
          rect(ctx, px + 7, py + 12, 2, 1, COLORS.keyRelic);
        }
      } else {
        const shade = (tx + ty) % 2 === 0 ? COLORS.floor : COLORS.floorAlt;
        rect(ctx, px, py, TILE, TILE, shade);
        rect(ctx, px, py, TILE, 1, COLORS.floorCrack);
        rect(ctx, px, py, 1, TILE, COLORS.floorCrack);
        rect(ctx, px + 14, py + 2, 1, 1, COLORS.stoneDark);
        if ((tx * 7 + ty * 13) % 11 === 0) {
          line(ctx, px + 3, py + 4, px + 7, py + 5, COLORS.floorCrack);
          line(ctx, px + 7, py + 5, px + 6, py + 9, COLORS.floorCrack);
        }
        if ((tx * 3 + ty * 5) % 17 === 0) {
          rect(ctx, px + 11, py + 10, 3, 2, COLORS.moss);
          rect(ctx, px + 12, py + 8, 1, 2, COLORS.moss);
        }
      }
    }
  }

  for (const chest of room.chests) {
    const x = Math.round((chest.tx + 0.12) * TILE - camera.x);
    const y = Math.round((chest.ty + 0.3) * TILE - camera.y + Math.sin(time * 2) * 0.5);
    ellipse(ctx, x + 6, y + 11, 7, 2, COLORS.shadow);
    if (chest.opened) {
      poly(ctx, [[x - 1, y + 1], [x + 13, y + 1], [x + 11, y + 5], [x + 1, y + 5]], COLORS.chest);
      rect(ctx, x, y + 5, 12, 6, COLORS.chestOpen);
      rect(ctx, x + 5, y + 7, 2, 2, COLORS.chestTrim);
      rect(ctx, x + 1, y + 10, 10, 1, COLORS.shadow);
    } else {
      poly(ctx, [[x, y + 5], [x + 2, y + 1], [x + 10, y + 1], [x + 12, y + 5]], COLORS.chestTrim);
      rect(ctx, x, y + 5, 12, 6, COLORS.chest);
      rect(ctx, x + 1, y + 6, 10, 1, COLORS.chestTrim);
      rect(ctx, x + 5, y + 6, 2, 4, COLORS.lockedGlow);
      rect(ctx, x + 4, y + 6, 4, 1, COLORS.doorGlow);
      rect(ctx, x + 1, y + 10, 10, 1, COLORS.chestOpen);
    }
  }
}
