import { GROUND, VIEW_H, VIEW_W, batY, lightY } from "@/lib/mothlight-engine";
import { NIGHTS, START } from "@/lib/mothlight-nights";

// One art pixel is one course unit. Black and white only, with dithered halos.
// Game artwork (Mothlight and Last Kick) is fixed: it is the approved light
// palette and never follows the system appearance (Phase 1E).
const ARTWORK = { ink: "#12110f", soft: "#55514a", faint: "#8b857a", paper: "#f3efe4", surface: "#fbf8f0" };

export function readPalette() {
  return { ...ARTWORK };
}

const MOTH_UP = ["X.....X", "XX.X.XX", ".XXXXX.", "..XXX..", "..X.X.."];
const MOTH_DOWN = ["..X.X..", "XXXXXXX", ".XXXXX.", "..XXX..", "..X.X.."];
const BAT_UP = ["X.......X", "XX.X.X.XX", "XXXXXXXXX", "..XXXXX..", "....X...."];
const BAT_DOWN = ["...X.X...", ".XXXXXXX.", "XXXXXXXXX", "XX.XXX.XX", "X...X...X"];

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

/** A light on its post, or hanging from a cord when it sways. */
function porch(ctx, pal, spot, y, cam, state) {
  const left = Math.round(spot.x - spot.w / 2 - cam);
  const top = Math.round(y);
  if (left > VIEW_W + 12 || left + spot.w < -12) return;
  const cx = Math.round(spot.x - cam);
  const lampX = left + spot.w - 2;
  ctx.fillStyle = pal.ink;
  if (spot.sway) {
    ctx.fillRect(lampX, 0, 1, top);
    ctx.fillRect(left + 2, top + 3, spot.w - 4, 2);
  } else {
    ctx.fillRect(cx - 3, top + 3, 6, GROUND - top - 3);
  }
  ctx.fillRect(left, top, spot.w, 3); // landing spot
  ctx.fillStyle = pal.surface;
  ctx.fillRect(left + 1, top + 1, spot.w - 2, 1);
  if (state === "start") return;
  ctx.fillStyle = pal.ink;
  ctx.fillRect(lampX, top - 12, 1, 12); // bracket
  const radius = { target: 9, bright: 12, lit: 5 }[state];
  halo(ctx, lampX, top - 14, radius, state === "target" ? pal.soft : pal.faint);
  ctx.fillStyle = pal.surface;
  ctx.fillRect(lampX - 1, top - 15, 3, 3);
  ctx.fillStyle = pal.ink;
  ctx.fillRect(lampX - 2, top - 16, 5, 1);
  if (state === "target") {
    for (let i = 0; i < 4; i++) ctx.fillRect(cx - 3 + i, top - 11 + i, 7 - i * 2, 1); // marker over the middle
  }
}

/** Short strokes that drift the way the breeze pushes, with an arrowhead on each. */
function breeze(ctx, pal, { x, w, push }, cam, time) {
  const down = push > 0 ? 1 : -1;
  const drift = time * push * 1.6;
  ctx.fillStyle = pal.soft;
  for (let i = 0; i * 7 < w; i++) {
    const sx = Math.round(x + i * 7 + 2 - cam);
    for (let j = 0; j < 3; j++) {
      const sy = Math.round((((j * 30 + i * 13 + drift) % 88) + 88) % 88);
      ctx.fillRect(sx, sy, 1, 6);
      const tip = down > 0 ? sy + 4 : sy + 1;
      ctx.fillRect(sx - 1, tip, 3, 1);
      ctx.fillRect(sx - 2, tip - down, 5, 1);
    }
  }
}

/** The moon grows a little fuller each night. */
function moon(ctx, pal, night) {
  const index = NIGHTS.findIndex(({ id }) => id === night);
  const phase = index < 0 ? NIGHTS.length : index + 1;
  for (let j = -7; j <= 7; j++) {
    for (let i = -7; i <= 7; i++) {
      if (i * i + j * j > 52) continue;
      const shade = i + 7 < 14 - phase * 2;
      const edge = i * i + j * j > 38;
      if (!shade || edge) {
        ctx.fillStyle = shade ? pal.faint : pal.soft;
        ctx.fillRect(92 + i, 14 + j, 1, 1);
      }
    }
  }
}

/** Draws one frame. `still` (reduced motion) leaves out the rain and holds the breeze in place. */
export function drawRun(ctx, run, pal, still = false) {
  const { lights, breezes, bats, rain } = run.route;
  const cam = Math.round(Math.max(0, Math.min(run.x - 28, lights.at(-1).x + 40 - VIEW_W)));
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  moon(ctx, pal, run.night);

  ctx.fillStyle = pal.faint;
  for (let i = 0; i < 36; i++) {
    const sx = ((((i * 53) % 197) - Math.floor(cam * 0.25)) % 197 + 197) % 197;
    if (sx < VIEW_W) ctx.fillRect(sx, (i * 29) % 52, 1, 1);
  }
  breezes.forEach((item) => breeze(ctx, pal, item, cam, still ? 0 : run.time));
  if (rain && !still) {
    ctx.fillStyle = pal.faint;
    for (let i = 0; i < 30; i++) {
      const fall = (i * 37 + run.time * 90) % GROUND;
      ctx.fillRect(Math.round((((i * 41 - cam - fall * 0.2) % VIEW_W) + VIEW_W) % VIEW_W), Math.round(fall), 1, 3);
    }
  }

  ctx.fillStyle = pal.ink;
  ctx.fillRect(0, GROUND, VIEW_W, VIEW_H - GROUND);
  ctx.fillStyle = pal.soft;
  for (let x = 0; x < VIEW_W; x += 2) ctx.fillRect(x, GROUND - 1 + (x % 4 === 0 ? 0 : 1), 1, 1);

  porch(ctx, pal, START, START.y, cam, "start");
  lights.forEach((light, i) => {
    const state = i < run.score ? (run.bright.includes(i) ? "bright" : "lit") : i === run.score ? "target" : "lit";
    porch(ctx, pal, light, lightY(light, run.time), cam, state);
  });
  bats.forEach((bat) => {
    const rows = Math.floor(run.time * 6) % 2 ? BAT_UP : BAT_DOWN;
    sprite(ctx, rows, Math.round(bat.x - cam) - 4, Math.round(batY(bat, run.time)) - 2, pal.ink);
  });

  const flapping = run.phase === "flying" && run.held;
  const mx = Math.round(run.x + run.slide - cam) - 3;
  const my = Math.round(run.y) - 5;
  sprite(ctx, flapping || run.phase === "perched" ? MOTH_UP : MOTH_DOWN, mx, my, pal.ink);
}
