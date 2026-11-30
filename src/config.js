// Constantes globales — STARFALL : LES RUINES.
// Le jeu est rendu dans une surface virtuelle de 320x240 agrandie ensuite
// en nearest-neighbor pour conserver un rendu pixel-art net.

export const TITLE = "STARFALL : LES RUINES";
export const VERSION = "v0.3.0";

export const VIRTUAL_W = 320;
export const VIRTUAL_H = 240;
export const FPS = 60;
export const STEP = 1 / FPS;
export const TILE = 16;

// Une salle fait 30x20 tuiles (480x320 px) : plus grande que l'écran,
// ce qui permet d'exercer la caméra.
export const ROOM_COLS = 30;
export const ROOM_ROWS = 20;
export const ROOM_W = ROOM_COLS * TILE;
export const ROOM_H = ROOM_ROWS * TILE;

export const PLAYER_SIZE = 10;
export const PLAYER_SPEED = 90;
export const DOOR_COOLDOWN = 0.35;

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

  // Ruines (M1)
  floor: "#1c2030",
  floorAlt: "#222638",
  floorCrack: "#141724",
  stone: "#3a4054",
  stoneDark: "#282d3e",
  stoneLight: "#4c546c",
  moss: "#2f6b52",
  door: "#c89a3c",
  doorGlow: "#f2d47a",
  shadow: "#0a0c14",
  cloth: "#3f6fa8",
  skin: "#e8b98c",
  eye: "#101422",

  // Combat (M2)
  enemyDrone: "#96e8e8",
  enemyDarter: "#f2d47a",
  enemyGunner: "#e048a8",
  enemyTank: "#8a94b8",
  bullet: "#ff8c6b",
  heart: "#e0485c",
  heartEmpty: "#40202c",
  sword: "#f4f6ff",

  // Items & progression (M3)
  chest: "#8a5a2c",
  chestOpen: "#5a3a1c",
  chestTrim: "#f2d47a",
  cracked: "#4a3a32",
  crackedDark: "#2a2020",
  locked: "#7a5a2c",
  lockedGlow: "#c8a040",
  bladeRelic: "#cfe8ff",
  bombRelic: "#e0703c",
  keyRelic: "#f2d47a",
});
