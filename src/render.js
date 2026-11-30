// Petites primitives de dessin pour le Canvas 320x240.
// Tout est généré en code : aucune image, aucune police externe.

import { COLORS, VIRTUAL_H, VIRTUAL_W } from "./config.js";

export function clear(ctx, color = COLORS.background) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
}

export function rect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

export function text(ctx, value, x, y, options = {}) {
  const {
    size = 8,
    color = COLORS.white,
    align = "left",
    alpha = 1,
    font = "monospace",
  } = options;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, Math.round(x), Math.round(y));
  ctx.restore();
}

export function panel(ctx, x, y, width, height, fill = COLORS.panel, border = COLORS.grey) {
  rect(ctx, x - 1, y - 1, width + 2, height + 2, border);
  rect(ctx, x, y, width, height, fill);
}

export function grid(ctx, step, color = COLORS.grid) {
  for (let x = 0; x < VIRTUAL_W; x += step) {
    rect(ctx, x, 0, 1, VIRTUAL_H, color);
  }
  for (let y = 0; y < VIRTUAL_H; y += step) {
    rect(ctx, 0, y, VIRTUAL_W, 1, color);
  }
}
