// Point d'entrée : boucle à pas fixe 60 FPS, rendu Canvas 320x240.
// Aucun moteur ni dépendance externe.

import { STEP } from "./config.js";
import { Game } from "./game.js";
import { Input } from "./input.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const input = new Input(window);
const game = new Game(input);

let previous = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min((now - previous) / 1000, 0.25);
  previous = now;
  accumulator += elapsed;

  while (accumulator >= STEP) {
    game.update(STEP);
    accumulator -= STEP;
  }

  game.draw(ctx);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
