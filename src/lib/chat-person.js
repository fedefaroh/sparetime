// The person in Sparetime Chat: everything they can be made of, and how they're drawn, sitting at a table and facing you.
// Heights are in units up from the table's edge: they're about a hundred tall. No React.
import { Light } from "./night-drive-light.js";
import { outlined } from "./sill-plants.js";

const { sin, cos, abs, hypot, max, min, round, floor, PI } = Math, INK = 0.04;
const SKIN = { light: 0.92, fair: 0.82, medium: 0.7, tan: 0.57, brown: 0.43, deep: 0.3 };
export const HAIRS = [0.1, 0.27, 0.45, 0.66, 0.9], CLOTH = [0.16, 0.34, 0.52, 0.7, 0.9];

/** What there is to choose from, all of it free: [id, name]. The first of each is what they start with, or without. */
export const CHOICES = {
  who: [["light", "Light"], ["fair", "Fair"], ["medium", "Medium"], ["tan", "Tan"], ["brown", "Brown"], ["deep", "Deep"], ["cat", "Cat"], ["owl", "Owl"]],
  hair: [["short", "Short"], ["crop", "Cropped"], ["bob", "Bob"], ["long", "Long"], ["curls", "Curls"], ["round", "Afro"], ["bun", "Bun"], ["none", "None"]],
  face: [["plain", "Plain"], ["freckles", "Freckles"], ["rosy", "Rosy"], ["lashes", "Lashes"], ["stubble", "Stubble"], ["tache", "Moustache"], ["beard", "Beard"], ["full", "Big beard"]],
  wear: [["jumper", "Jumper"], ["stripes", "Stripes"], ["shirt", "Shirt"], ["bib", "Dungarees"], ["coat", "Coat"], ["hood", "Hoodie"], ["cardigan", "Cardigan"], ["oilskin", "Raincoat"]],
  hat: [["none", "No hat"], ["beanie", "Beanie"], ["bobble", "Bobble hat"], ["cap", "Flat cap"], ["brim", "Wide brim"], ["phones", "Headphones"], ["flower", "Flower"], ["night", "Nightcap"]],
  glasses: [["none", "None"], ["round", "Round"], ["square", "Square"], ["half", "Half-moon"], ["dark", "Dark"], ["monocle", "Monocle"], ["patch", "Eyepatch"], ["goggles", "Goggles"]],
};
export const SHADED = { hair: HAIRS.length, wear: CLOTH.length, hat: CLOTH.length };
export const isAnimal = ({ who }) => who === "cat" || who === "owl";
const flat = (n, of) => of[max(0, min(of.length - 1, n | 0))];

/** Draws in units, from (`x0`, `y0`) on `l`. Shapes catch the light from the upper left, in three steps. */
class Pen {
  constructor(l, x0, y0, u) { Object.assign(this, { l, x0, y0, u }); }
  each(x, y, rx, ry, draw) {
    const { x0, y0, u, l } = this, [cx, cy, a, b] = [x0 + x * u, y0 + y * u, max(0.5, rx * u), max(0.5, ry * u)];
    for (let j = floor(cy - b); j <= cy + b; j += 1) for (let i = floor(cx - a); i <= cx + a; i += 1) { const [dx, dy] = [(i + 0.5 - cx) / a, (j + 0.5 - cy) / b]; if (dx * dx + dy * dy > 1.02) continue; const v = draw((i + 0.5 - x0) / u, (j + 0.5 - y0) / u, dx, dy); if (v !== null) l.set(i, j, v); }
  }
  el(x, y, rx, ry, v, much = 1) { this.each(x, y, rx, ry, (_, __, dx, dy) => { const d = -dx * 0.55 - dy * 0.75; return v + (d > 0.52 ? 0.07 : d < -0.62 ? -0.12 : 0) * much; }); }
  dot(x, y, r, v) { if (r * this.u < 0.8) this.l.set(floor(this.x0 + x * this.u), floor(this.y0 + y * this.u), v); this.each(x, y, r, r, () => v); }
  shape(points, v) { const { x0, y0, u, l } = this; l.shape(points.map(([x, y]) => [x0 + x * u, y0 + y * u]), typeof v === "function" ? (i, j) => v((i + 0.5 - x0) / u, (j + 0.5 - y0) / u) : v); }
  /** A line `r` thick either side, going thinner or fatter to `r2`. */
  limb(x, y, x2, y2, r, r2, v) {
    const { x0, y0, u, l } = this, long = max(1, hypot(x2 - x, y2 - y) * u * 1.6), from = []; for (let i = 0; i <= long; i += 1) { const k = i / long; from.push([x0 + (x + (x2 - x) * k) * u, y0 + (y + (y2 - y) * k) * u, max(0.5, (r + (r2 - r) * k) * u)]); }
    // A line's never so thin that it slips between the pixels.
    for (const [cx, cy] of from) l.set(floor(cx), floor(cy), typeof v === "function" ? v((cx - x0) / u, (cy - y0) / u) : v);
    for (const [cx, cy, q] of from) for (let j = floor(cy - q); j <= cy + q; j += 1) for (let i = floor(cx - q); i <= cx + q; i += 1) if (hypot(i + 0.5 - cx, j + 0.5 - cy) <= q) l.set(i, j, typeof v === "function" ? v((i + 0.5 - x0) / u, (j + 0.5 - y0) / u) : v);
  }
  line(x, y, x2, y2, v, r = 0.45) { this.limb(x, y, x2, y2, r, r, v); }
  /** A curve from one end to the other, `deep` in the middle. */
  bow(x, y, wide, deep, v, r = 0.5) { let was = null; for (let i = 0; i <= 8; i += 1) { const k = i / 8, at = [x - wide + wide * 2 * k, y + sin(k * PI) * deep]; if (was) this.line(...was, ...at, v, r); was = at; } }
}

const knit = (v, how, x, y) => {
  if (how === "stripes") return floor((y + 200) / 5.5) % 2 ? v : v > 0.5 ? v - 0.34 : v + 0.44;
  if (how === "jumper") return v + (floor(x / 1.7 + 100) % 2 ? (floor(y / 1.7 + 100) % 2 ? 0.03 : 0) : -0.03);
  if (how === "oilskin") return v + (x < -14 && x > -18 ? 0.16 : 0);
  return v;
};

/** One arm, from the shoulder to wherever the hand is. */
function arm(p, side, elbow, hand, v, skin, how) {
  const cloth = (x, y) => knit(v, how, x, y) - (x * side > 26 ? 0.08 : 0); p.limb(side * 23, -39, ...elbow, 7, 6, cloth); p.limb(...elbow, hand[0], hand[1], 6, 4.6, cloth);
  const [dx, dy] = [hand[0] - elbow[0], hand[1] - elbow[1]], long = hypot(dx, dy) || 1; p.dot(hand[0] + (dx / long) * 3.4, hand[1] + (dy / long) * 3.4, 4.3, skin);
}

function body(p, look, skin) {
  const how = look.wear, v = flat(look.wearShade, CLOTH), light = v > 0.5, other = light ? v - 0.3 : v + 0.36, under = v > 0.75 ? 0.3 : 0.88;
  if (how === "hood") p.el(0, -52, 17, 9, v - 0.06);
  p.shape([[-5.5, -64], [5.5, -64], [7, -48], [-7, -48]], skin - 0.12);
  p.shape([[-8, -55], [8, -55], [22, -49], [29, -40], [31, 2], [-31, 2], [-29, -40], [-22, -49]], (x, y) => knit(v, how, x, y) + (x < -20 ? 0.05 : x > 21 ? -0.09 : 0));
  if (how === "jumper" || how === "stripes") { p.el(0, -53.5, 9.5, 4, other, 0.4); p.el(0, -56, 7, 2.6, skin - 0.12, 0); }
  if (how === "shirt") { p.shape([[-7, -56], [7, -56], [0, -43]], skin); p.shape([[-8, -57], [-1, -46], [-9, -43], [-13, -52]], min(0.95, v + 0.12)); p.shape([[8, -57], [1, -46], [9, -43], [13, -52]], v - 0.05); p.line(0, -44, 0, 0, v - 0.16, 0.4); for (let y = -38; y < 0; y += 10) p.dot(0, y, 1.1, under); }
  if (how === "bib") { p.shape([[-8, -55], [8, -55], [22, -49], [29, -40], [31, 2], [-31, 2], [-29, -40], [-22, -49]], (x) => under - (x > 21 ? 0.09 : 0)); p.el(0, -55, 7, 3, skin - 0.12, 0); p.shape([[-16, -34], [16, -34], [22, 2], [-22, 2]], v); for (const s of [-1, 1]) { p.limb(s * 13, -33, s * 14, -51, 2.6, 2.6, v); p.dot(s * 13, -32, 2, other); } p.shape([[-7, -24], [7, -24], [6, -13], [-6, -13]], v + (light ? -0.1 : 0.1)); }
  if (how === "coat" || how === "oilskin") { p.shape([[-7, -56], [7, -56], [5, 2], [-5, 2]], how === "coat" ? under : v - 0.08); p.shape([[-7, -57], [-3, -28], [-14, -34], [-17, -51]], min(0.96, v + 0.13)); p.shape([[7, -57], [3, -28], [14, -34], [17, -51]], v + 0.05); p.el(0, -56, 6, 2.6, skin - 0.12, 0); for (const y of [-22, -10]) { p.dot(-8, y, 1.7, other); if (how === "oilskin") p.line(-8, y, 5, y, other, 0.7); } }
  if (how === "hood") { p.shape([[-9, -56], [9, -56], [0, -45]], skin - 0.1); p.limb(-9, -55, -1, -44, 3, 3, min(0.96, v + 0.08)); p.limb(9, -55, 1, -44, 3, 3, v); for (const s of [-1, 1]) { p.line(s * 4, -43, s * 4.6, -31, other, 0.7); p.dot(s * 4.6, -30, 1.1, other); } p.shape([[-14, -14], [14, -14], [18, 0], [-18, 0]], v - 0.07); }
  if (how === "cardigan") { p.shape([[-8, -56], [8, -56], [0, -24]], under); p.el(0, -56, 7, 3, skin - 0.1, 0); p.line(-9, -55, 0, -23, other, 1.4); p.line(9, -55, 0, -23, other, 1.4); p.line(0, -23, 0, 0, other, 1); for (const y of [-19, -9]) p.dot(3, y, 1.4, INK); }
}

/** The hair that's behind the head, then what's in front of it. */
function hair(p, look, front) {
  const v = flat(look.hairShade, HAIRS), id = look.hair, strand = (x, y) => v + (floor(x * 0.8 + abs(y) * 0.25 + 90) % 4 ? 0 : 0.08) + (x < -5 && y < -86 ? 0.06 : 0);
  if (id === "none") return;
  if (!front) { if (id === "long") { p.each(0, -70, 20, 24, strand); p.shape([[-20, -72], [20, -72], [21, -38], [13, -34], [-13, -34], [-21, -38]], strand); } if (id === "bob") p.each(0, -72, 20, 21, (x, y) => (y > -58 ? null : strand(x, y))); if (id === "round") p.each(0, -80, 26, 24, (x, y) => v + ((floor(x / 2 + 60) * 7 + floor(y / 2 + 60) * 5) % 6 ? 0 : 0.1)); if (id === "bun") p.el(0, -99, 7, 6.5, v); if (id === "curls") for (let i = 0; i < 9; i += 1) { const e = PI + (i / 8) * PI; p.el(cos(e) * 17, -74 + sin(e) * 18, 6, 6, v); } return; }
  const window = { short: [11.8, 15, -69], crop: [13.6, 16.4, -71], bob: [12.5, 14.4, -65.4], long: [12, 16, -68], curls: [12, 14, -67], round: [12, 14.5, -68], bun: [13, 16.5, -70] }[id], reach = { short: -74, crop: -79, bob: -57, long: -60, curls: -78, round: -78, bun: -76 }[id];
  p.each(0, -75.5, 16.2, 18.4, (x, y, dx, dy) => { const inside = (x / window[0]) ** 2 + ((y - window[2]) / window[1]) ** 2 < 1; if (inside || y > reach) return null; return id === "crop" && dx * dx + dy * dy > 0.98 ? v : strand(x, y); });
  if (id === "short") { p.shape([[-12, -90], [9, -92], [12, -81], [-2, -84], [-12, -78]], strand); } if (id === "curls") for (let i = 0; i < 6; i += 1) p.el(-12 + i * 4.8, -88 + abs(i - 2.5) * 1.2, 4.2, 4, v);
  if (id === "long") { p.shape([[0, -93], [-15, -84], [-15, -74], [-3, -88]], strand); p.shape([[0, -93], [15, -84], [15, -74], [2, -88]], strand); }
}

function hat(p, look, top, wide) {
  const v = flat(look.hatShade, CLOTH), other = v > 0.5 ? v - 0.3 : v + 0.34, k = wide / 16, id = look.hat, y = top + 8, rib = (x) => v + (floor(x / 2.2 + 80) % 3 ? 0 : -0.09);
  if (id === "beanie" || id === "bobble") { p.each(0, y, 17.5 * k, 15, (x, b) => (b > y ? null : rib(x))); p.shape([[-17.6 * k, y - 4], [17.6 * k, y - 4], [17.2 * k, y + 2.5], [-17.2 * k, y + 2.5]], (x) => other + (floor(x / 2.2 + 80) % 2 ? 0.05 : -0.04)); if (id === "bobble") p.el(0, y - 17, 5.5, 5.5, other); }
  if (id === "cap") { p.each(-1, y - 1, 19 * k, 10, (x, b) => (b > y + 1 ? null : v + (floor(x / 4 + 80) % 2 === floor(b / 4 + 80) % 2 ? 0.07 : 0))); p.shape([[-17 * k, y], [17 * k, y], [21 * k, y + 4], [-14 * k, y + 4]], v - 0.08); }
  if (id === "brim") { p.each(0, y - 1, 13.5 * k, 15, (x, b) => (b > y ? null : v)); p.el(0, y + 1, 29 * k, 4, v, 0.8); p.shape([[-13.4 * k, y - 5], [13.4 * k, y - 5], [13.6 * k, y - 1], [-13.6 * k, y - 1]], other); }
  if (id === "phones") { for (let i = 0; i <= 30; i += 1) { const e = PI + (i / 30) * PI; p.dot(cos(e) * 18.5 * k, y + 8 + sin(e) * 20, 1.9, v); } for (const s of [-1, 1]) { p.el(s * 18.5 * k, y + 13, 4.6, 7, v); p.el(s * 18.5 * k, y + 13, 2.2, 4, other, 0); } }
  if (id === "flower") { const [x, b] = [12 * k, y + 1]; for (let i = 0; i < 5; i += 1) { const e = (i / 5) * PI * 2 - 0.4; p.el(x + cos(e) * 4.2, b + sin(e) * 4.2, 3, 3, max(0.62, v), 0.6); } p.dot(x, b, 2, 0.24); }
  if (id === "night") { p.shape([[-16.5 * k, y], [16.5 * k, y], [12 * k, y - 15], [22 * k, y - 9], [25 * k, y + 9], [20 * k, y + 8], [17 * k, y - 3]], (x, b) => (floor((x + b) / 5 + 80) % 2 ? v : v + 0.14)); p.shape([[-16.5 * k, y], [-9 * k, y - 13], [12 * k, y - 15], [17 * k, y]], (x, b) => (floor((x + b) / 5 + 80) % 2 ? v : v + 0.14)); p.limb(-16.5 * k, y, 16.5 * k, y, 2.6, 2.6, 0.92); p.el(23 * k, y + 11, 4, 4, 0.92); }
}

function glasses(p, look, eye) {
  const { x, y, r } = eye, id = look.glasses, rim = 0.06, ring = (cx, q, fill = null) => p.each(cx, y, q, q, (_, __, dx, dy) => (dx * dx + dy * dy > (1 - 1.5 / q) ** 2 ? rim : fill)); if (id === "none") return;
  if (id === "round" || id === "goggles") { const q = r + (id === "goggles" ? 3.4 : 1.7); if (id === "goggles") p.line(-16, y, 16, y, 0.16, 1.6); for (const s of [-1, 1]) ring(s * x, q); p.line(-x + q, y, x - q, y, rim, 0.6); if (id === "round") for (const s of [-1, 1]) p.line(s * (x + q), y, s * 14.5, y - 1, rim, 0.5); }
  if (id === "square" || id === "dark") { const [a, b] = [r + 2.4, r + 1.4]; for (const s of [-1, 1]) { if (id === "dark") p.shape([[s * x - a, y - b], [s * x + a, y - b], [s * x + a * 0.8, y + b], [s * x - a * 0.8, y + b]], (i, j) => (i - s * x + (j - y) > -3 && i - s * x + (j - y) < -1.6 ? 0.5 : rim)); else for (const [c, d, e, f] of [[-a, -b, a, -b], [-a, b, a, b], [-a, -b, -a, b], [a, -b, a, b]]) p.line(s * x + c, y + d, s * x + e, y + f, rim, 0.6); p.line(s * (x + a), y - 2, s * 14.5, y - 2, rim, 0.5); } p.line(-x + a, y - 1, x - a, y - 1, rim, 0.6); }
  if (id === "half") { for (const s of [-1, 1]) { p.bow(s * x, y + 2, r + 2, 4.4, rim, 0.5); p.line(s * x - r - 2, y + 2, s * x + r + 2, y + 2, rim, 0.4); } p.line(-x + r + 2, y + 2, x - r - 2, y + 2, rim, 0.5); }
  if (id === "monocle") { ring(x, r + 2.8); p.line(x + r + 2, y + 2, x + r + 5, y + 20, rim, 0.4); } if (id === "patch") { p.line(-14, y - 9, 14, y - 2, rim, 0.8); p.el(x, y, r + 2.4, r + 2.4, 0.1, 0.5); }
}

/** Lashes go on last, so they show in front of any glasses. */
function lashes(p, { x, y, r }, v) { for (const s of [-1, 1]) { p.line(s * (x + r * 0.8), y - r * 0.6, s * (x + r + 3.6), y - r - 2, v, 0.5); p.line(s * (x + r * 0.3), y - r * 0.9, s * (x + r * 0.7), y - r - 3, v, 0.4); } }

/** The face: `eyes` is where they're looking (x, y from -1 to 1), `shut` closes them, `lift` raises the brows, and `mouth` is "smile", "open", "small" or "grin". */
function face(p, look, skin, { eyes, shut, lift, mouth }) {
  const cat = look.who === "cat", owl = look.who === "owl", eye = owl ? { x: 7.6, y: -74, r: 4.6 } : cat ? { x: 7, y: -73, r: 3.6 } : { x: 6, y: -73, r: 2.9 }, line = skin < 0.4 ? 0.04 : 0.1, soft = skin + (skin < 0.4 ? 0.14 : -0.16), { x, y, r } = eye;
  if (cat) { for (const s of [-1, 1]) p.el(s * 3.6, -63.5, 5, 4, min(0.97, skin + 0.24), 0.4); p.shape([[-2.4, -68], [2.4, -68], [0, -65]], 0.12); for (const s of [-1, 1]) for (const d of [-1.6, 0.6, 2.8]) p.line(s * 8, -64 + d * 0.5, s * 21, -65 + d * 1.5, skin > 0.6 ? 0.3 : 0.86, 0.3); }
  if (owl) { for (const s of [-1, 1]) p.each(s * x, y, 9, 9.6, (_, __, dx, dy) => min(0.97, skin + 0.2) - (floor(Math.atan2(dy, dx) * 5 + 40) % 2 ? 0.05 : 0)); }
  if (look.face === "rosy") for (const s of [-1, 1]) p.each(s * 9, -66, 3.6, 2.4, (a, b) => ((floor(a * 1.6 + 60) + floor(b * 1.6 + 140)) % 2 ? skin + (skin < 0.5 ? 0.16 : -0.15) : null));
  if (look.face === "freckles") for (const [a, b] of [[-9, -67], [-6.4, -65.6], [-3.6, -67], [9, -67], [6.4, -65.6], [3.6, -67], [0, -66]]) p.dot(a, b, 0.55, soft - (skin < 0.4 ? 0 : 0.12));
  for (const s of [-1, 1]) {
    if (shut) { p.bow(s * x, y - (owl ? 0 : 0.4), r, shut === "glad" ? -2 : 1.4, line, 0.6); continue; }
    p.el(s * x, y + (cat || owl ? 0 : 0.4), r, r * (cat || owl ? 1 : 0.76), 0.96, 0); const [a, b] = [s * x + eyes[0] * r * 0.42, y + eyes[1] * r * 0.38]; if (cat) p.el(a, b, r * 0.36, r * 0.86, 0.04, 0); else p.dot(a, b, r * (owl ? 0.56 : 0.62), 0.04); p.dot(a - r * 0.24, b - r * 0.3, max(0.5, r * 0.17), 0.99);
    if (!owl) p.bow(s * x, y - r * 0.44, r * 1.08, -r * 0.4, line, 0.5);
  }
  if (!cat && !owl) { const brow = max(0.06, min(0.55, flat(look.hairShade, HAIRS) - 0.05)); for (const s of [-1, 1]) p.limb(s * 3, -79.6 - lift * 2, s * 9, -80 - lift * 1.4, 0.9, 0.6, skin < 0.4 ? 0.04 : brow); p.line(0.4, -72, 1.6, -67.4, soft, 0.5); p.line(1.6, -67.4, -1, -66.8, soft, 0.5); }
  if (owl) { p.shape([[-2.8, -70], [2.8, -70], [0, -62.5]], 0.62); p.line(0, -69, 0, -64, 0.4, 0.4); if (mouth === "open") p.shape([[-2, -64], [2, -64], [0, -60.5]], 0.1); }
  const h = flat(look.hairShade, HAIRS), at = cat ? -61.5 : -61;
  if (look.face === "stubble") p.each(0, -63, 12.4, 9, (a, b) => (b > -66 && (floor(a * 1.3 + 60) + floor(b * 1.3 + 140)) % 2 ? skin - 0.13 : null));
  if (look.face === "beard" || look.face === "full") { const [w, d] = look.face === "full" ? [14.6, 19] : [13.4, 11.4]; p.each(0, -66, w, d, (a, b) => (b < -68 + abs(a) * -0.5 + 3 || (a / 6.4) ** 2 + ((b + 62) / 2.7) ** 2 < 0.42 ? null : h + (floor(a + 60) % 3 ? 0 : 0.07))); }
  if (look.face === "tache" || look.face === "full") for (const s of [-1, 1]) { p.limb(s * 1.4, -65, s * 6, -63.8, 1.7, 1.3, h); p.limb(s * 6, -63.8, s * 9, -66, 1.2, 0.5, h); }
  if (!owl) { if (mouth === "open") { p.el(0, at, 2.7, 1.5, 0.08, 0); } else if (mouth === "grin") { p.each(0, at - 1.2, 5, 4.4, (_, b) => (b < at - 1 ? null : b < at + 0.6 ? 0.96 : 0.1)); } else p.bow(0, at - (mouth === "small" ? 0 : 0.8), mouth === "small" ? 2.6 : 4.2, mouth === "small" ? 0.6 : 2, line, 0.6); }
  return eye;
}

function head(p, look, skin, how) {
  const { who } = look;
  if (who === "cat") { for (const s of [-1, 1]) { p.shape([[s * 4, -84], [s * 17, -74], [s * 16, -95]], skin); p.shape([[s * 8, -85], [s * 15, -78], [s * 14.4, -90]], min(0.96, skin + 0.26)); } p.el(0, -71, 17.5, 14.5, skin); for (const x of [-4, 0, 4]) p.line(x, -85, x * 0.7, -80, skin > 0.4 ? skin - 0.24 : skin + 0.2, 0.8); for (const s of [-1, 1]) for (const y of [-72, -68]) p.line(s * 17, y, s * 13, y + 0.6, skin > 0.4 ? skin - 0.24 : skin + 0.2, 0.7); }
  else if (who === "owl") { for (const s of [-1, 1]) p.shape([[s * 3, -86], [s * 16, -80], [s * 17, -96]], skin - 0.05); p.each(0, -73, 18, 16.5, (x, y) => skin + ((floor(x / 3 + 40) + floor(y / 3 + 60)) % 3 ? 0 : 0.09)); }
  else { for (const s of [-1, 1]) { p.el(s * 14.4, -71, 3, 4.2, skin - 0.03); p.dot(s * 14.6, -71, 1.2, skin - 0.16); } p.each(0, -72.5, 14.5, 17, (_, __, dx, dy) => { const d = -dx * 0.55 - dy * 0.6; return skin + (d > 0.5 ? 0.06 : d < -0.66 ? -0.1 : 0); }); }
  return face(p, look, skin, how);
}

const clear = (w, h) => { const l = new Light(w, h); l.level.fill(-1); return l; };
export const skinOf = (look) => (isAnimal(look) ? max(0.2, flat(look.hairShade, HAIRS)) : SKIN[look.who] ?? SKIN.medium);

/**
 * Draws them with the table's edge at `base` and their middle at `cx`, `u` pixels to a unit. `how` is what they're doing:
 * { t, eyes, shut, lift, mouth, tilt, sip, wave, chin, dim }, all of it optional.
 */
export function drawPerson(target, cx, base, u, look, how = {}) {
  const { t = 0, eyes = [0, 0], shut = false, lift = 0, mouth = "smile", tilt = 0, sip = 0, wave = 0, chin = 0, dim = 1, mug = true } = how, w = Math.ceil(76 * u), h = Math.ceil(116 * u), left = round(cx - w / 2), top = round(base - 113 * u), breath = sin(t * 1.5) * 0.5, skin = skinOf(look), cloth = flat(look.wearShade, CLOTH), sleeve = look.wear === "bib" ? (cloth > 0.75 ? 0.3 : 0.88) : cloth;
  const lay = (dx, dy, draw, side = 0) => {
    const l = clear(w, h), p = new Pen(l, w / 2 + dx * u, 113 * u + dy * u, u); draw(p); outlined(l, INK);
    // A sleeve is part of what it's sewn to: no line where it leaves the shoulder.
    if (side) for (let i = 0; i < l.level.length; i += 1) if (l.level[i] === Math.fround(INK)) { const [x, y] = [((i % w) - w / 2) / u, floor(i / w) / u - 113]; if (y > -52 && y < -31 && x * side < 25) l.level[i] = -1; }
    for (let j = 0; j < h; j += 1) { const y = top + j; if (y < 0 || y >= target.height) continue; for (let i = 0; i < w; i += 1) { const v = l.level[j * w + i], x = left + i; if (v >= 0 && x >= 0 && x < target.width) target.level[y * target.width + x] = v * dim; } }
  };
  const [hx, hy] = [tilt * 2.4, breath], animal = isAnimal(look), covered = ["beanie", "bobble", "cap", "brim", "night"].includes(look.hat), thin = { ...look, hair: covered && (look.hair === "bun" || look.hair === "curls" || look.hair === "round") ? "short" : look.hair };
  if (!animal && look.hair !== "none") lay(hx, hy, (p) => hair(p, covered && look.hair !== "long" && look.hair !== "bob" ? { ...look, hair: "none" } : look, false));
  lay(0, breath * 0.4, (p) => body(p, look, skin));
  lay(hx, hy, (p) => { const eye = head(p, look, skin, { eyes, shut, lift, mouth }); if (!animal) hair(p, thin, true); glasses(p, look, eye); if (look.face === "lashes" && !shut) lashes(p, eye, skin < 0.4 ? 0.04 : 0.1); hat(p, look, animal ? -90 : -93, animal ? 17.5 : 16); });
  // The left arm holds the chin, or waves, or lies on the table. The right one has the mug.
  const ease = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], k = max(wave, chin), rest = [[-33, -13], [-13, -4]], up = wave > chin ? [[-35, -36], [-32 + sin(t * 11) * 4, -66]] : [[-26, -14], [-9, -52]];
  lay(0, 0, (p) => arm(p, -1, ease(rest[0], up[0], k), ease(rest[1], up[1], k), sleeve, skin, look.wear), -1);
  const hand = ease([13, -5], [9, -51], sip), elbow = ease([33, -13], [31, -26], sip); lay(0, 0, (p) => { if (mug) { const [x, y] = [hand[0] - 5, hand[1] - 1 - sip * 4]; p.shape([[x - 5, y - 7], [x + 5, y - 7], [x + 4.4, y + 5], [x - 4.4, y + 5]], (a) => (a - x < -2.6 ? 0.98 : 0.86)); p.line(x - 5, y - 3, x + 5, y - 3, 0.3, 0.6); } arm(p, 1, elbow, hand, sleeve, skin, look.wear); }, 1);
}

/** One choice, by itself, for its place in the tray: their head, or what they're wearing. */
export function drawChoice(l, kind, look) {
  const { width: w, height: h } = l, bust = kind === "wear", u = bust ? min(h / 58, w / 66) : min(h / (kind === "hat" || kind === "hair" ? 54 : 47), w / 46); drawPerson(l, w / 2, bust ? h + u : h + u * 55 - Math.max(0, h - u * 54) * 0.8, u, look, { mug: false, eyes: [0, 0] });
}
