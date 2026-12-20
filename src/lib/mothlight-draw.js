import { COURSE_END, GROUND, LIGHTS, START, VIEW_H, VIEW_W } from "@/lib/mothlight-engine";

// One art pixel is one course unit. Black and white only, with a dithered halo.
const FALLBACK = { ink: "#12110f", soft: "#55514a", faint: "#8b857a", paper: "#f3efe4", surface: "#fbf8f0" };

export function readPalette() {
  const css = getComputedStyle(document.documentElement);
  const get = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  return {
    ink: get("--st-ink", FALLBACK.ink),
    soft: get("--st-ink-soft", FALLBACK.soft),
    faint: get("--st-ink-faint", FALLBACK.faint),
    paper: get("--st-paper", FALLBACK.paper),
    surface: get("--st-surface", FALLBACK.surface),
  };
}

const MOTH_UP = ["X.....X", "XX.X.XX", ".XXXXX.", "..XXX..", "..X.X.."];
const MOTH_DOWN = ["..X.X..", "XXXXXXX", ".XXXXX.", "..XXX..", "..X.X.."];

function sprite(ctx, rows, x, y, color) {
  ctx.fillStyle = color;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === "X") ctx.fillRect(x + i, y + j, 1, 1);
  });
}

function halo(ctx, cx, cy, radius, color) {
  ctx.fillStyle = color;
  for (let j = -radius; j <= radius; j++) {
    for (let i = -radius; i <= radius; i++) {
      if (i * i + j * j <= radius * radius && (i + j) % 2 === 0) ctx.fillRect(cx + i, cy + j, 1, 1);
    }
  }
}

function porch(ctx, pal, spot, cam, state) {
  const left = Math.round(spot.x - spot.w / 2 - cam);
  const top = Math.round(spot.y);
  if (left > VIEW_W || left + spot.w < 0) return;
  const cx = Math.round(spot.x - cam);
  ctx.fillStyle = pal.ink;
  ctx.fillRect(cx - 3, top + 3, 6, GROUND - top - 3); // post
  ctx.fillRect(left, top, spot.w, 3); // landing spot
  ctx.fillStyle = pal.surface;
  ctx.fillRect(left + 1, top + 1, spot.w - 2, 1);
  if (state === "start") return;
  const lampX = left + spot.w - 2;
  ctx.fillStyle = pal.ink;
  ctx.fillRect(lampX, top - 12, 1, 12); // bracket
  halo(ctx, lampX, top - 14, state === "target" ? 9 : 5, state === "target" ? pal.soft : pal.faint);
  ctx.fillStyle = pal.surface;
  ctx.fillRect(lampX - 1, top - 15, 3, 3);
  ctx.fillStyle = pal.ink;
  ctx.fillRect(lampX - 2, top - 16, 5, 1);
  if (state === "target") {
    for (let i = 0; i < 4; i++) ctx.fillRect(cx - 3 + i, top - 11 + i, 7 - i * 2, 1); // marker
  }
}

export function drawRun(ctx, run, pal) {
  const cam = Math.round(Math.max(0, Math.min(run.x - 28, COURSE_END - VIEW_W)));
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.fillStyle = pal.faint;
  for (let i = 0; i < 36; i++) {
    const sx = (((i * 53) % 197) - Math.floor(cam * 0.25)) % 197;
    ctx.fillRect(((sx % 197) + 197) % 197 % VIEW_W, (i * 29) % 52, 1, 1);
  }

  ctx.fillStyle = pal.ink;
  ctx.fillRect(0, GROUND, VIEW_W, VIEW_H - GROUND);
  ctx.fillStyle = pal.soft;
  for (let x = 0; x < VIEW_W; x += 2) ctx.fillRect(x, GROUND - 1 + (x % 4 === 0 ? 0 : 1), 1, 1);

  porch(ctx, pal, START, cam, "start");
  LIGHTS.forEach((light, i) => {
    porch(ctx, pal, light, cam, i === run.score && run.phase !== "complete" ? "target" : "lit");
  });

  const flapping = run.phase === "flying" && run.held;
  const mx = Math.round(run.x - cam) - 3;
  const my = Math.round(run.y) - 5;
  sprite(ctx, flapping || run.phase === "perched" ? MOTH_UP : MOTH_DOWN, mx, my, pal.ink);
}