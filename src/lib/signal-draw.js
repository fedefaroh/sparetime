// The operator's desk at Alder Street, drawn in the fixed artwork palette.
import { makePen } from "./lastkick-pen.js";

export const CANVAS = { width: 216, height: 112 };
const DESK = 78;
const DIGITS = { 1: [".X.", "XX.", ".X.", ".X.", "XXX"], 2: ["XX.", "..X", ".X.", "X..", "XXX"], 3: ["XX.", "..X", ".X.", "..X", "XX."] };

function colors({ ink, soft, faint, paper, surface }) {
  return { fg: ink, mid: soft, low: faint, bg: paper, lit: surface, on: surface };
}

function room(p) {
  const { c } = p;
  p.rect(0, 0, 216, 112, c.bg);
  p.fill(0, 0, 216, DESK - 18, c.low, 5);
  p.rect(0, DESK - 18, 216, 1, c.low); // panelling
  for (let x = 6; x < 170; x += 12) p.rect(x, DESK - 17, 1, 17, c.low);
}

function outside(p, night) {
  const { c } = p;
  const mast = night ? c.low : c.fg;
  p.rect(6, 7, 46, 42);
  p.rect(8, 9, 42, 38, night ? c.fg : c.lit);
  p.fill(8, 34, 42, 13, c.mid, 2, (i, j) => j > 6 + Math.sin(i / 6) * 3); // the valley
  p.fill(8, 34, 42, 13, c.low, 1, (i, j) => j > 10 + Math.sin(i / 9 + 2) * 2);
  p.line(34, 14, 30, 41, mast);
  p.line(34, 14, 38, 41, mast);
  for (let y = 19; y < 40; y += 5) p.line(34 - (y - 14) * 0.15, y, 34 + (y - 14) * 0.15, y + 3, mast);
  p.rect(34, 11, 1, 3, night ? c.lit : mast);
  if (night) [[13, 14], [21, 20], [17, 31], [43, 17], [46, 30], [25, 12]].forEach(([x, y]) => p.rect(x, y, 1, 1, c.lit));
  else {
    p.oval(16, 16, 4, 1, c.low, 2);
    p.oval(22, 19, 5, 1, c.low, 2);
  }
  p.rect(28, 9, 1, 38, night ? c.mid : c.fg);
  p.rect(8, 27, 42, 1, night ? c.mid : c.fg);
  p.rect(4, 49, 50, 2);
}

function clock(p, minutes, tick) {
  const { c } = p;
  p.oval(74, 21, 11, 11, c.fg);
  p.oval(74, 21, 9, 9, c.lit);
  for (let i = 0; i < 12; i++) p.rect(74 + Math.sin((i * Math.PI) / 6) * 8, 21 - Math.cos((i * Math.PI) / 6) * 8, 1, 1);
  const hand = (turn, size, color) => p.line(74, 21, 74 + Math.sin(turn * Math.PI * 2) * size, 21 - Math.cos(turn * Math.PI * 2) * size, color);
  hand(minutes / 720, 4, c.fg);
  hand(minutes / 60, 7, c.fg);
  hand(tick / 60, 7, c.low);
}

function switchboard(p, { cords, ringing }) {
  const { c } = p;
  p.rect(94, 8, 60, 42);
  p.rect(95, 9, 58, 40, c.mid);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 8; col++) {
    const x = 99 + col * 7;
    const y = 21 + row * 9;
    p.rect(x - 1, y - 1, 4, 4, c.fg);
    p.rect(x, y, 2, 2, c.low);
  }
  for (let col = 0; col < 8; col++) p.rect(99 + col * 7, 13, 3, 3, ringing && col === 6 ? c.lit : c.fg);
  const cord = (a, b, sag) => {
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      p.rect(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * sag, 1, 1, c.lit);
    }
    p.rect(a[0] - 1, a[1] - 1, 3, 3, c.lit);
    p.rect(b[0] - 1, b[1] - 1, 3, 3, c.lit);
  };
  cord([100, 22], [114, 31], 12);
  cord([121, 22], [128, 40], 8);
  if (cords) cord([149, 22], [135, 40], 14);
}

/** Studio B's door. Someone has a light on in there when the piano is heard. */
function door(p, lit) {
  const { c } = p;
  p.rect(174, 8, 36, 90);
  p.rect(176, 10, 32, 88, c.mid);
  p.rect(180, 15, 24, 26);
  p.rect(181, 16, 22, 24, lit ? c.lit : c.fg);
  p.sprite(["XXXX.", "X...X", "XXXX.", "X...X", "XXXX."], 190, 25, lit ? c.fg : c.low);
  p.rect(180, 48, 24, 40, c.fg);
  p.rect(181, 49, 22, 38, c.mid);
  p.rect(178, 54, 3, 2, c.lit);
  if (lit) {
    p.rect(176, 96, 32, 2, c.lit);
    p.fill(170, 98, 44, 8, c.lit, 2, (i, j) => i > 6 - j && i < 38 + j);
  }
}

function headphones(p, x, y) {
  p.line(x, y + 6, x + 1, y + 2);
  p.line(x + 1, y + 2, x + 4, y);
  p.line(x + 4, y, x + 7, y);
  p.line(x + 7, y, x + 10, y + 2);
  p.line(x + 10, y + 2, x + 11, y + 6);
  p.rect(x - 1, y + 6, 3, 5);
  p.rect(x + 10, y + 6, 3, 5);
}

function desk(p) {
  const { c } = p;
  p.rect(0, DESK, 168, 2);
  p.rect(0, DESK + 2, 168, 9, c.lit);
  p.fill(0, DESK + 2, 168, 9, c.low, 5);
  p.rect(0, DESK + 11, 168, 23);
  p.rect(168, 98, 48, 14, c.low);
  p.fill(168, 98, 48, 14, c.mid, 2);
  [10, 62, 114].forEach((x) => { p.rect(x, DESK + 15, 44, 15, c.mid); p.rect(x + 1, DESK + 16, 42, 13, c.fg); p.rect(x + 18, DESK + 21, 8, 1, c.low); });
}

function lamp(p, turned) {
  const { c } = p;
  p.rect(12, 75, 16, 3);
  p.rect(19, 62, 2, 13);
  p.fill(10, 53, 20, 10, c.fg, 1, (i, j) => i >= 5 - j / 2 && i <= 14 + j / 2);
  p.rect(13, 63, 14, 1, c.lit);
  p.fill(6, 64, 28, 11, c.lit, 2, (i, j) => i > 8 - j * 0.7 && i < 19 + j * 0.7 && (i < 12 || i > 15));
  p.rect(11, 80, 19, 7); // the card, taped down
  p.rect(12, 81, 17, 5, c.lit);
  p.rect(14, 82, turned ? 11 : 13, 1, c.mid);
  p.rect(14, 84, turned ? 13 : 7, 1, c.mid);
}

function receiver(p, { channel, speaker, level, frame }) {
  const { c } = p;
  p.rect(48, 52, 62, 26);
  p.rect(49, 53, 60, 24, c.mid);
  p.fill(51, 55, 18, 20, speaker ? c.lit : c.fg, 2); // the grille
  p.rect(73, 55, 33, 12, c.fg); // the meter
  p.rect(74, 56, 31, 10, c.lit);
  for (let i = 0; i < 7; i++) p.rect(76 + i * 4, 57 + Math.abs(i - 3) * 0.7, 1, 2, i > 4 ? c.fg : c.low);
  const turn = -1.05 + level * 2.1;
  p.line(89, 65, 89 + Math.sin(turn) * 10, 65 - Math.cos(turn) * 7);
  [1, 2, 3].forEach((n, i) => {
    const on = n === channel;
    p.rect(74 + i * 11, 69, 9, 7, on ? c.lit : c.fg);
    p.sprite(DIGITS[n], 77 + i * 11, 70, on ? c.fg : c.low);
  });
  if (speaker && level > 0.1) [0, 1].forEach((i) => {
    const r = 4 + ((frame + i * 4) % 8);
    p.line(46 - r / 2, 65 - r, 44 - r / 2, 65 - r / 2, c.mid);
    p.line(44 - r / 2, 65 - r / 2, 44 - r / 2, 65 + r / 2, c.mid);
  });
}

function tape(p, frame) {
  const { c } = p;
  p.rect(116, 50, 44, 28);
  p.rect(117, 51, 42, 26, c.mid);
  [127, 149].forEach((x, i) => {
    p.oval(x, 61, 8, 8, c.fg);
    p.oval(x, 61, 6 - i * 2, 6 - i * 2, c.low);
    for (let k = 0; k < 3; k++) {
      const a = frame * 0.35 + (k * Math.PI * 2) / 3;
      p.rect(x + Math.cos(a) * 4, 61 + Math.sin(a) * 4, 2, 2, c.lit);
    }
    p.rect(x, 61, 1, 1, c.lit);
  });
  p.line(127, 70, 149, 70, c.fg);
  p.rect(135, 69, 6, 5);
}

function logbook(p, entries) {
  const { c } = p;
  p.rect(66, 80, 38, 8);
  p.rect(67, 81, 17, 6, c.lit);
  p.rect(86, 81, 17, 6, c.lit);
  for (let i = 0; i < Math.min(entries, 6); i++) p.rect((i < 3 ? 69 : 88), 82 + (i % 3) * 2, 11 + ((i * 5) % 3), 1, c.mid);
  p.line(106, 87, 113, 82); // the pencil
}

function mug(p, frame) {
  const { c } = p;
  p.rect(36, 71, 7, 8);
  p.rect(37, 72, 5, 1, c.low);
  p.rect(43, 73, 2, 1);
  p.rect(44, 74, 1, 2);
  p.rect(43, 76, 2, 1);
  for (let i = 0; i < 7; i++) if (i % 3) p.rect(39 + Math.sin((i + frame * 0.5) / 2) * 1.5, 69 - i * 1.5, 1, 1, c.low);
}

/**
 * Draws the desk in the artwork `palette`. scene: { channel, speaker, headphones, playing, sounding, piano,
 * ringing, cords, turned, night, entries, minutes, level }. `minutes` may hold part of a
 * minute; `level` (0 to 1) moves the needle, or it moves by itself. `frame` moves on while something plays.
 */
export function drawDesk(ctx, palette, scene, frame) {
  const p = makePen(ctx, colors(palette));
  const level = scene.level ?? (scene.sounding ? 0.45 + Math.sin(frame * 1.9) * 0.18 + Math.sin(frame * 0.7) * 0.15 : 0);
  room(p);
  outside(p, scene.night);
  clock(p, scene.minutes, Math.round((scene.minutes % 1) * 60));
  switchboard(p, { cords: scene.cords, ringing: scene.ringing && frame % 8 < 5 });
  door(p, scene.piano);
  desk(p);
  lamp(p, scene.turned);
  mug(p, frame);
  receiver(p, { channel: scene.channel, speaker: scene.speaker, level, frame });
  tape(p, scene.playing ? frame : 0);
  logbook(p, scene.entries);
  if (scene.headphones) headphones(p, 134, 78);
  else {
    p.rect(162, 20, 3, 2);
    headphones(p, 158, 22);
  }
}
