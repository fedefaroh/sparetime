// The valley from the hill, with the power off. Each place lights up once you've put its power back.
import { clamp } from "./blackout-rules.js";
export const WIDE = 480, HIGH = 270;
const { abs, cos, hypot, max, min, PI, sin } = Math, speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** The night in order. `at` is where it is in the picture. */
export const PLACES = [
  { id: "street", name: "The High Street", at: [226, 186], what: "Go up the street and throw the switch in the yard.", ready: true },
  { id: "orchard", name: "The orchard", at: [324, 208], what: "Up through the rows of bare trees, to the switch in the pump house.", ready: true },
  { id: "hotel", name: "The hotel", at: [356, 168], what: "In by the front, down the corridors, and through to the boiler room.", ready: true },
  { id: "airfield", name: "The airfield", at: [190, 136], what: "Over the runway, with not much to hide behind, and up the control tower.", ready: true },
  { id: "forest", name: "The forest", at: [430, 196], what: "No lamps at all. Follow the line through the trees, and watch for torches.", ready: true },
  { id: "mast", name: "The mast", at: [282, 86], what: "Past the station on top of the hill, and up the mast to the last switch.", ready: true },
];
const far = (x) => 118 - 26 * Math.exp(-(((x - 282) / 74) ** 2)) - 14 * Math.exp(-(((x - 60) / 60) ** 2)) - 5 * sin(x / 31) - 2 * sin(x / 9), mid = (x) => 146 - 9 * sin(x / 70 + 1) - 4 * sin(x / 23) - 12 * Math.exp(-(((x - 372) / 60) ** 2)), low = (x) => 176 + 5 * sin(x / 55 + 2) + 3 * sin(x / 19), hill = (x) => 236 - 17 * Math.exp(-(((x - 392) / 92) ** 2)) + 5 * sin(x / 60);
export function drawValley(g, { lit = new Set(), at = null, time = 0, calm = false } = {}) {
  const px = (x, y, w, h, v) => { const n = Math.round(clamp(v) * 255); g.fillStyle = `rgb(${n},${n},${n})`; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  px(0, 0, WIDE, HIGH, 0.035);
  for (let i = 0; i < 210; i++) { const x = speck(i, 1) * WIDE, y = speck(i, 2) * 118, v = speck(i, 3), on = calm ? 1 : 0.8 + 0.2 * sin(time * (0.5 + v) + i); px(x, y, 1, 1, (0.16 + v * v * 0.6) * on); if (v > 0.97) { px(x - 1, y, 3, 1, 0.5 * on); px(x, y - 1, 1, 3, 0.5 * on); } }
  for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (hypot(x, y) < 12.6) px(404 + x, 42 + y, 1, 1, hypot(x + 4, y + 3) < 3.6 || hypot(x - 4, y - 4) < 2.8 || hypot(x - 2, y + 6) < 2 ? 0.68 : 0.93);
  for (let c = 0; c < 9; c++) { const cy = 24 + speck(c, 5) * 62, drift = calm ? 0 : time * (0.5 + speck(c, 6)); for (let k = 0; k < 7; k++) { const x = ((speck(c, 7) * 640 + k * 15 + drift) % 640) - 80; px(x, cy + (speck(c, k + 9) - 0.5) * 7, 22 + speck(c, k) * 26, 2, 0.1); } }
  for (let x = 0; x < WIDE; x++) { const a = far(x), b = mid(x), c = low(x); px(x, a, 1, HIGH - a, 0.085); px(x, a, 1, 1, 0.17); px(x, b, 1, HIGH - b, 0.115); px(x, b, 1, 1, 0.2); px(x, c, 1, HIGH - c, 0.15); px(x, c, 1, 1, 0.23); }
  // Fields and hedges, the river, and the road with the poles along it.
  for (let i = 0; i < 26; i++) { const x = speck(i, 31) * WIDE, y = max(low(x) + 4, 184 + speck(i, 32) * 34); for (let k = 0; k < 34; k++) if (speck(i, k + 40) > 0.25) px(x + k, y - k * 0.16, 1, 1 + (speck(i, k) > 0.6 ? 1 : 0), 0.085); }
  for (let i = 0; i < 150; i++) { const t = i / 150, y = 150 + t * 84, x = 306 - 90 * t + 34 * sin(t * 6.4); px(x, y, 3 + t * 11, 1, 0.24 + ((i * 7) % 5) * 0.03 + (abs(x - 330) < 20 ? 0.12 : 0)); }
  const poles = [[160, 156], [212, 196], [270, 204], [352, 206], [392, 182], [440, 204]]; poles.forEach(([x, y], i) => { px(x + 14, y - 13, 1, 13, 0.07); px(x + 11, y - 12, 7, 1, 0.07); const n = poles[i + 1]; if (n) for (let k = 0; k <= n[0] - x; k++) { const t = k / (n[0] - x); px(x + 14 + k, y - 12 + (n[1] - y) * t + sin(t * PI) * 4, 1, 1, 0.08); } });
  const on = (id) => lit.has(id), win = (id, x, y, w = 2, h = 2) => px(x, y, w, h, on(id) ? 0.95 : 0.05), glow = (id, x, y, r) => { if (!on(id)) return; for (let j = -r; j <= r; j++) for (let i = -r * 2; i <= r * 2; i++) { const d = hypot(i / 2, j) / r; if (d < 1 && (i + j) % 2 === 0 && speck(i, j) > d) px(x + i, y + j, 1, 1, 0.36); } };
  // The High Street: roofs down both sides of a road, and the clock.
  { const [x, y] = PLACES[0].at; glow("street", x, y + 6, 22); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const hx = x - 46 + i * 11 + r * 5, hy = y + r * 11 - (i % 3) * 2, h = 8 + (i * 5 + r) % 4; for (let k = 0; k < 5; k++) px(hx + 4 - k, hy - h - 5 + k, 2 + k * 2, 1, 0.1); px(hx, hy - h, 10, h + 3, r ? 0.27 : 0.22); px(hx + (i % 2 ? 1 : 7), hy - h - 7, 2, 5, 0.12); win("street", hx + 2, hy - h + 2); win("street", hx + 6, hy - h + 2); if (r) win("street", hx + 2, hy - 3, 6, 3); } px(x - 1, y - 33, 9, 30, 0.3); for (let k = 0; k < 8; k++) px(x + 3 - k * 0.55, y - 41 + k, 1 + k * 1.1, 1, 0.1); px(x + 1, y - 30, 5, 5, on("street") ? 1 : 0.55); px(x + 3, y - 29, 1, 2, 0.05); px(x + 3, y - 28, 2, 1, 0.05); }
  // The orchard, in rows, with the pump house.
  { const [x, y] = PLACES[1].at; glow("orchard", x + 34, y, 12); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const tx = x - 44 + i * 9 + r * 3, ty = y - 6 + r * 7; px(tx, ty - 5, 1, 6, 0.05); px(tx - 2, ty - 7, 5, 1, 0.07); px(tx - 1, ty - 9, 1, 3, 0.07); px(tx + 1, ty - 9, 1, 3, 0.07); px(tx + 2, ty - 8, 1, 1, 0.09); } px(x + 38, y - 8, 11, 11, 0.32); for (let k = 0; k < 5; k++) px(x + 43 - k * 1.4, y - 13 + k, 2 + k * 2.8, 1, 0.1); win("orchard", x + 42, y - 4, 3, 3); }
  // The hotel, all windows.
  { const [x, y] = PLACES[2].at; glow("hotel", x, y - 6, 20); px(x - 26, y - 22, 52, 26, 0.3); px(x - 28, y - 24, 56, 2, 0.4); for (const s of [-1, 1]) { px(x + s * 22 - 6, y - 31, 12, 9, 0.3); for (let k = 0; k < 7; k++) px(x + s * 22 - k, y - 38 + k, 1 + k * 2, 1, 0.12); } for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) win("hotel", x - 23 + i * 5.4, y - 20 + r * 5.4); px(x - 3, y - 2, 6, 6, 0.08); px(x - 6, y - 3, 12, 1, 0.5); }
  // The airfield: two hangars, a tower, and the strip.
  { const [x, y] = PLACES[3].at; glow("airfield", x, y, 14); for (let k = 0; k < 6; k++) px(x - 40 + k * 3, y + 6 + k * 1.2, 74, 1, 0.21); for (let i = 0; i < 8; i++) win("airfield", x - 36 + i * 10, y + 9, 1, 1); for (const o of [-26, -6]) { for (let k = 0; k < 6; k++) px(x + o - k * 0.4 + 2, y - 8 + k, 13 + k * 0.8, 1, 0.24); px(x + o, y - 3, 18, 8, 0.28); px(x + o + 3, y - 1, 12, 6, on("airfield") ? 0.7 : 0.07); } px(x + 22, y - 12, 4, 17, 0.3); px(x + 19, y - 17, 10, 6, 0.36); win("airfield", x + 20, y - 15, 8, 2); }
  // The forest.
  { const [x, y] = PLACES[4].at; for (let i = 0; i < 90; i++) { const tx = x - 48 + speck(i, 60) * 104, ty = y - 14 + (i / 90) * 34, h = 13 + speck(i, 61) * 9; for (let k = 0; k < h; k++) px(tx - k * 0.27, ty - h + k, 1 + k * 0.54, 1, 0.045 + (i % 4) * 0.018); } if (on("forest")) for (let i = 0; i < 7; i++) { px(x - 34 + i * 12, y - 4 + (i % 3) * 5, 2, 2, 0.95); glow("forest", x - 34 + i * 12, y - 3 + (i % 3) * 5, 4); } }
  // The mast, on top of everything.
  { const [x, y] = PLACES[5].at, top = y - 52; for (let k = 0; k < 58; k++) { const w = 1 + k * 0.13; px(x - w, top + k, 1, 1, 0.42); px(x + w, top + k, 1, 1, 0.42); if (k % 6 === 0) px(x - w, top + k, w * 2, 1, 0.36); } px(x, top - 6, 1, 7, 0.5); px(x - 8, y + 4, 11, 5, 0.3); win("mast", x - 6, y + 5); if (on("mast")) for (const k of [0, 20, 40]) px(x - 1, top + k, 3, 2, 1); }
  // Whichever one you're looking at: four corners round it.
  const place = PLACES.find((p) => p.id === at); if (place) { const [x, y] = place.at, [w, h] = at === "mast" ? [15, 34] : at === "forest" || at === "orchard" ? [52, 26] : at === "street" ? [56, 30] : [42, 26], cy = at === "mast" ? y - 22 : at === "street" || at === "hotel" ? y - 12 : y; for (const [s, t] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { px(x + s * w - (s > 0 ? 6 : 0), cy + t * h, 7, 1, 1); px(x + s * w, cy + t * h - (t > 0 ? 6 : 0), 1, 7, 1); } }
  // You, on the near hill, with the torch.
  for (let x = 0; x < WIDE; x++) { const y = hill(x); px(x, y, 1, HIGH - y, 0.045); px(x, y, 1, 1, 0.13); if (speck(x, 80) > 0.55) px(x, y - 1 - speck(x, 81) * 3, 1, 3, 0.05); }
  const X = 392, Y = hill(392) + 1, sway = calm ? 0 : sin(time * 0.9) * 0.6;
  for (let k = 0; k < 46; k++) for (let j = -k * 0.24; j <= k * 0.24; j++) if ((k + Math.round(j)) % 2 === 0 && speck(k, j + 90) > k / 60) px(X - 11 - k, Y - 17 + k * 0.42 + j + sway * k * 0.05, 1, 1, 0.3 - k * 0.003);
  px(X - 4, Y - 9, 4, 9, 0.17); px(X + 1, Y - 9, 4, 9, 0.17); px(X - 5, Y - 1, 5, 2, 0.05); px(X + 1, Y - 1, 5, 2, 0.05); px(X - 6, Y - 24, 12, 16, 0.4); px(X - 6, Y - 10, 12, 2, 0.32); px(X - 1, Y - 13, 1, 5, 0.24); px(X - 7, Y - 23, 2, 10, 0.34); px(X + 5, Y - 23, 2, 11, 0.34); px(X - 11, Y - 17 + sway, 5, 2, 0.4); px(X - 13, Y - 18 + sway, 3, 3, 0.95);
  px(X - 5, Y - 25, 10, 3, 0.86); px(X + 4, Y - 24, 3, 8, 0.8); px(X - 3, Y - 31, 7, 7, 0.72); px(X - 4, Y - 34, 9, 5, 0.12); px(X - 2, Y - 35, 5, 1, 0.12); // a scarf and a wool hat
  for (let k = 0; k < 20; k++) px(X + 7 - k * 0.55, Y - 29 + k, 2, 1, k < 12 ? 0.6 : 0.1); px(X - 5, Y - 21, 10, 1, 0.12);
}
export const placeAt = (x, y) => PLACES.find((p) => { const [a, b] = p.at; return abs(x - a) < (p.id === "mast" ? 18 : 46) && y > b - (p.id === "mast" ? 62 : 38) && y < b + 22; }) ?? null;
