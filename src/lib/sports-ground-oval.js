// The track, and the evening going on round it: the same clubhouse, lamps and valley as the soccer, seen from the other side of the lanes. No React.
import { Light } from "./night-drive-light.js";
import { athlete, LOOKS, viewOf } from "./sports-ground-athletes.js";
import { BEACON, clubhouse, HIGH, MAST, shade, SKYLINE as TOP, valley } from "./sports-ground-match.js";
import { KITS, limb, speck } from "./sports-ground-people.js";
import { HALF, HOP, HURDLES, LANE, LINE, MARKS, order, place, R, RUNG, SWING, WIDE, ZONE } from "./sports-ground-track.js";
export { HIGH };
const [HOUSE, SKYWIDE] = [1500, 1500];
const [S, T] = [22, 13]; // pixels to a metre along the picture, and into it
const [LEFT, RIGHT] = [-80, 66];
const FULL = (RIGHT - LEFT) * S;
const [OUTER, INNER] = [R + WIDE + LANE / 2, R - LANE / 2];
const MID = TOP + 26 + OUTER * T; // the row across the middle of the grass
const DEEP = Math.ceil(MID + OUTER * T + 70);
const TALL = 47;
const LAMPS = [420, 1130, 2030, 2760];
const [LONG, SHORT] = [30, 8.7]; // half the soccer pitch, in the middle
const col = (x) => (x - LEFT) * S;
const row = (z) => MID + z * T;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const kitOf = (team) => (team ? { shirt: 0.12, trim: 0.95, shorts: 0.55, socks: 0.14, vest: true, band: true } : { ...KITS.harbour, shorts: 0.16, socks: 0.9, vest: true });
const COATS = { Peg: { shirt: 0.95, trim: 0.1, shorts: 0.12, socks: 0.12, long: true }, Hal: { shirt: 0.3, trim: 0.7, shorts: 0.12, socks: 0.12, long: true }, Nell: { shirt: 0.36, trim: 0.85, shorts: 0.16, socks: 0.16, long: true }, Wen: { shirt: 0.2, trim: 0.5, shorts: 0.36, socks: 0.36, long: true } };

function goal(p, side) {
  const [x, far, near] = [col(LONG * side), row(-2), row(2)];
  const back = 24 * side;
  for (let i = 0; i <= 8; i += 1) { const y = far + ((near - far) * i) / 8; for (let k = 0; k < 34; k += 1) p.add(x + back * (1 - k / 50), y - k, 0.13); }
  for (let j = 0; j < 7; j += 1) for (let k = 0; k <= near - far; k += 1) p.add(x + back * (1 - j / 10), far + k - j * 5.5, 0.12);
  for (let k = 0; k < 30; k += 1) { p.add(x + (back * k) / 30, near, 0.25); p.add(x + back * 0.34 * (k / 30), near - 34, 0.2); }
  limb(p, x, far, x, far - 34, 2, 0.72); limb(p, x, far - 34, x, near - 34, 2, 0.86); limb(p, x, near, x, near - 34, 3, 0.98);
}
/** Everything that stays where it is. The sky is left at -1, so the valley shows through. */
function paint(evening) {
  const p = new Light(FULL, DEEP);
  p.level.fill(-1);
  const wet = evening === "rain";
  // Eight lamps' worth of light: four you can see, and four behind you.
  const across = new Float32Array(FULL);
  for (let c = 0; c < FULL; c += 1) for (const l of LAMPS) across[c] += Math.exp(-(((c - l) / 330) ** 2));
  const top = TOP - 20;
  p.rect(0, top, FULL, TOP - top, 0.1);
  for (let r = TOP; r < DEEP; r += 1) {
    const z = (r - MID) / T;
    const into = 0.56 * (Math.exp(-(((z + 14) / 11) ** 2)) + Math.exp(-(((z - 14) / 11) ** 2)));
    for (let c = 0; c < FULL; c += 1) {
      const x = LEFT + c / S;
      const dx = Math.abs(x) - HALF;
      const far = dx > 0 ? Math.hypot(dx, z) : Math.abs(z); // from the middle of the oval
      const chute = x < -HALF && x > LINE - 94 && z > INNER && z < OUTER;
      const grain = speck(c, r) - 0.5;
      const light = 0.62 + across[c] * into;
      let v;
      if ((far < INNER || far > OUTER) && !chute) {
        const inside = far < INNER;
        const [ax, az] = [Math.abs(x), Math.abs(z)];
        const pitch = ax < LONG && az < SHORT;
        v = (inside ? 0.25 + (pitch ? (Math.floor((x + LONG) / 5) % 2 ? 0.034 : 0) + (Math.floor((z + 9) / 3.6) % 2 ? 0.012 : 0) : -0.02) : 0.2) + grain * 0.05 + (speck(c >> 2, r >> 1) - 0.5) * 0.035;
        const line = (d, w) => Math.abs(d) < w;
        const ring = Math.hypot(x, z);
        if (inside && pitch && (line(x, 0.05) || line(ring - 3.6, 0.07) || ring < 0.2 || (ax > LONG - 6 && line(Math.hypot(ax - LONG, z) - 5.6, 0.07)))) v = 0.6 - speck(c, r) * 0.14;
        else if (inside && ((line(ax - LONG, 0.05) && az < SHORT) || (line(az - SHORT, 0.07) && ax < LONG))) v = 0.62 - speck(c, r) * 0.14;
        const worn = Math.max(0, 1 - Math.hypot((ax - LONG + 1.6) / 2.4, z / 2.6)) + Math.max(0, 1 - Math.hypot((x - LINE) / 9, (z - INNER + 1.4) / 2.2)) * 0.8;
        if (worn > speck(c >> 1, r >> 1) * 0.9) v = v * 0.74 + 0.03;
        if (!inside && far > OUTER + 2) v -= 0.035;
        // Kerb: a low white board round the inside, which lane one is always knocking.
        if (inside && far > INNER - 0.16) v = 0.88 - (Math.floor(c / 22) % 6 === 0 ? 0.3 : 0);
      } else {
        const o = (chute ? z : far) - INNER;
        const m = o % LANE;
        const lane = Math.floor(o / LANE);
        const edge = Math.min(m, LANE - m);
        // Cinders. Lane one has had the most feet on it.
        v = 0.415 - (lane === 0 ? 0.035 : 0) - Math.max(0, 0.4 - Math.abs(m - LANE / 2)) * 0.06 + grain * 0.07 + (speck(c >> 1, r) > 0.93 ? 0.06 : 0) + (speck(c >> 3, r >> 1) - 0.5) * 0.02;
        if (edge < 0.075 && !(o < 0.1)) v = 0.86 - speck(c >> 1, r) * 0.16;
        if (wet) { v *= 0.8; if (speck(c >> 5, (r >> 2) + 40) > 0.86 && Math.abs(m - LANE / 2) < 0.45) v += 0.05 + speck(c >> 2, r) * 0.07; }
      }
      if (wet && far > OUTER) v *= 0.9;
      p.level[r * FULL + c] = v * light;
    }
  }
  if (wet) for (const l of LAMPS) for (let r = Math.round(row(-OUTER)); r < DEEP; r += 1) { const z = (r - MID) / T; const on = Math.abs(z) > INNER; for (let k = -34; k < 34; k += 1) p.level[r * FULL + l + k] += (on ? 0.24 : 0.07) * Math.exp(-((k / 15) ** 2)) * speck((l + k) >> 2, r) * (z > 0 ? 0.6 : 1); }
  const cross = (d, wide, tone, straight = false) => { const a = place(d, -LANE / 2, straight); const b = place(d, WIDE + LANE / 2, straight); limb(p, col(a.x), row(a.z), col(b.x), row(b.z), wide, tone); };
  for (const m of MARKS) { // the chalk where the baton changes hands, brighter the further along it is
    for (let k = 0; k <= 16; k += 1) for (let i = 0; i < 4; i += 1) { const q = place(m - ZONE + k, i * LANE); p.rect(col(q.x) - 2, row(q.z) - 1, 6, 3, 0.52 + k * 0.028); }
    cross(m - ZONE, 2, 0.95); cross(m + ZONE, 3, 1);
  }
  cross(0, 4, 1);
  for (let k = 0; k < 8; k += 1) for (let j = 0; j < 2; j += 1) if ((k + j) % 2) p.rect(col(LINE) + 4 + j * 5, row(INNER) + k * 9.75, 5, 9, 0.96);
  cross(-90, 3, 0.95, true);
  for (let i = 0; i < 4; i += 1) p.text(col(LINE - 90) - 16, Math.round(row(R + i * LANE)) - 5, String(i + 1), 0.86, 2);
  // Behind the far rail: the clubhouse, the boards, and the lamps.
  const wide = new Light(FULL, 118);
  wide.level.fill(-1);
  clubhouse(wide, HOUSE);
  for (let i = 0; i < wide.level.length; i += 1) if (wide.level[i] >= 0) p.level[i] = wide.level[i];
  p.rect(0, TOP - 17, FULL, 17, (c, r) => 0.4 - (r - TOP + 17) * 0.006 - (c % 60 === 0 ? 0.12 : 0)); p.rect(0, TOP - 17, FULL, 1, 0.7); p.rect(0, TOP - 1, FULL, 1, 0.16);
  const names = ["THE HARBOUR", "MARKET STREET", "NIGHT POST", "FARM LANE", "ALDER STREET", "TERN STREET", "WREN LANE"];
  for (let i = 0; i * 178 < FULL; i += 1) { const words = names[i % names.length]; const w = words.length * 8 + 14; const x = 88 + i * 178 - w / 2; p.rect(x, TOP - 15, w, 13, i % 2 ? 0.86 : 0.13); p.text(x + 8, TOP - 13, words, i % 2 ? 0.08 : 0.92, 2); }
  for (const x of LAMPS) { p.rect(x - 17, 4, 35, 13, 0.16); for (let i = 0; i < 4; i += 1) for (let j = 0; j < 2; j += 1) p.disc(x - 12 + i * 8, 7.5 + j * 6, 2.4, 1); }
  // On the grass in the middle.
  goal(p, -1); goal(p, 1);
  const [bx, by] = [col(LINE - 14), row(INNER - 1.1)];
  p.rect(bx, by - 11, 74, 4, 0.56); p.rect(bx, by - 8, 74, 1, 0.3); for (const k of [6, 64]) p.rect(bx + k, by - 7, 3, 8, 0.32);
  for (const [k, tone] of [[8, 0.2], [27, 0.75], [48, 0.12]]) { p.shape([[bx + k, by - 13], [bx + k + 14, by - 13], [bx + k + 16, by - 2], [bx + k - 2, by - 2]], (c) => tone * (c % 5 ? 1 : 0.7)); p.rect(bx + k - 1, by - 14, 16, 3, tone * 1.2); } // their coats
  for (let i = 0; i < 3; i += 1) board(p, col(-22) + i * 7, row(INNER - 1.4) - i, 0.8); // spare hurdles
  // Inside the bends: a sand pit nobody has raked, and Nell's chalk cart. Outside them, the trees.
  p.shape([[col(44), row(-3)], [col(50), row(-3)], [col(50), row(3)], [col(44), row(3)]], (c, r) => 0.52 + (speck(c, r) - 0.5) * 0.08 + Math.sin(c / 5 + Math.sin(r / 9) * 2) * 0.03);
  p.rect(col(44) - 2, row(-3), 3, 78, 0.8); p.rect(col(50) - 1, row(-3), 3, 79, 0.8); p.rect(col(44), row(-3) - 2, 132, 3, 0.7); p.rect(col(44), row(3) - 1, 132, 3, 0.9);
  for (const [k, j] of [[40, 30], [50, 34], [84, 44]]) p.rect(col(44) + k, row(-3) + j, 8, 4, 0.42);
  limb(p, col(42.9), row(3.2), col(41.4), row(0.2), 3, 0.6); limb(p, col(40.9), row(0.7), col(41.9), row(-0.2), 3, 0.72);
  const [kx, ky] = [col(-47), row(1.5)];
  p.shape([[kx, ky - 22], [kx + 46, ky - 22], [kx + 40, ky - 6], [kx + 6, ky - 6]], (c, r) => (r < ky - 19 ? 0.7 : 0.42)); p.disc(kx + 12, ky - 4, 6, 0.12); p.disc(kx + 12, ky - 4, 3, 0.5); limb(p, kx + 45, ky - 20, kx + 70, ky - 28, 3, 0.5); p.disc(kx + 16, ky - 25, 6, 0.96); p.disc(kx + 27, ky - 25, 5, 0.9); for (let i = 0; i < 40; i += 1) p.set(kx + 8 + speck(i, 3) * 44, ky + speck(i, 4) * 6, 0.8);
  for (const [x, z] of [[-56 + 9, -6.4], [47, -6.4], [-47, 7], [47, 7]]) { const [c, r] = [col(x), row(z)]; for (let j = -70; j < 70; j += 1) for (let i = -130; i < 130; i += 1) { const q = Math.hypot(i / 130, j / 70); if (q < 1) p.level[Math.round(r + j) * FULL + Math.round(c + i)] *= 1 + 0.75 * (1 - q) ** 1.5; } p.rect(c, r - 40, 2, 40, 0.5); p.rect(c, r - 40, 11, 2, 0.5); p.rect(c + 7, r - 37, 7, 10, 1); p.rect(c + 6, r - 39, 9, 2, 0.3); p.rect(c + 6, r - 27, 9, 2, 0.3); p.glow(c + 10, r - 32, 24, 0.4); }
  const trees = [];
  for (let i = 0; i < 130; i += 1) {
    const right = i % 3 === 0;
    const x = right ? 52 + speck(i, 201) * 14 : LEFT + speck(i, 201) * 27;
    const z = -15.5 + speck(i, 202) * 34;
    const dx = Math.abs(x) - HALF;
    if (Math.hypot(dx, z) < OUTER + 2.4 || (!right && z > INNER - 6.5)) continue;
    trees.push([z, x, i]);
  }
  trees.sort((a, b) => a[0] - b[0]).forEach(([z, x, i]) => { const y = row(z); const tall = 62 + speck(i, 203) * 44; if (y - tall > TOP + 2) pine(p, col(x), y, tall, 0.15 + speck(i, 204) * 0.07, i); });
  // This side's rail.
  const rail = DEEP - 38;
  for (let x = 14; x < FULL; x += 66) p.rect(x, rail, 3, 22, 0.44);
  p.rect(0, rail, FULL, 3, 0.7); p.rect(0, rail + 3, FULL, 1, 0.2); p.rect(0, rail + 12, FULL, 2, 0.4);
  return p;
}
function pine(p, x, y, h, tone, seed = 0) {
  p.rect(x - h * 0.03, y - h * 0.16, Math.max(1, h * 0.06), h * 0.16, tone * 0.5);
  const tiers = 6;
  for (let r = 0; r < h * 0.9; r += 1) {
    const t = r / (h * 0.9);
    const step = (t * tiers) % 1;
    const half = h * (0.03 + t * 0.2 * (0.62 + step * 0.42)) + (speck(r, seed) - 0.5) * 1.6;
    p.rect(x - half, y - h + r, half * 2 + 1, 1, (c) => Math.max(0.02, tone * (0.72 + (1 - step) * 0.34 + (c < x ? 0.22 : -0.12)) + (speck(c + seed, r) - 0.5) * 0.05));
  }
}
/** One hurdle, turned a little towards you so there's a board to see. */
function board(p, x, y, dim = 1, down) {
  const [far, near, lean] = [y - 8, y + 8, 9];
  if (down !== undefined) { const t = Math.min(1, down / 11); const up = 24 * Math.cos((t * Math.PI) / 2); const over = 24 * Math.sin((t * Math.PI) / 2); p.shape([[x + over - 4, near - up], [x + over + 4 + lean, far - up], [x + over + 9 + lean, far - up * 0.7 + 4], [x + over + 1, near - up * 0.7 + 4]], (c) => (Math.floor(c / 5) % 2 ? 0.25 : 0.96) * dim); limb(p, x, near, x + over, near - up, 2, 0.8 * dim); limb(p, x + lean, far, x + over + lean, far - up, 2, 0.5 * dim); return; }
  limb(p, x + lean - 11, far, x + lean, far, 2, 0.5 * dim); limb(p, x - 12, near, x, near, 2, 0.8 * dim);
  limb(p, x + lean, far, x + lean, far - 20, 2, 0.55 * dim); limb(p, x, near, x, near - 20, 2, 0.9 * dim);
  p.shape([[x - 1, near - 25], [x + lean + 1, far - 25], [x + lean + 1, far - 18], [x - 1, near - 18]], (c) => (Math.floor((c - x + 40) / 4) % 2 ? 0.2 : 1) * dim);
}
const built = new Map();
/** The valley from here, with the night desk on her own by the mast, and the lamp on. */
function sky(evening, late) {
  const p = valley(evening, late, SKYWIDE);
  p.rect(604, 45, 13, 7, 0.05); p.rect(607, 47, 4, 3, 1); p.glow(609, 48, 10, 0.4);
  return p;
}
export function createScene(evening = "clear") {
  if (!built.has(evening)) built.set(evening, { base: paint(evening), sky: [sky(evening, false), sky(evening, true)] });
  return { evening, ...built.get(evening), cheer: 0, cat: null };
}
const spot = (r, straight) => { const at = place(r.d, r.o, straight); return { ...at, c: col(at.x), y: row(at.z) }; };
const straightOf = (g) => g.race.id === "hurdles";
/** Where the picture's corner is: [x, y]. It looks a little ahead of you. */
export function look(g, width, was, { still = false } = {}) {
  const at = spot(g.me, straightOf(g));
  const lead = (g.state === "run" ? 1 : 0.6) * width * 0.16;
  const mate = g.race.id === "relay" ? g.next[0] : null;
  let [x, y] = [at.c + Math.cos(at.face) * lead, at.y - 28 + Math.sin(at.face) * 34];
  if (mate && Math.abs(mate.d - g.me.d) < 20) { const m = spot(mate, false); x = (at.c + m.c) / 2 + Math.cos(at.face) * lead * 0.4; }
  const to = [clamp(x - width / 2, 0, FULL - width), clamp(y - HIGH * 0.55, 0, DEEP - HIGH)];
  if (!was || Math.abs(was[0] - to[0]) > width * 1.3) return to;
  const k = still ? 0.2 : 0.085;
  return [clamp(was[0] + (to[0] - was[0]) * k + ((Math.cos(at.face) * g.me.v * S) / 60) * (1 - k) * (g.state === "run" ? 0.9 : 0), 0, FULL - width), was[1] + (to[1] - was[1]) * k];
}
/** How far the evening has got: 0 at the start, and 1 by the relay. */
const lateness = (g) => clamp((g.at + (g.state === "run" ? clamp((g.me.d - g.race.from) / (g.race.to - g.race.from), 0, 1) : g.state === "after" || g.state === "over" ? 1 : 0)) / 2.4, 0, 1);
function backdrop(p, scene, ox, oy, late, time) {
  const { base, sky } = scene;
  const w = p.width;
  const off = Math.round((ox / (FULL - w)) * (SKYWIDE - w));
  for (let y = 0; y < HIGH; y += 1) {
    const [a, c, r] = [(y + oy) * FULL + ox, y * w, y + oy];
    if (r >= TOP) p.level.set(base.level.subarray(a, a + w), c);
    else for (let x = 0; x < w; x += 1) { const v = base.level[a + x]; const b = r * SKYWIDE + off + x; p.level[c + x] = v >= 0 ? v : sky[0].level[b] + (sky[1].level[b] - sky[0].level[b]) * late; }
  }
  if (oy > 100) return;
  const open = (x, y) => x >= 0 && x < w && y >= 0 && y + oy < 100 && base.level[(y + oy) * FULL + ox + x] < 0;
  // The lighthouse, coming round, the mast's lamp, and the kettle.
  const turn = Math.cos(time / 105);
  const [bx, by] = [BEACON - off, 41 - oy];
  const long = Math.abs(turn) * 420;
  for (let k = 4; k < long; k += 1) { const x = Math.round(bx + (Math.sign(turn) || 1) * k); const half = 1 + k * 0.045; const tone = 0.2 * (1 - k / long) * Math.abs(turn); if (x >= 0 && x < w) for (let y = Math.round(by - half); y < by + Math.min(37, half); y += 1) if (open(x, y)) p.level[y * w + x] += tone; }
  if (bx > -30 && bx < w + 30) p.glow(bx, by, 12 + 10 * (1 - Math.abs(turn)), 0.35 + 0.4 * (1 - Math.abs(turn)), 78 - oy);
  if (Math.floor(time / 60) % 3) { p.set(MAST - off, 11 - oy, 1); p.glow(MAST - off, 11 - oy, 9, 0.5); }
  for (let i = 0; i < 5; i += 1) { const t = (time / 200 + i / 5) % 1; p.glow(HOUSE + 146 - ox + Math.sin(t * 5 + i) * 5 * t + t * 8, 15 - t * 24 - oy, 3 + t * 6, 0.16 * (1 - t)); }
  // The clubhouse clock. It's getting on.
  const [cx, cy] = [HOUSE + 88 - ox, 27 - oy];
  const hour = (0.55 + late * 0.16) * Math.PI * 2;
  p.line(cx, cy, cx + Math.sin(late * 12) * 6, cy - Math.cos(late * 12) * 6, 0.05); p.line(cx, cy, cx + Math.sin(hour) * 4, cy - Math.cos(hour) * 4, 0.05);
}
/** Everybody who came, along the far rail. They watch whoever's in front. */
function crowd(p, scene, ox, oy, watch, time) {
  if (oy > 110) return;
  const floor = TOP - 17 - oy;
  for (const back of [2, 1, 0]) for (let i = Math.floor(ox / 11) - 1; i < (ox + p.width) / 11 + 1; i += 1) {
    const seed = i * 3 + back;
    const near = i * 11 > HOUSE - 260 && i * 11 < HOUSE + 460; // most of them stay near the kettle
    if (speck(seed, 61) > [0.8, 0.62, 0.4][back] * (near ? 1 : 0.62) || i * 11 < 4) continue;
    if (back && i * 11 > HOUSE + 66 && i * 11 < HOUSE + 104) continue;
    const x = i * 11 + speck(seed, 64) * 6 + back * 4 - ox;
    const close = clamp(1 - Math.abs(x - watch) / 190, 0, 1) * scene.cheer; // the cheer goes round with the runners
    const jump = Math.max(0, Math.sin(time / (5 + speck(seed, 62) * 3) + seed)) * close * (speck(seed, 63) > 0.25 ? 6 : 1);
    const y = 90 - back * 7 + speck(seed, 65) * 4 - jump - oy;
    const [coat, skin, hat] = [0.06 + speck(seed, 66) * 0.34, 0.32 + speck(seed, 67) * 0.42, speck(seed, 68)];
    const shade = 1 - back * 0.16;
    p.rect(x - 4, y + 4, 9, 20, coat * shade, floor); p.rect(x - 3, y + 3, 7, 2, (speck(seed, 69) > 0.55 ? (speck(seed, 70) > 0.5 ? 0.85 : 0.12) : coat * 1.2) * shade, floor);
    if (y > floor) continue;
    p.disc(x, y, 2.7, skin * shade);
    p.rect(x + clamp((watch - x) / 40, -1.6, 1.6), y, 1, 1, 0.05);
    if (scene.evening === "rain" && speck(seed, 73) > 0.72) { p.shape([[x - 9, y - 5], [x, y - 12], [x + 9, y - 5]], 0.1 + speck(seed, 74) * 0.5); p.rect(x, y - 5, 1, 9, 0.3); } else if (hat > 0.72) { p.rect(x - 4, y - 2, 8, 1, 0.08); p.rect(x - 2, y - 5, 5, 3, 0.08); } else if (hat > 0.45) { p.rect(x - 3, y - 3, 6, 3, 0.5 * shade); p.set(x, y - 4, 0.8); } else p.rect(x - 2, y - 3, 5, 2, hat * 0.5 * shade);
    if (close > 0.45 && speck(seed, 71) > 0.35) { limb(p, x - 4, y + 5, x - 6, y - 4, 2, coat * 1.2); limb(p, x + 4, y + 5, x + 6, y - 4, 2, coat * 1.2); if (speck(seed, 72) > 0.7) p.rect(x - 7, y - 7, 14, 3, 0.88); }
  }
  for (let y = Math.max(0, floor); y < TOP - oy; y += 1) p.level.set(scene.base.level.subarray((y + oy) * FULL + ox, (y + oy) * FULL + ox + p.width), y * p.width);
  for (const l of LAMPS) {
    const x = l - ox;
    if (x < -90 || x > p.width + 90) continue;
    p.rect(x - 1.5, 14 - oy, 3, TOP - 31, 0.22, floor); p.rect(x - 1, 14 - oy, 1, TOP - 31, 0.36, floor);
    p.glow(x, 10 - oy, 80, scene.evening === "clear" ? 0.34 : 0.5, TOP - 18 - oy);
    if (scene.evening !== "rain" && time) for (let i = 0; i < 6; i += 1) { const t = time / (22 + i * 5) + i * 2.1 + l; const [mx, my] = [x + Math.cos(t) * (12 + i * 4) + Math.sin(t * 2.7) * 5, 14 - oy + Math.sin(t * 1.6) * (8 + i * 2)]; p.set(mx, my, 1); if (Math.floor(time / 3 + i) % 2) p.set(mx + 1, my - 1, 0.8); }
  }
}
/** The grey cat. The station had a notice out about it. It isn't lost. */
export function cat(p, x, y, u, { side = 1, turn = 0, walk = null, blink = false, time = 0 } = {}) {
  const px = (v) => Math.max(1, Math.round(v * u));
  const tone = 0.5;
  if (walk !== null) {
    for (let i = 0; i < 4; i += 1) { const s = Math.sin(walk + i * 1.6) * 1.3; limb(p, x + (i < 2 ? -3 : 3) * u + (i % 2) * u, y - 3.4 * u, x + (i < 2 ? -3 : 3) * u + s * u, y, px(1), tone * (i % 2 ? 1 : 0.7)); }
    p.rect(x - 4.4 * u, y - 6 * u, px(9), px(3), tone); p.rect(x - 4.4 * u, y - 6 * u, px(9), px(0.8), tone * 1.35);
    limb(p, x - side * 4.4 * u, y - 5.4 * u, x - side * 7 * u, y - 10 * u + Math.sin(walk / 3) * u, px(1), tone * 0.9);
  } else {
    p.shape([[x - 3.4 * u, y], [x - 2 * u, y - 6.4 * u], [x + 2 * u, y - 6.4 * u], [x + 2.8 * u, y]], (c, r) => tone * (r < y - 5 * u ? 1.2 : 1) * (Math.floor((r - y) / u) % 3 === 0 ? 0.8 : 1));
    p.rect(x - 1.2 * u, y - 4 * u, px(2.2), px(3), 0.85);
    limb(p, x - 3 * u, y - 0.6 * u, x - 6 * u, y - 0.8 * u - Math.max(0, Math.sin(time / 40)) * 2 * u, px(1.2), tone * 0.85);
  }
  const [hx, hy] = walk === null ? [x + turn * 0.7 * u, y - 8 * u] : [x + side * 5.4 * u, y - 7.2 * u];
  for (const e of [-1, 1]) p.shape([[hx + e * 2.5 * u, hy - 1 * u], [hx + e * 2 * u, hy - 4.2 * u], [hx + e * 0.4 * u, hy - 2 * u]], tone * 1.1);
  p.disc(hx, hy, 2.5 * u, tone * 1.15);
  const look = walk === null ? turn : side;
  for (const e of [-1, 1]) p.rect(hx + (e * 1.1 + look * 0.7) * u - u * 0.3, hy - 0.4 * u, px(0.7), blink ? 1 : px(0.9), 0.03);
  p.rect(hx + look * 0.8 * u - u * 0.2, hy + 0.8 * u, px(0.5), px(0.5), 0.9);
}
function mover(scene, g, time) { // the cat has somewhere better to be for each race
  const [x, z] = [[LINE - 9, INNER - 1.7], [LINE + 5, INNER - 2.2], [LINE - 3, INNER - 2.6]][g.at] ?? [LINE, INNER - 2];
  const c = (scene.cat ??= { x, z, at: time });
  const far = Math.hypot(x - c.x, z - c.z);
  const past = Math.max(0, Math.min(4, time - c.at));
  c.at = time;
  c.walking = far > 0.1 && time > 0;
  if (c.walking) { const k = Math.min(1, (0.02 * past) / far); c.side = Math.sign(x - c.x) || 1; c.x += (x - c.x) * k; c.z += (z - c.z) * k; }
  return c;
}
/** What each of them does while they wait. */
const HABITS = { Ines: { arms: "down" }, Eli: { arms: "point" }, Joan: { arms: "hips" }, Finlay: { arms: "down", hop: 1 }, Clement: { arms: "cross" }, Maud: { arms: "brow" }, Ivo: { arms: "hold", watch: true }, Dot: { arms: "down", beat: 1 } };
function weather(p, { evening }, time, ox, oy) {
  const w = p.width;
  if (evening === "rain") {
    for (let i = 0; i < 190; i += 1) { const speed = 5 + speck(i, 91) * 3; const y = ((((speck(i, 92) * 460 + time * speed - oy) % 460) + 460) % 460) - 30; const x = ((((speck(i, 93) * w * 1.3 - time * 1.1 - ox) % (w * 1.1)) + w * 1.1) % (w * 1.1)); for (let k = 0; k < 9; k += 1) p.add(x - k * 0.22, y + k, 0.13); }
    for (let i = 0; i < 60; i += 1) { const t = (time / 16 + speck(i, 94)) % 1; const at = Math.floor(time / 16 + speck(i, 94)); const [x, y] = [speck(i, at + 95) * w, Math.max(0, TOP + 6 - oy) + speck(i, at + 96) * 300]; p.add(x - 1 - t * 4, y, 0.24 * (1 - t)); p.add(x + 1 + t * 4, y, 0.24 * (1 - t)); }
  }
  if (evening === "mist") {
    const [a, b] = [new Float32Array(w), new Float32Array(w)];
    for (let x = 0; x < w; x += 1) { a[x] = (x + ox) / 74 + time / 170; b[x] = (x + ox) / 41 - time / 230; }
    for (let y = 0; y < HIGH; y += 1) {
      const r = y + oy;
      const depth = r < 40 ? 0 : r < TOP ? 0.5 * Math.min(1, (r - 40) / 40) : 0.5 * Math.max(0.24, 1 - (r - TOP) / 420);
      if (depth) for (let x = 0; x < w; x += 1) { const m = depth * (0.62 + 0.38 * Math.sin(a[x] + r / 21) * Math.sin(b[x] + r / 47)); const i = y * w + x; p.level[i] += (0.4 - p.level[i]) * m; }
    }
  }
}
export function drawTrack(p, g, at, scene, { still = false, plain = false } = {}) {
  const [ox, oy] = [Math.round(clamp(at[0], 0, FULL - p.width)), Math.round(clamp(at[1], 0, DEEP - HIGH))];
  const time = still ? 0 : g.tick;
  const straight = straightOf(g);
  const lead = plain ? null : order(g)[0];
  const front = lead ? spot(lead, straight) : { c: ox + p.width / 2, y: 0 };
  const loud = g.state === "after" ? (g.since < 3 ? 1 : 0.3) : g.state === "run" ? (g.race.to - lead.d < 45 || g.bell ? 0.9 : 0.5) : 0;
  scene.cheer += (loud - scene.cheer) * 0.06;
  backdrop(p, scene, ox, oy, lateness(g), time);
  crowd(p, scene, ox, oy, front.c - ox, time);
  if (plain) return;
  const things = [];
  const put = (x, z, draw) => { const [c, y] = [col(x) - ox, row(z) - oy]; if (c > -70 && c < p.width + 70) things.push([y, () => draw(c, y)]); };
  const hurdles = g.hurdles ?? (straight ? HURDLES : []);
  const lanes = g.drill ? [LANE] : [0, 1, 2, 3].map((n) => n * LANE);
  for (const h of hurdles) for (const o of lanes) {
    const q = place(h, o, true);
    const fell = (g.down ?? []).find((f) => f.h === h && Math.abs(f.o - o) < 0.5);
    if (Math.abs(g.me.o - o) < 0.5) p.rect(col(q.x) - ox - Math.max(5.6, g.me.v) * HOP * 0.5 * S - 3, row(q.z) - oy - 6, 6, 12, 0.98); // where to take off from
    put(q.x, q.z - 0.1, (x, y) => { shade(p, x, y, 14, 0.25); board(p, x, y, 1, fell ? g.tick - fell.t : undefined); });
  }
  // Peg with the lantern, Hal with the bell, and the cat.
  if (!g.drill) {
    const start = place(straight ? -90 : 0, -LANE * 1.6, straight);
    put(start.x + 1, start.z, (x, y) => {
      const up = g.state === "set";
      shade(p, x, y, TALL * 0.8, 0.4);
      athlete(p, x, y, TALL, COATS.Peg, LOOKS.Peg, { view: "front", arms: up ? "up" : "down" });
      const ly = up ? y - 62 : y - 14;
      p.rect(x + 9, ly, 6, 8, g.state === "ready" ? 0.6 : 1); p.rect(x + 8, ly - 2, 8, 2, 0.25); p.rect(x + 8, ly + 8, 8, 1, 0.25); if (g.state !== "ready") p.glow(x + 12, ly + 4, up ? 46 : 26, up ? 0.7 : 0.35);
    });
    if (g.race.id !== "hurdles") put(LINE + 3.4, INNER - 1.2, (x, y) => {
      const rung = g.bell && g.state === "run" && g.bellAt + RUNG > g.tick;
      shade(p, x, y, TALL * 0.8, 0.4);
      athlete(p, x, y, TALL, COATS.Hal, LOOKS.Hal, { view: "front", arms: rung ? "up" : "down" });
      const swing = rung && !still ? Math.sin(((g.tick - g.bellAt) / SWING) * Math.PI * 2) * 6 : 0;
      const by = rung ? y - 66 : y - 17;
      const bx = x + (rung ? 7 : 11) + swing;
      p.shape([[bx - 2, by], [bx + 3, by], [bx + 6, by + 10], [bx - 5, by + 10]], (c) => (c < bx ? 0.98 : 0.7)); p.disc(bx + 0.5 - swing * 0.3, by + 11, 1.6, 0.2);
      if (rung) for (let k = 1; k < 3; k += 1) for (let a = -0.7; a < 0.7; a += 0.12) for (const s of [-1, 1]) p.set(bx + s * Math.cos(a) * (10 + k * 5 + ((g.tick / 3) % 5)), by + 5 + Math.sin(a) * (10 + k * 5), 0.8);
    });
    const c = mover(scene, g, time);
    put(c.x, c.z, (x, y) => { shade(p, x, y, 9, 0.35, 1.6); cat(p, x, y, 1.45, { side: c.side, turn: clamp((front.c - ox - x) / 60, -1, 1), walk: c.walking ? time / 5 : null, blink: time % 230 > 222, time }); });
    // The tape, until somebody has it on their chest.
    const winner = g.home[0];
    const wait = straight || g.race.to - lead.d < 60;
    const since = winner ? (g.time - winner.done) * 60 + (g.state === "after" ? g.since * 60 : 0) : 0;
    const [x, a, b] = [col(LINE) - ox, row(INNER - 0.6) - oy, row(OUTER + 0.5) - oy];
    if (g.state !== "ready" && wait && x > -80 && x < p.width + 80 && since < 120) {
      p.rect(x - 1, a - 28, 3, 28, 0.6);
      things.push([b, () => p.rect(x - 1, b - 28, 3, 28, 0.95)]);
      if (!winner) things.push([a + 1, () => limb(p, x, a - 27, x, b - 27, 2, 0.97)]);
      else { const drop = Math.min(26, since * 0.8); const w = spot(winner, straight); const wy = w.y - oy - 27; const t = still ? 0 : Math.sin(g.tick / 5) * 3; things.push([w.y - oy + 1, () => { limb(p, x, a - 27, x + 10 + t, a - 27 + drop, 2, 0.8); limb(p, x, b - 27, x + 13 - t, b - 27 + drop, 2, 0.9); if (since < 80) { const wx = w.c - ox; limb(p, wx + 4, wy, wx - 14, wy + 2 + t, 2, 1); limb(p, wx - 14, wy + 2 + t, wx - 26, wy - t, 2, 0.9); } }]); }
    }
  }
  for (const r of g.runners) {
    if (r.out > 2.4) continue;
    const q = spot(r, straight);
    const [x, y] = [q.c - ox, q.y - oy];
    if (x < -60 || x > p.width + 60) continue;
    const hop = r.hop === null ? 0 : Math.sin((r.hop / HOP) * Math.PI);
    shade(p, x, y, TALL * (0.85 - hop * 0.25), 0.44, LOOKS[r.who.name].wide);
    if (r === g.me && g.state !== "over") for (let a = 0; a < 6.28; a += 0.05) p.rect(Math.round(x + Math.cos(a) * 17), Math.round(y + Math.sin(a) * 7.6), 2, 2, 1); // you
    things.push([q.y - oy, () => {
      const { name } = r.who;
      const look = LOOKS[name];
      const side = Math.cos(q.face) >= 0 ? 1 : -1;
      const standing = r.v < 0.5;
      const habit = HABITS[name];
      const idle = standing && g.state === "ready";
      const reaching = r.wait && (r.started || r.d - (g.runners.find((o) => o.team === r.team && o.on && !o.wait)?.d ?? 0) < 14);
      const won = r === g.home[0] && r.done !== null;
      const blown = r.done !== null && !won && r.v < 2;
      const lean = r.lean !== null && r.lean < 0.5 ? 2.2 : r.spent ? 1.25 : g.state === "set" && !r.wait ? 1.3 : r.hard ? 0.55 : 0.1;
      const view = blown ? "side" : (standing && !reaching && g.state !== "set") || (won && r.v < 2) ? "front" : viewOf(q.face);
      const lift = hop * 17 + (idle && habit.hop && !still ? Math.abs(Math.sin(g.tick / 9)) * 5 : 0) + (won && r.v < 2 && !still ? Math.max(0, Math.sin(g.tick / 7)) * 6 : 0);
      const hand = athlete(p, x, y, TALL, kitOf(r.team), look, {
        view, side, run: r.stride, speed: standing ? 0 : clamp(r.v / 8.4, 0.3, 1) * (r.trip > 0 ? 0.6 : 1), lean: blown ? 1.6 : lean, sway: idle && habit.beat && !still ? Math.sin(g.tick / 11) * 0.7 : 0,
        low: g.state === "set" && !r.wait ? 0.35 : r.trip > 0 ? 0.5 : blown ? 0.55 : r.spent ? 0.18 : 0, up: lift, tuck: r.hop === null ? 0 : 0.9 * hop,
        arms: won ? "up" : blown ? "place" : r.lean !== null && r.lean < 0.5 ? "wide" : idle || (r.wait && !reaching) ? habit.arms : "down",
      });
      if (idle && habit.watch && view === "front") p.rect(x - 2, y - TALL * 0.5, 4, 4, 1);
      if (g.race.id === "relay" && r.on && !r.wait && hand) { limb(p, hand[0] - side * 3, hand[1] + 1, hand[0] + side * 8, hand[1] - 3, 4, 0.1); limb(p, hand[0] - side * 3, hand[1] + 1, hand[0] + side * 8, hand[1] - 3, 2, 1); }
      if (reaching) { limb(p, x - side * 4, y - TALL * 0.63, x - side * 10, y - TALL * 0.6, 4, look.skin * 0.9); limb(p, x - side * 10, y - TALL * 0.6, x - side * 17, y - TALL * 0.56, 3, look.skin); }
      // Cinders, or water, off their heels.
      if (!still && r.v > 5 && r.hop === null) for (let i = 0; i < (r.hard ? 5 : 2); i += 1) { const t = (r.stride * 0.35 + speck(i, r.who.name.length) * 1) % 1; p.set(x - Math.cos(q.face) * (6 + t * 16) + (speck(i, 5) - 0.5) * 6, y - Math.sin(t * Math.PI) * (3 + speck(i, 6) * 7) - Math.sin(q.face) * 4, scene.evening === "rain" ? 0.9 : 0.62); }
    }]);
  }
  things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  weather(p, scene, time, ox, oy);
  // Everybody's breath, over the weather, because it's what you're watching.
  for (const r of g.runners) for (const f of r.puffs) {
    const age = (g.tick - f.t) / 66;
    if (age > 1 || r.out > 0.5) continue;
    const q = spot(f, straight);
    const [x, y] = [q.c - ox + Math.cos(q.face) * (9 + age * 5), q.y - oy - TALL * 0.83 - age * 9];
    const big = (3 + age * 6.5) * f.big;
    const glow = (1 - age) * (r === g.me ? 0.85 : 0.5);
    for (let j = -big; j <= big; j += 1) for (let i = -big; i <= big; i += 1) { const e = (i * i + j * j) / (big * big); if (e < 1 && speck(Math.round(i + 40), Math.round(j + 40 + f.t)) > 0.1 + age * 0.4 + e * 0.35) p.add(x + i * 1.3, y + j * 0.8, glow * (1 - e * 0.45)); }
  }
  // The nearest heads, along the rail on this side.
  const down = DEEP - HIGH - oy;
  if (down < 44) for (let i = Math.floor((ox * 1.15) / 58) - 1; i < (ox * 1.15 + p.width) / 58 + 1; i += 1) if (speck(i, 81) > 0.45) { const x = i * 58 + speck(i, 82) * 26 - ox * 1.15; const y = HIGH - 3 + down + speck(i, 83) * 4 - scene.cheer * Math.max(0, Math.sin(time / 6 + i)) * 7; p.disc(x, y, 8, 0.035); p.rect(x - 12, y + 6, 25, 10, 0.035); }
  tags(p, g, ox, oy, straight);
}
function tags(p, g, ox, oy, straight) {
  const size = p.width < 600 ? 3 : 2;
  const fresh = g.state === "ready" || g.state === "set" || (g.state === "run" && (g.me.took !== undefined ? g.time - g.me.took : g.time) < 2.2);
  if (fresh && !g.drill) { const q = spot(g.me, straight); const text = g.me.who.name.toUpperCase(); const long = (text.length * 4 - 1) * size; const [x, y] = [clamp(Math.round(q.c - ox - long / 2), 5, p.width - long - 5), Math.round(q.y - oy + 13)]; p.rect(x - 4, y - 3, long + 8, size * 5 + 6, 0.04); p.text(x, y, text, 1, size); }
  // Over the head of whoever's waiting: grey as you come, and white when you can reach them.
  const to = g.next[0];
  if (g.state === "ready" || !to || to.d - g.me.d > 14 || !(g.lesson === 3 || !g.drill)) return;
  const q = spot(to, false);
  const [x, y] = [Math.round(q.c - ox), Math.round(q.y - oy - TALL - 20)];
  const near = Math.abs(to.d - g.me.d) <= 2.5 && to.v > 0.5;
  for (let r = 0; r < 10; r += 1) { p.rect(x - 10 + r, y - 1 + r, 21 - r * 2, 2, 0.03); }
  for (let r = 0; r < 8; r += 1) p.rect(x - 8 + r, y + r, 17 - r * 2, 1, near ? 1 : 0.45);
}
/** Where they stand in a picture: to the left on a wide one, so there's room beside them. */
const photoMiddle = (w) => (w < 600 ? w / 2 : 224);
/** All eight in front of the clubhouse, before and after. */
export function drawPhoto(p, scene, kind, won, time = 0) {
  const w = p.width;
  const narrow = w < 600;
  const h = narrow ? 104 : 124;
  const middle = photoMiddle(w);
  const g = { at: kind === "before" ? 0 : 2, state: kind === "before" ? "ready" : "over", since: 9, tick: time, race: { id: "", from: 0, to: 1 }, me: { d: 0 }, bell: false };
  drawTrack(p, g, [HOUSE + 88 - middle, 0], scene, { plain: true, still: !time });
  const rows = [["Joan", "Eli", "Ines", "Finlay"], ["Dot", "Clement", "Ivo", "Maud"]];
  const squad = (team, y, gap, tall, back) => rows[team].forEach((name, n) => {
    const x = middle + (n - 1.5) * gap + (back ? gap * 0.32 : -gap * 0.12);
    const glad = kind === "after" && won === team;
    const beat = time ? Math.sin(time / 50 + n * 1.7 + team) * 0.25 : 0;
    shade(p, x, y, tall * 0.5, 0.4, 1.2);
    const arms = kind === "before" ? { Joan: "hold", Eli: "cross", Ines: "down", Finlay: "hips", Dot: "down", Clement: "cross", Ivo: "hold", Maud: "brow" }[name] : glad ? (n % 2 ? "up" : "hips") : "cup";
    const hand = athlete(p, x, y, tall, kitOf(team), LOOKS[name], { view: "front", arms, number: team ? 0 : n + 1, sway: name === "Dot" && time ? Math.sin(time / 13) * 0.6 : beat, up: glad && time ? Math.max(0, Math.sin(time / 9 + n)) * 7 : name === "Finlay" && kind === "before" && time ? Math.abs(Math.sin(time / 12)) * 4 : 0 });
    const u = tall / 26;
    if (name === "Joan" && arms === "hold") { limb(p, x - 4.6 * u, y - 12.8 * u, x + 4.6 * u, y - 14.2 * u, 1.9 * u, 0.06); limb(p, x - 4.6 * u, y - 12.8 * u, x + 4.6 * u, y - 14.2 * u, 1.1 * u, 1); }
    if (name === "Ivo" && arms === "hold") { p.disc(x, y - 13.4 * u, 2 * u, 0.06); p.disc(x, y - 13.4 * u, 1.5 * u, 1); p.line(x, y - 13.4 * u, x + Math.sin(time / 60) * 1.1 * u, y - 13.4 * u - Math.cos(time / 60) * 1.1 * u, 0.05); }
    if (glad && n === 3 && hand) { limb(p, hand[0] - 5 * u, hand[1] - 1 * u, hand[0] + 5 * u, hand[1] - 2.4 * u, 2.2 * u, 0.06); limb(p, hand[0] - 5 * u, hand[1] - 1 * u, hand[0] + 5 * u, hand[1] - 2.4 * u, 1.4 * u, 1); }
    if (arms === "cup" && time) { const t = (time / 90 + n * 0.23) % 1; p.glow(x - tall * 0.09, y - tall * 0.62 - t * 16, 4 + t * 5, 0.26 * (1 - t)); }
  });
  const front = won === 1 ? 1 : 0;
  const gap = narrow ? 88 : 96;
  squad(1 - front, 262, gap, h * 0.9, true);
  squad(front, 376, gap, h, false);
  const [cx, cy] = [middle - gap * 0.12, 396];
  shade(p, cx, cy, 20, 0.4, 1.6);
  cat(p, cx, cy, narrow ? 2.4 : 2.8, { turn: time ? Math.sin(time / 90) : 0, blink: time % 210 > 202, time });
  weather(p, scene, time, HOUSE, 0);
}
export function drawBoard(p, g) {
  const narrow = p.width < 600;
  const w = narrow ? 400 : 470;
  const x = Math.round((p.width - w) / 2);
  p.rect(x, 4, w, 52, 0.05); p.rect(x, 4, w, 1, 0.4); p.rect(x, 55, w, 1, 0.4);
  const half = narrow ? 134 : 152;
  for (const [name, i] of [["HARBOUR", 0], ["THE MAST", 1]]) {
    const at = i ? x + w - half : x;
    const fresh = g.state === "after" && g.card.at(-1)?.got[i] > 0;
    p.rect(at + 2, 7, half - 4, 26, i ? 0.13 : 0.93);
    if (i) p.rect(at + 2, 30, half - 4, 2, 0.6); else for (let k = 0; k * 12 < half - 4; k += 1) p.rect(at + 2 + k * 12, 30, Math.min(6, half - 4 - k * 12), 3, 0.5);
    p.text(at + (narrow ? 5 : 8), narrow ? 14 : 10, name, i ? 0.93 : 0.06, narrow ? 2 : 3);
    const n = String(g.score[i]);
    if (fresh) p.rect(at + half - 10 - n.length * 16, 7, n.length * 16 + 8, 26, i ? 1 : 0.03);
    p.text(at + half - 5 - n.length * 16, 9, n, fresh ? i ? 0.03 : 1 : i ? 0.97 : 0.03, 4);
    if (g.state === "after") { const got = `${g.card.at(-1).got[i]} MORE`; p.text(Math.round(at + half / 2 - (got.length * 4 - 1)), 40, got, 0.9, 2); }
  }
  const mid = p.width / 2;
  const write = (cx, y, words, tone, size) => p.text(Math.round(cx - ((words.length * 4 - 1) * size) / 2), y, words, tone, size);
  const left = Math.max(0, Math.ceil(g.race.to - g.me.d));
  write(mid, 11, g.race.id === "long" ? "TWO LAPS" : g.race.name.replace("The ", "").toUpperCase(), 0.97, narrow ? 2 : 3);
  if (g.state === "run") {
    const list = order(g);
    write(mid, 32, `${left} TO GO`, 0.9, 2);
    if (g.race.id === "relay") { const [a, b] = [0, 1].map((t) => list.find((r) => r.team === t)); const gap = Math.round(Math.abs(a.d - b.d)); write(x + half / 2, 40, gap ? `${gap} ${a.d > b.d ? "AHEAD" : "BEHIND"}` : "LEVEL", 0.9, 2); }
    else write(x + half / 2, 40, ["1ST", "2ND", "3RD", "4TH"][list.indexOf(g.me)] ?? "", 0.9, 2);
    if (g.bell) write(x + w - half / 2, 40, "LAST LAP", 0.9, 2);
  } else write(mid, 32, g.state === "after" || g.state === "over" ? "FINISHED" : `RACE ${g.at + 1} OF 3`, 0.8, 2);
}
