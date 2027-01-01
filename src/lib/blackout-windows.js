// What's painted by hand on Bell Row: the names over the doors, what's in the windows, and who's looking out of them.
import { painted, shade } from "./blackout-make.js";
const { PI, cos, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const blob = (p, x, y, rx, ry, v) => { p.fillStyle = typeof v === "number" ? shade(v) : v; p.beginPath(); p.ellipse(x, y, rx, ry, 0, 0, PI * 2); p.fill(); };
const block = (p, x, y, w, h, v, r = 0) => { p.fillStyle = typeof v === "number" ? shade(v) : v; p.beginPath(); p.roundRect(x, y, w, h, r); p.fill(); };
const shape = (p, points, v) => { p.fillStyle = typeof v === "number" ? shade(v) : v; p.beginPath(); points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); p.fill(); };

/** A shop's name, as the signwriter left it: a line round the board, a shadow on the letters, and the weather since. */
export function nameOver(name, dark, seed) {
  return painted(1480, 110, (p, w, h) => {
    block(p, 0, 0, w, h, dark ? 0.1 : 0.84);
    for (let i = 0; i < 150; i++) { p.fillStyle = shade(speck(i, seed) > 0.5 ? 1 : 0, 0.035); p.fillRect(speck(i, seed + 1) * w, speck(i, seed + 2) * h, 60 + speck(i, seed + 3) * 260, 1.5); }
    p.strokeStyle = shade(dark ? 0.62 : 0.3); p.lineWidth = 3; p.strokeRect(13, 11, w - 26, h - 22); p.lineWidth = 1; p.strokeRect(20, 18, w - 40, h - 36);
    p.font = '800 68px "Anybody", "Arial Black", sans-serif'; p.textBaseline = "middle"; p.textAlign = "center"; p.letterSpacing = "26px";
    p.fillStyle = shade(dark ? 0.36 : 0.56); p.fillText(name, w / 2 + 17, h / 2 + 8); p.fillStyle = shade(dark ? 0.96 : 0.07); p.fillText(name, w / 2 + 13, h / 2 + 4);
    const wide = p.measureText(name).width; for (const s of [-1, 1]) { const x = w / 2 + s * (wide / 2 + 62); p.fillStyle = shade(dark ? 0.7 : 0.25); p.beginPath(); p.moveTo(x - 20, h / 2); p.lineTo(x, h / 2 - 7); p.lineTo(x + 20, h / 2); p.lineTo(x, h / 2 + 7); p.fill(); p.fillRect(x + s * 26 - (s < 0 ? 90 : 0), h / 2 - 1.5, 90, 3); }
    for (let i = 0; i < 60; i++) { p.fillStyle = shade(dark ? 0.1 : 0.84, 0.5); p.fillRect(speck(i, seed + 5) * w, speck(i, seed + 6) * h, 2 + speck(i, seed + 7) * 9, 1 + speck(i, seed + 8) * 2.5); }
    const g = p.createLinearGradient(0, 0, 0, h); g.addColorStop(0, shade(0, 0.4)); g.addColorStop(0.35, shade(0, 0)); p.fillStyle = g; p.fillRect(0, 0, w, h);
  });
}

/** What there is to see in a lit window: curtains, a plant, and sometimes somebody waving. */
export const lookingOut = () => [0, 1, 2, 3, 4].map((k) => painted(220, 260, (p, w, h) => {
  const room = p.createRadialGradient(w / 2, 40, 10, w / 2, 90, 230); room.addColorStop(0, shade(1)); room.addColorStop(1, shade(k === 3 ? 0.56 : 0.72)); p.fillStyle = room; p.fillRect(0, 0, w, h);
  if (k === 0) { block(p, 128, 96, 42, 54, 0.45, 2); block(p, 133, 101, 32, 44, 0.72); } // a picture on the far wall
  if (k === 2) { blob(p, 110, 24, 44, 15, 0.5); block(p, 108, 0, 4, 14, 0.3); }
  if (k === 1 || k === 4) { // somebody looking out, and somebody waving
    p.fillStyle = shade(0.1); p.beginPath(); p.moveTo(44, h); p.bezierCurveTo(46, 188, 74, 170, 98, 164); p.lineTo(122, 164); p.bezierCurveTo(148, 170, 172, 190, 174, h); p.fill(); blob(p, 110, 126, 27, 34, 0.12); block(p, 98, 150, 24, 22, 0.1);
    if (k === 1) { blob(p, 110, 104, 33, 23, 0.07); blob(p, 110, 84, 13, 11, 0.07); } else { shape(p, [[74, 112], [146, 112], [138, 84], [82, 84]], 0.24); block(p, 66, 108, 88, 8, 0.2, 4); p.strokeStyle = shade(0.1); p.lineWidth = 20; p.lineCap = "round"; p.beginPath(); p.moveTo(160, 206); p.lineTo(180, 150); p.lineTo(170, 96); p.stroke(); blob(p, 169, 78, 12, 16, 0.14); for (let i = 0; i < 4; i++) block(p, 158 + i * 7, 54 + Math.abs(i - 1.5) * 5, 5, 22, 0.14, 2); }
  }
  if (k === 2) { p.strokeStyle = shade(0.14); p.lineWidth = 3; for (let i = 0; i < 11; i++) { const a = -1.3 + i * 0.26, x = 98 + sin(a) * 52, y = 202 - cos(a) * 82; p.beginPath(); p.moveTo(98, 214); p.quadraticCurveTo(98 + sin(a) * 18, 160, x, y); p.stroke(); p.save(); p.translate(x, y); p.rotate(a); blob(p, 0, 0, 8, 19, 0.22 + (i % 3) * 0.08); p.restore(); } shape(p, [[74, 208], [122, 208], [115, h], [81, h]], 0.3); block(p, 70, 202, 56, 11, 0.38, 3); block(p, 146, 222, 34, 38, 0.16, 3); }
  if (k === 3) { shape(p, [[70, h], [70, 214], [150, 214], [150, h]], 0.2); blob(p, 88, 190, 17, 23, 0.14); block(p, 126, 150, 9, 66, 0.2); shape(p, [[106, 152], [154, 152], [143, 110], [117, 110]], 0.96); p.strokeStyle = shade(0.3); p.lineWidth = 2; p.strokeRect(106, 151, 48, 1); } // a cat, and a lamp
  for (const s of [0, 1]) for (let i = 0; i < 9; i++) { const x = s ? w - i * 5.6 - 6 : i * 5.6; p.fillStyle = shade(0.42 + 0.22 * Math.abs(sin(i * 1.7 + k))); p.beginPath(); p.moveTo(x, 0); p.lineTo(x + 7, 0); p.quadraticCurveTo(x + 7 + (s ? 9 : -9), h * 0.62, x + 7, h); p.lineTo(x, h); p.fill(); }
  for (let i = 0; i < 15; i++) block(p, i * 15, 0, 15.5, 24 + 4 * sin(i * 1.3), 0.5 + 0.14 * Math.abs(sin(i * 2.1)), 3);
}));

// What each shop puts in its window. Every one's drawn standing on the sill, `s` across and somewhere about 1 high.
const jar = (p, x, y, s, v) => { block(p, x - s * 0.3, y - s * 0.7, s * 0.6, s * 0.7, v, s * 0.1); block(p, x - s * 0.24, y - s * 0.84, s * 0.48, s * 0.15, v * 0.5, 2); block(p, x - s * 0.22, y - s * 0.5, s * 0.44, s * 0.28, Math.min(1, v * 1.7)); block(p, x - s * 0.25, y - s * 0.66, s * 0.06, s * 0.6, shade(1, 0.25)); };
const IN = {
  HATS(p, x, y, s, i) { block(p, x - s * 0.03, y - s * 0.62, s * 0.06, s * 0.62, 0.4); blob(p, x, y - 2, s * 0.2, s * 0.05, 0.36); const t = y - s * 0.62, v = [0.16, 0.62, 0.34][i % 3]; blob(p, x, t, s * (i % 3 === 1 ? 0.52 : 0.38), s * 0.07, v); if (i % 3 === 0) block(p, x - s * 0.2, t - s * 0.42, s * 0.4, s * 0.42, v, 3); else blob(p, x, t - s * 0.08, s * 0.22, s * 0.2, v); block(p, x - s * 0.21, t - s * 0.09, s * 0.42, s * 0.07, i % 3 === 1 ? 0.15 : 0.6); },
  CHEMIST(p, x, y, s, i) { if (i % 2) jar(p, x, y, s * 0.9, 0.5); else { blob(p, x, y - s * 0.3, s * 0.3, s * 0.3, 0.42); block(p, x - s * 0.07, y - s * 0.86, s * 0.14, s * 0.36, 0.42); blob(p, x, y - s * 0.94, s * 0.1, s * 0.13, 0.6); blob(p, x - s * 0.1, y - s * 0.38, s * 0.07, s * 0.12, shade(1, 0.4)); } },
  POST(p, x, y, s, i) { const a = 0.5 + (i % 3) * 0.12; block(p, x - s * 0.4, y - s * 0.5, s * 0.8, s * 0.5, a); p.strokeStyle = shade(0.2); p.lineWidth = 3; p.beginPath(); p.moveTo(x, y); p.lineTo(x, y - s * 0.5); p.moveTo(x - s * 0.4, y - s * 0.24); p.lineTo(x + s * 0.4, y - s * 0.24); p.stroke(); if (i % 2) { block(p, x - s * 0.26, y - s * 0.84, s * 0.56, s * 0.34, 0.68); block(p, x + s * 0.1, y - s * 0.8, s * 0.13, s * 0.13, 0.25); } },
  IRON(p, x, y, s, i) { if (i % 3 === 0) { shape(p, [[x - s * 0.32, y - s * 0.5], [x + s * 0.32, y - s * 0.5], [x + s * 0.22, y], [x - s * 0.22, y]], 0.5); p.strokeStyle = shade(0.4); p.lineWidth = 3; p.beginPath(); p.arc(x, y - s * 0.5, s * 0.3, PI, 0); p.stroke(); } else if (i % 3 === 1) { blob(p, x, y - s * 0.24, s * 0.28, s * 0.24, 0.3); p.strokeStyle = shade(0.3); p.lineWidth = 5; p.beginPath(); p.arc(x, y - s * 0.44, s * 0.2, PI, 0); p.stroke(); shape(p, [[x + s * 0.2, y - s * 0.3], [x + s * 0.46, y - s * 0.5], [x + s * 0.3, y - s * 0.16]], 0.3); } else { block(p, x - 3, y - s * 1.1, 6, s * 0.8, 0.55); block(p, x - s * 0.15, y - s * 0.4, s * 0.3, s * 0.4, 0.42, 5); } },
  BARBER(p, x, y, s, i) { if (i % 2) { block(p, x - s * 0.1, y - s * 0.9, s * 0.2, s * 0.82, 0.9); for (let k = 0; k < 5; k++) shape(p, [[x - s * 0.1, y - s * (0.16 + k * 0.16)], [x + s * 0.1, y - s * (0.24 + k * 0.16)], [x + s * 0.1, y - s * (0.16 + k * 0.16)], [x - s * 0.1, y - s * (0.08 + k * 0.16)]], 0.2); blob(p, x, y - s * 0.96, s * 0.12, s * 0.1, 0.6); blob(p, x, y - s * 0.04, s * 0.14, s * 0.06, 0.5); } else for (let k = 0; k < 3; k++) { block(p, x + (k - 1) * s * 0.26 - s * 0.09, y - s * (0.44 + (k % 2) * 0.16), s * 0.18, s * (0.44 + (k % 2) * 0.16), 0.34 + k * 0.14, 3); block(p, x + (k - 1) * s * 0.26 - s * 0.035, y - s * (0.58 + (k % 2) * 0.16), s * 0.07, s * 0.16, 0.7); } },
  HONEY(p, x, y, s, i) { if (i % 3 === 1) { for (let k = 0; k < 6; k++) blob(p, x, y - s * (0.08 + k * 0.125), s * (0.4 - k * k * 0.0105), s * 0.085, 0.5 + (k % 2) * 0.1); block(p, x - s * 0.07, y - s * 0.13, s * 0.14, s * 0.13, 0.05, 6); } else for (let k = 0; k < 3; k++) jar(p, x + [-0.24, 0.24, 0][k] * s, y - (k > 1 ? s * 0.44 : 0), s * 0.5, 0.56); },
  BOOKS(p, x, y, s, i) { let at = x - s * 0.46; for (let k = 0; at < x + s * 0.4; k++) { const w = s * (0.07 + speck(k, i) * 0.07), h = s * (0.56 + speck(k, i + 4) * 0.3), v = 0.16 + speck(k, i + 8) * 0.55; block(p, at, y - h, w - 1.5, h, v); block(p, at, y - h * 0.8, w - 1.5, 3, v > 0.45 ? 0.2 : 0.75); block(p, at, y - h * 0.22, w - 1.5, 2, v > 0.45 ? 0.2 : 0.75); at += w; } },
  FINCH(p, x, y, s, i) { for (let r = 0; r < 4; r++) for (let k = 0; k < 4 - r; k++) { const bx = x + (k - (3 - r) / 2) * s * 0.23, by = y - r * s * 0.22; block(p, bx - s * 0.1, by - s * 0.21, s * 0.2, s * 0.21, 0.34 + ((r + k + i) % 2) * 0.2, 3); block(p, bx - s * 0.1, by - s * 0.15, s * 0.2, s * 0.09, 0.78); blob(p, bx, by - s * 0.21, s * 0.1, s * 0.022, 0.66); } },
  REGAL(p, x, y, s, i) { block(p, x - s * 0.42, y - s * 1.16, s * 0.84, s * 1.16, 0.66); block(p, x - s * 0.36, y - s * 1.1, s * 0.72, s * 0.76, 0.18); if (i % 2) { blob(p, x, y - s * 0.66, s * 0.18, s * 0.2, 0.74); shape(p, [[x - s * 0.34, y - s * 0.35], [x - s * 0.1, y - s * 0.52], [x + s * 0.1, y - s * 0.52], [x + s * 0.34, y - s * 0.35]], 0.5); } else { blob(p, x + s * 0.14, y - s * 0.84, s * 0.12, s * 0.12, 0.9); shape(p, [[x - s * 0.36, y - s * 0.34], [x - s * 0.1, y - s * 0.7], [x + s * 0.1, y - s * 0.46], [x + s * 0.22, y - s * 0.58], [x + s * 0.36, y - s * 0.34]], 0.5); } for (let k = 0; k < 2; k++) block(p, x - s * (0.3 - k * 0.08), y - s * (0.25 - k * 0.11), s * (0.6 - k * 0.16), s * 0.055, 0.12); },
};
/** A shop window that's still whole: what's in it, two shelves deep, behind glass that hasn't been cleaned since the power went. */
export function shopWindow(name, across, high, seed, broken = false) {
  return painted(Math.round(across * 190), Math.round(high * 190), (p, w, h) => {
    const g = p.createLinearGradient(0, 0, 0, h); g.addColorStop(0, shade(0.04)); g.addColorStop(1, shade(0.15)); p.fillStyle = g; p.fillRect(0, 0, w, h);
    const draw = IN[name] ?? IN.FINCH, size = 92, many = Math.max(1, Math.floor(w / (size * 1.06)));
    for (const [y, dim, s] of [[h * 0.5, 0.5, 0.8], [h - 12, 1, 1]]) { block(p, 0, y, w, 7, 0.32 * dim); p.globalAlpha = dim; for (let i = 0; i < many; i++) { const x = ((i + 0.5) / many) * w + (speck(i, seed) - 0.5) * 8, luck = broken ? speck(i, seed + y) : 1; if (luck < 0.25) continue; p.save(); if (luck < 0.6) { p.translate(x, y - size * s * 0.2); p.rotate(luck < 0.42 ? 1.5 : -1.5); p.translate(-x, -y + size * s * 0.36); } draw(p, x, y, size * s, i + Math.floor(seed * 7)); p.restore(); } p.globalAlpha = 1; }
    if (!broken) for (let i = 0; i < 4; i++) { const x = speck(i, seed + 3) * w; p.fillStyle = shade(1, 0.03 + speck(i, seed) * 0.03); p.beginPath(); p.moveTo(x, 0); p.lineTo(x + 30 + speck(i, 2) * 60, 0); p.lineTo(x - 90, h); p.lineTo(x - 150, h); p.fill(); }
  });
}
/** A notice somebody's put up. */
export const notice = (lines, v = 0.86) => painted(220, 300, (p, w, h) => {
  block(p, 0, 0, w, h, v); p.strokeStyle = shade(0.25); p.lineWidth = 3; p.strokeRect(12, 12, w - 24, h - 24); p.textAlign = "center"; p.textBaseline = "middle"; p.fillStyle = shade(0.1);
  lines.forEach((line, i) => { p.font = `800 ${i ? 27 : 38}px "Anybody", "Arial Black", sans-serif`; p.fillText(line, w / 2, 70 + i * 56 + (i ? 12 : 0), w - 44); }); for (let i = 0; i < 5; i++) { p.fillStyle = shade(0, 0.05); p.fillRect(0, speck(i, 3) * h, w, 2); }
});
