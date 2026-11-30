// Petites primitives de dessin pour le Canvas 320x240.
// Tout est généré en code : aucune image, aucune police externe.
// Les formes (poly, line, circle, ellipse) évitent l'effet "tout en carrés".

import { COLORS, VIRTUAL_H, VIRTUAL_W } from "./config.js";

export function clear(ctx, color = COLORS.background) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
}

export function rect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

export function poly(ctx, points, color) {
  if (points.length < 3) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(Math.round(points[0][0]), Math.round(points[0][1]));
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(Math.round(points[i][0]), Math.round(points[i][1]));
  }
  ctx.closePath();
  ctx.fill();
}

export function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
  ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
  ctx.stroke();
}

export function circle(ctx, cx, cy, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(Math.round(cx), Math.round(cy), radius, 0, Math.PI * 2);
  ctx.fill();
}

export function ellipse(ctx, cx, cy, radiusX, radiusY, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(Math.round(cx), Math.round(cy), radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.fill();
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
  rect(ctx, x, y, width, 1, COLORS.stoneLight);
  rect(ctx, x + 1, y + height - 1, width - 2, 1, COLORS.stoneDark);
}

export function grid(ctx, step, color = COLORS.grid) {
  for (let x = 0; x < VIRTUAL_W; x += step) {
    rect(ctx, x, 0, 1, VIRTUAL_H, color);
  }
  for (let y = 0; y < VIRTUAL_H; y += step) {
    rect(ctx, 0, y, VIRTUAL_W, 1, color);
  }
}
