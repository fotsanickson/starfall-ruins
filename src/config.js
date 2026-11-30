// Constantes globales — STARFALL : LES RUINES.
// Le jeu est rendu dans une surface virtuelle de 320x240 agrandie ensuite
// en nearest-neighbor pour conserver un rendu pixel-art net.

export const TITLE = "STARFALL : LES RUINES";
export const VERSION = "v0.0.1";

export const VIRTUAL_W = 320;
export const VIRTUAL_H = 240;
export const FPS = 60;
export const STEP = 1 / FPS;
export const TILE = 16;

export const PLAYER_SIZE = 8;
export const PLAYER_SPEED = 90;

export const COLORS = Object.freeze({
  background: "#05050c",
  deep: "#0e0e24",
  grid: "#14142c",
  grey: "#6c6e88",
  white: "#f4f6ff",
  cyan: "#96e8e8",
  gold: "#e8b838",
  magenta: "#e048a8",
  red: "#dc3848",
  panel: "#080818",
});
