// STARFALL : LES RUINES — squelette M0.
// Boucle de jeu minimale, sans dépendance. Sera remplacée par la vraie
// architecture (input / render / map / entities / boss / game) en M0.

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

let previous = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min((now - previous) / 1000, 0.1);
  previous = now;
  elapsed += dt;

  ctx.fillStyle = "#05050c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.globalAlpha = 0.75 + 0.25 * Math.sin(elapsed * 3);
  ctx.textAlign = "center";
  ctx.fillStyle = "#96e8e8";
  ctx.font = "8px monospace";
  ctx.fillText("STARFALL : LES RUINES", 160, 112);
  ctx.globalAlpha = 1;

  ctx.fillStyle = "#6c6e88";
  ctx.font = "6px monospace";
  ctx.fillText("M0 - fondations", 160, 126);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
