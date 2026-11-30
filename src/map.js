// Salles, tuiles, collisions et portes — M1.
// Les 7 salles forment un petit graphe : le joueur passe d'une salle à
// l'autre en marchant sur une porte, placée au milieu d'un côté.

import {
  COLORS, ROOM_COLS, ROOM_H, ROOM_ROWS, ROOM_W, TILE, VIRTUAL_H, VIRTUAL_W,
} from "./config.js";
import { rect } from "./render.js";

export const TILE_FLOOR = 0;
export const TILE_WALL = 1;
export const TILE_DOOR = 2;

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
    const cx = Math.floor(ROOM_COLS / 2);
    const cy = Math.floor(ROOM_ROWS / 2);
    if (links.N !== undefined) { grid[0][cx] = TILE_DOOR; doors.N = { x: cx, y: 0 }; }
    if (links.S !== undefined) {
      grid[ROOM_ROWS - 1][cx] = TILE_DOOR;
      doors.S = { x: cx, y: ROOM_ROWS - 1 };
    }
    if (links.W !== undefined) { grid[cy][0] = TILE_DOOR; doors.W = { x: 0, y: cy }; }
    if (links.E !== undefined) {
      grid[cy][ROOM_COLS - 1] = TILE_DOOR;
      doors.E = { x: ROOM_COLS - 1, y: cy };
    }

    // On dégage l'accès à chaque porte pour éviter un mur bloquant.
    for (const door of Object.values(doors)) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const x = door.x + dx;
          const y = door.y + dy;
          if (x < 0 || y < 0 || x >= ROOM_COLS || y >= ROOM_ROWS) continue;
          if (grid[y][x] !== TILE_DOOR) grid[y][x] = TILE_FLOOR;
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
        if (grid[ty][tx] === TILE_FLOOR && farFromCenter && farFromDoors) {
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
      links,
      spawns,
      width: ROOM_W,
      height: ROOM_H,
    };
  }

  tileAt(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= ROOM_COLS || ty >= ROOM_ROWS) return TILE_WALL;
    return this.room.grid[ty][tx];
  }

  isSolidPixel(x, y) {
    return this.tileAt(Math.floor(x / TILE), Math.floor(y / TILE)) === TILE_WALL;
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
}

export function drawRoom(ctx, room, camera) {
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
        rect(ctx, px, py, TILE, 3, COLORS.stoneLight);
        rect(ctx, px + (ty % 2 === 0 ? 4 : 11), py + 3, 1, TILE - 3, COLORS.stone);
        rect(ctx, px, py + 9, TILE, 1, COLORS.stone);
      } else if (tile === TILE_DOOR) {
        rect(ctx, px, py, TILE, TILE, COLORS.doorGlow);
        rect(ctx, px + 2, py + 2, TILE - 4, TILE - 2, COLORS.door);
        rect(ctx, px + 5, py + 5, TILE - 10, TILE - 5, COLORS.background);
      } else {
        const shade = (tx + ty) % 2 === 0 ? COLORS.floor : COLORS.floorAlt;
        rect(ctx, px, py, TILE, TILE, shade);
        if ((tx * 7 + ty * 13) % 11 === 0) {
          rect(ctx, px + 3, py + 4, 4, 1, COLORS.floorCrack);
        }
        if ((tx * 3 + ty * 5) % 17 === 0) {
          rect(ctx, px + 11, py + 10, 3, 2, COLORS.moss);
        }
      }
    }
  }
}
