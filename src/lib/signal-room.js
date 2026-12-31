// Signal Room's place: the listening desk at the station. A tape machine stands on it under the lamp, whatever is being worked
// with is let into the front of it, and a clipboard holds the case and its papers. What turns is drawn as it turns. No React.
import { capitals } from "./home-lettering.js";
import { slab } from "./hearth-room.js";
import { SILL, brushes, hollow, opaque, shader, wall, windowOn } from "./joinery.js";
import { HEAD, along, lintel, shapeOf } from "./making-room.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13, KEY = 22, hour = HOUR.lamp;
export const PAPER_COUNT = 6; // the case, the notebook and the four papers
const row = (x, y, w, h, shares, gap = 4) => { const all = shares.reduce((a, b) => a + b, 0), room = w - gap * (shares.length - 1); let at = 0; return shares.map((share) => { const from = Math.round((at / all) * room), to = Math.round(((at += share) / all) * room); return [from, to]; }).map(([from, to], i) => ({ x: x + from + i * gap, y, w: to - from, h })); };
/** `count` boxes in `cols` columns, filling a place. */
export function grid({ x, y, w, h }, count, cols, gap = 4) {
  const rows = Math.ceil(count / cols), each = along(cols, 0, w + gap), tall = (h - gap * (rows - 1)) / rows;
  return Array.from({ length: count }, (_, i) => { const r = Math.floor(i / cols), top = Math.round(r * (tall + gap)); return { x: x + each[i % cols].x, y: y + top, w: each[i % cols].w - gap, h: Math.round(r * (tall + gap) + tall) - top }; });
}

export function planSignal(W, H) {
  const base = shapeOf(W, H, { wide: 300, low: 187, narrow: 376 }), side = base.w >= 320 && Math.ceil(H / base.scale) < 300 && base.shape !== "wide";
  const w = base.w, shape = side ? "low" : base.shape, h = side ? Math.max(Math.ceil(H / base.scale), 187) : base.h, wide = shape === "wide", low = shape === "low", edge = wide ? 9 : 4, key = wide ? 26 : KEY;
  const deskW = wide ? w - Math.max(196, Math.min(290, Math.round(w * 0.36))) - 6 : low ? Math.round(w * 0.54) : w;
  let machineTall, plateTall, boardTall = 0;
  if (wide) { plateTall = Math.max(126, Math.min(190, Math.round(h * 0.37))); machineTall = Math.max(84, Math.min(118, Math.round(h * 0.25))); }
  else if (low) { machineTall = 44; plateTall = h - HEAD - machineTall - 8; }
  else { const spare = h - 376; machineTall = 58 + Math.min(22, Math.round(spare * 0.12)); plateTall = 124 + Math.min(36, Math.round(spare * 0.14)); boardTall = 150 + Math.min(70, Math.round(spare * 0.5)); }
  const foot = h - boardTall, plateTop = foot - plateTall, lip = low ? 5 : 7, ground = plateTop - lip;
  const machineW = Math.min(deskW - edge * 2, wide ? 420 : 300), machine = { x: Math.round((deskW - machineW) / 2), y: ground - machineTall, w: machineW, h: machineTall };
  const r = Math.min(Math.floor((machineTall - 9) / 2), Math.floor((machineW - 72) / 4)), stripTall = low ? 11 : 14, mid = machine.x + r * 2 + 11, midW = machine.w - (r * 2 + 11) * 2, cy = machine.y + Math.floor(machineTall / 2) - 1;
  const reels = [{ x: machine.x + r + 5, y: cy, r }, { x: machine.x + machine.w - r - 6, y: cy, r }];
  const play = { x: mid, y: machine.y + machineTall - key - (low ? 4 : 5), w: midW, h: key }, strip = { x: mid, y: play.y - stripTall - (low ? 3 : 4), w: midW, h: stripTall }, metersTall = strip.y - machine.y - 9, meters = metersTall < 14 ? [] : row(mid, machine.y + 5, midW, metersTall, midW >= 110 ? [1, 1] : [1]);
  const plate = { x: 0, y: plateTop, w: deskW, h: plateTall }, pad = wide ? 9 : 4, last = foot - pad - key - 1, inside = { x: pad, y: plateTop + pad, w: deskW - pad * 2, h: last - 5 - plateTop - pad };
  const board = wide || low ? { x: deskW + (wide ? 3 : 2), y: HEAD + (wide ? 8 : 4), w: w - deskW - (wide ? 11 : 6), h: h - HEAD - (wide ? 16 : 7) } : { x: 3, y: foot + 2, w: w - 6, h: boardTall - 5 };
  const inset = wide ? 6 : 3, tabRows = wide || low ? 2 : 1, tabsTall = tabRows * KEY + (tabRows - 1) * 3, clip = wide ? 9 : 4;
  const tabs = grid({ x: board.x + inset, y: board.y + board.h - inset - tabsTall - 1, w: board.w - inset * 2, h: tabsTall }, PAPER_COUNT, PAPER_COUNT / tabRows, 3);
  const sheet = { x: board.x + inset, y: board.y + inset + clip, w: board.w - inset * 2, h: tabs[0].y - 5 - board.y - inset - clip };
  const room = machine.y - HEAD, view = room >= 42 ? { x: wide ? 14 : 8, y: HEAD + (wide ? 12 : 6), w: Math.round(Math.min(wide ? 190 : 150, deskW * 0.42)), h: room - (wide ? 30 : 17) } : null;
  return {
    ...base, w, h, shape, kind: wide ? "wide" : "narrow", desk: { w: deskW, ground, lip }, machine, reels, meters, strip, play, plate, inside, foot, board, sheet, tabs, clip, view,
    keys: row(inside.x, last, inside.w, key, [1, 1, wide ? 1.9 : 1.7]), says: { x: sheet.x + (wide ? 10 : 6), y: sheet.y + (wide ? 8 : 6), w: sheet.w - (wide ? 20 : 12), h: sheet.h - (wide ? 14 : 8) },
  };
}

/** Where the dial, its two small keys and its knob go in the front of the desk. */
export function planTuning({ x, y, w, h }) { const knob = Math.min(h - 10, Math.round(w * 0.31)), glass = { x: x + 5, y: y + 6, w: w - knob - 16, h: h - KEY - 14 }; return { glass, keys: row(glass.x, glass.y + glass.h + 3, glass.w, KEY, [1, 1], 3), knob: { x: x + w - knob - 5, y: y + 2 + ((h - knob) >> 1), w: knob, h: knob } }; }
/** Three knobs side by side, each with its name under it. */
export const planFilters = ({ x, y, w, h }) => along(3, x + 2, w - 4).map((at) => { const size = Math.min(at.w - 6, h - 20); return { x: at.x, y: y + 3, w: at.w, h: h - 4, knob: { x: at.x + ((at.w - size) >> 1), y: y + 3, w: size, h: size }, name: { x: at.x, y: y + 4 + size, w: at.w, h: h - size - 5 } }; });
/** The clock to set, and a key for each time it might have been. */
export function planClock({ x, y, w, h }) { const size = Math.min(h - 8, Math.round(w * 0.42)), left = x + size + Math.max(6, Math.round((w * 0.44 - size) / 2)); return { face: { x: x + Math.max(4, Math.round((w * 0.44 - size) / 2)), y: y + 1 + ((h - size) >> 1), w: size, h: size }, keys: grid({ x: left + 4, y: y + 6, w: x + w - left - 9, h: h - 12 }, 4, 2) }; }
export const planCards = ({ x, y, w, h }) => grid({ x: x + 5, y: y + 6, w: w - 10, h: h - 11 }, 4, 2);
/** The report: its three questions along the top, and the answers to one of them under it. */
export const planReport = ({ x, y, w, h }, many) => { const top = row(x + 4, y + 5, w - 8, KEY - 2, [1, 1, 1], 3); return { asks: top, answers: grid({ x: x + 4, y: y + 5 + KEY + 1, w: w - 8, h: h - KEY - 10 }, many, many > 4 ? (w > 200 || h < 80 ? 5 : 3) : 2, 3) }; };

/** A sheet of paper with its top held down, its lower edge a little worn. */
function paper(p, { x, y, w, h }, shade) {
  shade(x + 2, y + 2, w, h, 26); p.rect(x - 1, y - 1, w + 2, h + 2, INK); lay(p, x, y, w, h, 224, 911, { strength: 0.12 });
  tint(p, x, y, w, 2, -40); tint(p, x + w - 1, y, 1, h, -34); tint(p, x, y + h - 1, w, 1, -44); const random = seeded(77);
  for (let i = 0; i < w / 26; i += 1) tint(p, x + 4 + Math.floor(random() * (w - 12)), y + h - 2, 2 + Math.floor(random() * 5), 1, -30);
}
function clipOn(p, { x, y, w }, deep) { const wide = Math.min(60, Math.round(w * 0.3)), at = x + ((w - wide) >> 1); const over = deep > 6 ? 5 : 3; p.rect(at - 1, y - deep, wide + 2, deep + over, INK); p.rect(at, y - deep + 1, wide, deep + over - 2, 122); p.rect(at, y - deep + 1, wide, 1, 220); p.rect(at, y + over - 3, wide, 2, 70); p.rect(at + (wide >> 1) - 4, y - deep + (deep > 6 ? 3 : 2), 8, 2, INK); }

/** The machine's face: painted metal in a wooden case, with screws at its corners. */
function drawMachine(p, plan, shade) {
  const { machine: { x, y, w, h }, reels, meters, strip, play } = plan; shade(x + 4, y + 3, w, h);
  p.rect(x - 1, y - 1, w + 2, h + 2, INK); lay(p, x, y, w, h, hour.wood - 34, 821, { strength: 0.8 }); tint(p, x, y, w, 1, 50); tint(p, x, y + h - 2, w, 2, -40);
  p.rect(x + 2, y + 2, w - 4, h - 4, INK); p.wash(x + 3, y + 3, w - 6, h - 6, (a, b) => 0.4 - (b / h) * 0.1 - Math.abs(a / w - 0.5) * 0.12); p.rect(x + 3, y + 3, w - 6, 1, 150);
  for (const a of [x + 5, x + w - 7]) for (const b of [y + 5, y + h - 7]) { p.rect(a, b, 2, 2, 190); p.set(a + 1, b + 1, INK); }
  for (const reel of reels) for (let j = -reel.r - 3; j <= reel.r + 3; j += 1) for (let i = -reel.r - 3; i <= reel.r + 3; i += 1) if (Math.hypot(i - 1, j - 2) < reel.r + 1.6) p.set(reel.x + i, reel.y + j, 38);
  // The tape runs from one reel to the other, under the heads.
  const low = play.y - 1; for (const [a, b] of [[reels[0], play.x], [reels[1], play.x + play.w]]) p.line(a.x + (b > a.x ? 1 : -1) * Math.round(a.r * 0.7), a.y + Math.round(a.r * 0.72), b, low, INK);
  for (const meter of meters) hollow(p, meter.x, meter.y, meter.w, meter.h, 40, hour);
  p.rect(strip.x - 1, strip.y - 1, strip.w + 2, strip.h + 2, INK); lay(p, strip.x, strip.y, strip.w, strip.h, 218, 823, { strength: 0.12 }); tint(p, strip.x, strip.y + strip.h - 1, strip.w, 1, -40);
  for (let b = 0; b < strip.h; b += 3) { p.set(strip.x, strip.y + b, INK); p.set(strip.x + strip.w - 1, strip.y + b + 1, INK); }
}

/** A shelf of tapes in their boxes, each with its label on the end. */
function boxes(p, { x, y, w }, shade) {
  const random = seeded(31); shade(x + 2, y + 5, w, 4); p.rect(x - 1, y - 1, w + 2, 6, INK); lay(p, x, y, w, 4, hour.lip, 841, { strength: 0.7 }); tint(p, x, y, w, 1, 44);
  for (let a = x + 3; a < x + w - 11;) { const wide = 7 + Math.floor(random() * 4), tall = 25 + Math.floor(random() * 3), gray = [70, 104, 140, 52][Math.floor(random() * 4)]; p.rect(a, y - tall - 1, wide + 2, tall, INK); p.rect(a + 1, y - tall, wide, tall - 1, gray); p.rect(a + 1, y - tall, 1, tall - 1, gray + 30); p.rect(a + 2, y - tall + 4, wide - 2, 9, 218); p.rect(a + 3, y - tall + 6, wide - 4, 1, 84); p.rect(a + 3, y - tall + 9, wide - 5, 1, 122); a += wide + 2 + (random() < 0.18 ? 6 : 0); }
}
function hangLamp(p, x, y, r, on) { const tall = Math.round(r * 0.6); p.rect(x, HEAD, 1, Math.max(0, y - tall - HEAD), INK); for (let j = 0; j < tall; j += 1) { const half = Math.round(2 + ((j + 1) / tall) ** 0.8 * (r - 2)); p.rect(x - half, y - tall + j, half * 2 + 1, 1, INK); p.set(x - half + 1, y - tall + j, 74); } p.rect(x - r, y, r * 2 + 1, 1, on ? 232 : 180); p.disc(x, y + 2, 2, 247); }
/** A mug and a pair of headphones, on the desk where there's room beside the machine. */
function phones(p, x, foot) { for (let a = -90; a <= 90; a += 4) { const t = (a * Math.PI) / 180; p.disc(Math.round(x + Math.sin(t) * 9), Math.round(foot - 7 - Math.cos(t) * 10), 1, INK); } for (const s of [-1, 1]) { p.rect(x + s * 9 - 3, foot - 10, 6, 10, INK); p.rect(x + s * 9 - 2, foot - 9, 3, 7, 104); } }

function drawStill(plan, on) {
  const { w, h, desk, machine, plate, inside, foot, board, sheet, clip, view, keys, tabs, shape } = plan, p = new PixelBuffer(w, h), shade = shader(p, w, h), wide = shape === "wide", lampX = Math.round(desk.w * (wide ? 0.56 : 0.66));
  wall(p, w, h, 40, [[lampX, HEAD + 34, on ? 108 : 126, wide ? 110 : 70]]);
  let weather = null;
  if (view) {
    weather = windowOn(p, view, "night", shade); lay(p, view.x - 4, view.y + view.h, view.w + 8, SILL - 2, hour.lip - 26, 811, { strength: 0.8 }); tint(p, view.x - 4, view.y + view.h, view.w + 8, 1, 40); p.rect(view.x - 4, view.y + view.h + SILL - 2, view.w + 8, 1, INK);
    hangLamp(p, lampX, Math.min(view.y + 24, machine.y - 8), wide ? 15 : 10, on);
    const left = lampX + (wide ? 24 : 16), across = desk.w - left - (wide ? 8 : 5), sign = across >= 44;
    if (sign) { const word = "QUIET", x = desk.w - (wide ? 10 : 6) - 40, y = view.y; shade(x + 2, y + 2, 38, 13); p.rect(x, y, 40, 13, INK); p.rect(x + 1, y + 1, 38, 11, on ? 247 : 44); capitals(p, x + 20, y + 4, word, on ? INK : 104); }
    if (machine.y - view.y > 62 && across > 50) boxes(p, { x: left, y: machine.y - 12, w: across }, shade);
  }
  // The desk: its worn top, and the front that the work is let into.
  p.rect(0, desk.ground - 1, desk.w, 1, INK); lay(p, 0, desk.ground, desk.w, desk.lip, hour.lip, 831, { strength: 0.9, knots: 1 }); tint(p, 0, desk.ground, desk.w, 1, 46); tint(p, machine.x + 2, desk.ground, machine.w, 2, -70);
  p.rect(0, plate.y - 1, desk.w, 1, INK); lay(p, 0, plate.y, desk.w, foot - plate.y, hour.wood - 12, 833, { knots: 3, strength: 0.8 }); tint(p, 0, plate.y, desk.w, 3, -44);
  if (machine.x > 30) { phones(p, machine.x + machine.w + ((desk.w - machine.x - machine.w) >> 1), desk.ground); }
  if (desk.w < w) p.rect(desk.w, desk.ground - 1, 1, h, INK);
  hollow(p, inside.x, inside.y, inside.w, inside.h, 30, hour);
  drawMachine(p, plan, shade);
  if (wide || shape === "low") slab(p, board, hour.lip - 22, 851, shade); else { p.rect(0, foot - 1, w, 1, INK); lay(p, 0, foot, w, h - foot, hour.lip - 22, 851, { knots: 2, strength: 0.8 }); tint(p, 0, foot, w, 1, 44); }
  paper(p, sheet, shade); clipOn(p, sheet, clip);
  for (const key of [...keys, ...tabs]) tint(p, key.x, key.y + key.h, key.w, 2, -40);
  const { back, title } = lintel(p, plan, hour, ["Signal Room"]);
  return { p, back, title, weather };
}

/** One reel at `turn`, with `full` of it wound with tape. */
export function reelAt(put, { x, y, r }, turn, full) {
  const third = (Math.PI * 2) / 3, wound = r * (0.34 + full * 0.5);
  for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) {
    const away = Math.hypot(i, j); if (away > r + 0.4) continue;
    const part = ((((Math.atan2(j, i) - turn) % third) + third) % third) / third, spoke = Math.abs(part - 0.5) < 0.17 + (0.1 * r) / (away + r * 0.6) - 0.06, lit = -(i + j) / (r * 2);
    put(x + i, y + j, away > r - 0.7 ? INK : away > r - 2.3 ? 204 : away < r * 0.09 + 0.5 ? INK : away < r * 0.26 ? (away > r * 0.2 && part < 0.12 ? 84 : 238) : spoke ? 190 + Math.round(lit * 5) * 9 : away < wound ? (Math.round(away) % 3 ? 36 : 58) : 104);
  }
}
/** The needle behind its glass. */
function meterAt(put, { x, y, w, h }, level, on) {
  const cx = x + (w >> 1), base = y + h + 4, r = h - 2, back = on ? 232 : 104;
  for (let j = 2; j < h; j += 1) for (let i = 1; i < w; i += 1) put(x + i, y + j, j === 2 ? back - 44 : back);
  for (let i = -5; i <= 5; i += 1) { const a = i * 0.17 * Math.min(1.35, w / h / 1.7); for (let k = 0; k < (i % 5 ? 2 : 4); k += 1) put(cx + Math.sin(a) * (r + 1 - k) * 1.25, base - Math.cos(a) * (r + 1 - k), i > 2 ? INK : 84); }
  const a = (-0.85 + level * 1.7) * Math.min(1.35, w / h / 1.7); for (let k = 5; k < r; k += 0.5) put(cx + Math.sin(a) * k * 1.25, base - Math.cos(a) * k, INK);
}

let kept = null; // the last still room, so starting a tape doesn't cut the wood again
/** The room, with a tape running or not. `live()` gives how loud it is now, from 0 to 1. */
export function drawSignalRoom(plan, { on = false, live = () => 0 } = {}) {
  if (kept?.plan !== plan) kept = { plan, still: {} };
  const { p, back, title, weather } = (kept.still[on] ??= drawStill(plan, on)), base = Uint32Array.from(p.pixels, opaque), { w, h, reels, meters } = plan;
  let level = 0;
  return {
    width: w, height: h, back, title, display: plan.display, pixels: p, steady: !on && !weather,
    frame(target, n, { still } = {}) {
      target.set(base); const { put } = brushes(target, w, h);
      weather?.(put, n); kept.turn = (kept.turn ?? 0.4) + (on && !still ? 0.34 : 0); level += ((on && !still ? live() : on ? 0.4 : 0) - level) * (still ? 1 : 0.6);
      reels.forEach((reel, i) => reelAt(put, reel, kept.turn * (i ? 1.15 : 0.9), i ? 0.45 : 0.85));
      meters.forEach((meter, i) => meterAt(put, meter, i ? level * 0.86 : level, on));
    },
  };
}
