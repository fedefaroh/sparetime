// Blackout: moving, shooting, light, and what the crew do about you. No drawing in here.
import { AIRFIELD } from "./blackout-airfield.js";
import { FOREST } from "./blackout-forest.js";
import { through } from "./blackout-autos.js";
import { landed } from "./blackout-hits.js";
import { HOTEL } from "./blackout-hotel.js";
import { HILL } from "./blackout-mast.js";
import { ORCHARD } from "./blackout-orchard.js";
import { atWindow, going, lookOn, running, squad } from "./blackout-squad.js";
import { STREET } from "./blackout-street.js";
const { abs, atan2, cos, exp, hypot, max, min, PI, sin } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const turn = (a) => atan2(sin(a), cos(a));
/** The guns. `hip` and `aimed` are how wide a shot goes, `up` is the kick, `slow` is how it goes when you hold the button on one that wants a press each time. */
export const GUNS = {
  rifle: { name: "Rifle", mag: 20, gap: 0.15, damage: 36, head: 3, reload: 1.9, empty: 2.3, hip: 0.022, aimed: 0.0012, up: 0.0135, grow: 0.2, loud: 36, far: 200 },
  pistol: { name: "Pistol", mag: 12, gap: 0.12, slow: 0.27, damage: 34, head: 3, reload: 1.25, empty: 1.5, hip: 0.015, aimed: 0.0016, up: 0.0125, grow: 0.22, loud: 26, far: 26 },
  shotgun: { name: "Shotgun", mag: 6, gap: 0.78, shots: 9, damage: 17, head: 1.5, shell: 0.44, hip: 0.052, aimed: 0.036, up: 0.05, grow: 0.3, loud: 42, far: 11 },
  smg: { name: "Submachine gun", mag: 30, gap: 0.075, damage: 21, head: 2.5, reload: 1.7, empty: 2.1, hip: 0.026, aimed: 0.004, up: 0.0075, grow: 0.11, loud: 32, far: 18 },
  long: { name: "Long rifle", mag: 5, gap: 0.95, damage: 105, head: 2, reload: 2.5, empty: 3, hip: 0.05, aimed: 0.0004, up: 0.034, grow: 0.3, loud: 48, far: 320, zoom: 44 },
  revolver: { name: "Revolver", mag: 6, gap: 0.34, slow: 0.5, damage: 62, head: 2.2, reload: 2.1, empty: 2.4, hip: 0.02, aimed: 0.0014, up: 0.03, grow: 0.34, loud: 34, far: 40 },
  stub: { name: "Short shotgun", mag: 2, gap: 0.3, slow: 0.5, shots: 9, damage: 17, head: 1.5, shell: 0.5, hip: 0.08, aimed: 0.055, up: 0.07, grow: 0.4, loud: 42, far: 7 },
};
/** What one thing fitted to a gun changes. Each gives something and costs something. */
const FITTED = {
  quiet: (g) => ({ loud: g.loud * 0.35, damage: g.damage * 0.88 }),
  more: (g) => ({ mag: Math.round(g.mag * 1.5), ...(g.shell ? { shell: g.shell * 1.15 } : { reload: g.reload * 1.2, empty: g.empty * 1.2 }) }),
  steady: (g) => ({ up: g.up * 0.7, hip: g.hip * 0.85, raise: 0.21 }),
};
const made = new Map();
/** A gun with what's fitted to it: one thing, or several with a + between them, which only Dead Hours has. */
export function fitted(kind, fit = "plain") {
  const key = `${kind} ${fit}`;
  if (!made.has(key)) made.set(key, fit.split("+").reduce((g, one) => ({ ...g, ...FITTED[one]?.(g) }), GUNS[kind]));
  return made.get(key);
}
const loaded = ({ kind, fit = "plain" }) => ({ kind, fit, ammo: fitted(kind, fit).mag });
/** The gun in your hands, and what it's like. */
export const held = (w) => w.guns[w.slot];
/** Puts these two guns in your hands, full. */
export const arm = (w, kit) => { Object.assign(w, { guns: kit.map(loaded), slot: 0, to: 0, swap: 0, reload: 0 }); w.game?.carry?.(w); return w; };
export const gunOf = (w) => fitted(held(w).kind, held(w).fit);
/** How much of the night you can see, in degrees up and down. Aiming brings it closer. */
export const fovOf = (w) => 74 - (gunOf(w).zoom ?? 24) * w.aim * w.aim * (3 - 2 * w.aim);
const EYE = { stand: 1.62, crouch: 0.98 }, R = 0.3, STEP = 0.3, FALL = 17, SPRING = 6.1; // a jump clears a metre and gets you onto a crate
const PACE = { walk: 4.1, run: 6.6, crouch: 2.1, aim: 2.3 };
export const KINDS = {
  steady: { pace: 3.4, aim: 0.5, burst: 4, gap: 0.16, hit: 0.62, rest: [0.9, 1.8], near: 9, far: 24 },
  rush: { pace: 5.2, aim: 0.36, burst: 5, gap: 0.13, hit: 0.5, rest: [0.7, 1.3], near: 3.5, far: 8 },
  lamp: { pace: 2.7, aim: 0.7, burst: 3, gap: 0.2, hit: 0.5, rest: [1.4, 2.4], near: 8, far: 17 },
  round: { pace: 4.3, aim: 0.45, burst: 4, gap: 0.15, hit: 0.56, rest: [0.9, 1.7], near: 5, far: 14 },
};
/** The last one, with nobody to go to. */
const SHAKEN = { ...KINDS.steady, aim: 0.75, burst: 6, hit: 0.34, near: 14, far: 30 };
const SAYS = {
  see: ["Over there!", "Somebody’s here!"], what: ["Who’s that?", "Did you hear something?"], lost: ["Where’d they go?", "I’ve lost them.", "Can anybody see them?"],
  down: ["They got one of us!", "Man down!", "Somebody’s hit!", "Keep your heads down!"], load: ["Reloading!", "Cover me!"], rush: ["I’m going in!"], round: ["I’ll go round the back."], lamp: ["Get some light on them!"], out: ["Who shot the lamp?"], pull: ["I’m at the switch!", "Pulling it!", "Lights out!"], pump: ["I’m at the pump!", "Shutting it off!"], raise: ["They’re bringing it back up!", "They’re on the mast!"], cable: ["I’m at the cable!", "Pulling the cable!"], start: ["That’s the pump!", "They’ve started the pump!"], key: ["Somebody’s in the rooms!", "Check the rooms!"], beam: ["There, in the light!", "The light’s got somebody!"], blind: ["They’ve shot the light out!"], mend: ["Somebody’s at the line!", "Over by the poles!"],
};

/** How far along a ray the first box is, and which way it faces: { t, box, nx, ny, nz }, or null. */
let soft = false; // while it's a bullet that's going, and not somebody looking
export function cast(x, y, z, dx, dy, dz, far, low = 0) {
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let best = null;
  for (const b of boxes) {
    if (b.y1 <= low || b.open || b.wire || (soft && b.thin)) continue;
    let t0 = 0, t1 = best ? best.t : far, n = 0;
    let a = (b.x0 - x) * ix, c = (b.x1 - x) * ix; if (a > c) [a, c] = [c, a]; if (a > t0) { t0 = a; n = 1; } if (c < t1) t1 = c; if (t0 > t1) continue;
    a = (b.y0 - y) * iy; c = (b.y1 - y) * iy; if (a > c) [a, c] = [c, a]; if (a > t0) { t0 = a; n = 2; } if (c < t1) t1 = c; if (t0 > t1) continue;
    a = (b.z0 - z) * iz; c = (b.z1 - z) * iz; if (a > c) [a, c] = [c, a]; if (a > t0) { t0 = a; n = 3; } if (c < t1) t1 = c; if (t0 > t1) continue;
    if (n && b.hole) { const t = ((b.x0 + b.x1) / 2 - x) * ix, hy = y + dy * t, hz = z + dz * t; if (hy > b.hole.y0 && hy < b.hole.y1 && hz > b.hole.z0 && hz < b.hole.z1) continue; } // a door with no glass in it
    if (n && b.holes) { const k = b.flat === "x", t = k ? ((b.z0 + b.z1) / 2 - z) * iz : ((b.x0 + b.x1) / 2 - x) * ix, hy = y + dy * t, u = k ? x + dx * t : z + dz * t; if (b.holes.some((h) => hy > h.y0 && hy < h.y1 && u > (k ? h.x0 : h.z0) && u < (k ? h.x1 : h.z1))) continue; } // or with a panel out of it
    if (n && b.gaps) { // a car with its glass out: in through one window, and out through another or into the far side
      const on = b.gaps.map((g) => through(g, [x, y, z], [dx, dy, dz])).filter(Boolean);
      if (on.some((g) => !g.out)) {
        if (on.some((g) => g.out)) continue;
        const ends = [[dx, b.x0, b.x1, x], [dy, b.y0, b.y1, y], [dz, b.z0, b.z1, z]].map(([d, lo, hi, p]) => (d ? ((d > 0 ? hi : lo) - p) / d : 1e9)), t = Math.min(...ends), k = ends.indexOf(t); if (t >= (best ? best.t : far)) continue;
        best = { t, box: b, nx: k === 0 ? -Math.sign(dx) : 0, ny: k === 1 ? -Math.sign(dy) : 0, nz: k === 2 ? -Math.sign(dz) : 0, in: true }; continue;
      }
    }
    if (n) best = { t: t0, box: b, nx: n === 1 ? -Math.sign(dx) : 0, ny: n === 2 ? -Math.sign(dy) : 0, nz: n === 3 ? -Math.sign(dz) : 0 };
  }
  return best;
}
/** The same, for a bullet, which goes on through a wooden door. */
const pierce = (...a) => { soft = true; const hit = cast(...a); soft = false; return hit; };
/** Whether nothing's in the way between two points. */
export function clear(x0, y0, z0, x1, y1, z1) {
  const [dx, dy, dz] = [x1 - x0, y1 - y0, z1 - z0], d = hypot(dx, dy, dz) || 1e-6;
  return !cast(x0, y0, z0, dx / d, dy / d, dz / d, d - 0.03);
}
/** The same, for a bullet. */
const open0 = (...a) => { soft = true; const all = clear(...a); soft = false; return all; };
export { open0 as gets, pierce, boards };
/** Slides somebody along whatever they walk into. */
export function push(p, r = R, feet = 0, tall = 1.7) {
  for (let again = 0; again < 2; again++) for (const b of boxes) {
    if (b.open || b.y0 >= feet + tall || b.y1 <= feet + STEP) continue;
    const nx = clamp(p.x, b.x0, b.x1), nz = clamp(p.z, b.z0, b.z1), dx = p.x - nx, dz = p.z - nz, d = hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-6) { p.x = nx + (dx / d) * r; p.z = nz + (dz / d) * r; continue; }
    const out = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0];
    p.x += out[1] * (out[0] + r); p.z += out[2] * (out[0] + r);
  }
}

/** What's under your feet: the top of whatever you're on, or the road. */
function ground(x, z, feet) {
  let top = 0;
  for (const b of boxes) if (b.y1 > top && b.y1 <= feet + STEP + 0.02 && x > b.x0 - 0.2 && x < b.x1 + 0.2 && z > b.z0 - 0.2 && z < b.z1 + 0.2) top = b.y1;
  return top;
}

// Where you are: what's solid there, and the ground there is to walk on, in half-metre squares with room for shoulders.
// Where there's an upstairs, its squares come after all the ones on the ground, and the two are joined at the top of each flight.
// Where the stairs wind round on their way up, over each other's heads, they have squares of their own after those, each as high as it is: that's a `ramp`, and `rise` is how high.
const G = 0.5, maps = new Map();
let here = null, boxes = [], wide = 0, OX = 0, OZ = 0, free = null, COVER = [], N = 0, joins = null, rise = null;
const cell = (x, z) => Math.floor((z - OZ) / G) * wide + Math.floor((x - OX) / G);
const cx = (c) => OX + ((c % wide) + 0.5) * G, cz = (c) => OZ + (Math.floor((c % N) / wide) + 0.5) * G, cy = (c) => (c >= N * 2 ? rise[c - N * 2] : c >= N ? here.upper : 0);
/** Which floor that is: 0, or how far on the squares upstairs start. */
const storey = (y) => (here.upper && y > here.upper / 2 ? N : 0);
/** Goes to a place. Everything below is about whichever one this was last. */
export function visit(place) {
  if (here === place) return;
  here = place; boxes = place.boxes; wide = place.grid.wide / G; OX = place.grid.x; OZ = place.grid.z; N = (wide * place.grid.deep) / G + wide;
  if (!maps.has(place)) maps.set(place, chart(place));
  ({ free, COVER, joins, rise } = maps.get(place));
}
function chart({ grid, inside, boxes: all, upper, wells, ramp }) {
  const boxes = all.filter((b) => b.kind !== "door"); // anybody can go through one of those
  const ground = new Uint8Array(ramp ? N * 3 : upper ? N * 2 : N), cover = [], joins = new Map(), rise = ramp ? new Float32Array(N) : null;
  const clearAt = (x, z, floor) => !boxes.some((b) => b.y0 < floor + 1.7 && b.y1 > floor + 0.12 && x > b.x0 - 0.34 && x < b.x1 + 0.34 && z > b.z0 - 0.34 && z < b.z1 + 0.34);
  for (let c = 0; c < (wide * grid.deep) / G; c++) {
    const [x, z] = [cx(c), cz(c)];
    if (!inside(x, z)) continue;
    ground[c] = clearAt(x, z, 0) ? 1 : 0;
    if (upper && boxes.some((b) => abs(b.y1 - upper) < 0.02 && b.kind !== "step" && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) && clearAt(x, z, upper)) ground[c + N] = 1;
  }
  for (const { x, z, from, last, along } of wells ?? []) { // up the middle of the stairs, a square at a time
    const [foot, next, at] = along === "x" ? [cell(from, z), 1, cx] : [cell(x, from), wide, cz];
    let top = 0; for (let c = foot; at(c) > last; c -= next) { ground[c] = 1; top = c; }
    if (along === "x") ground[top - 1] = 0; joins.set(top, top + N); joins.set(top + N, top); ground[top + N] = 1;
  }
  if (ramp) {
    for (let c = 0; c < N; c++) { const y = ramp.at(cx(c), cz(c)); if (y !== null) { ground[c + N * 2] = 1; rise[c] = y; } }
    for (const [[a, b], [p, q], up] of [[...ramp.foot, 0], [...ramp.top, 1]]) { const [low, high] = up ? [cell(a, b) + N * 2, cell(p, q) + N] : [cell(a, b), cell(p, q) + N * 2]; joins.set(low, high); joins.set(high, low); }
  }
  // Everywhere there's something to get behind.
  for (let c = wide; c < N - wide * 2; c++) if (ground[c] && ((c % wide) + Math.floor(c / wide)) % 2 === 0) {
    const [x, z] = [cx(c), cz(c)];
    if (boxes.some((b) => b.y0 < 0.4 && b.y1 >= 0.95 && b.kind !== "post" && x > b.x0 - 0.75 && x < b.x1 + 0.75 && z > b.z0 - 0.75 && z < b.z1 + 0.75)) cover.push([x, z]);
  }
  return { free: ground, COVER: cover, joins, rise };
}
const near = (x, z, y = 0) => {
  if (rise) { // whichever's nearest, up and down as well as across
    const flat = cell(x, z); let best = flat, d = 1e9;
    for (let on = 0; on < 3; on++) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const k = flat + j * wide + i + on * N; if (k < on * N || k >= (on + 1) * N || !free[k]) continue; const far = i * i + j * j + ((cy(k) - y) * 3) ** 2; if (far < d) { d = far; best = k; } }
    return best;
  }
  const level = storey(y), flat = cell(x, z), c = flat + level;
  if (free[c]) return c;
  if (N && here.upper && free[flat + (level ? 0 : N)] && (joins.has(flat) || level)) return flat + (level ? 0 : N); // part way up
  let best = c, d = 1e9;
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const k = c + j * wide + i; if (free[k] && i * i + j * j < d) { d = i * i + j * j; best = k; } }
  return best;
};
// What it costs to get to each square, and how, kept from one search to the next: a square's only worth reading if it's marked with this one's number.
let costs = new Float64Array(0), cames = new Int32Array(0), marks0 = new Int32Array(0), dears = new Float64Array(0), asked = new Int32Array(0), search = 0;
/** The way from one place to another, as a list of points, each [x, z, how high]. `dear(c)` makes some ground worth going round. */
export function path(x0, z0, x1, z1, dear, y0 = 0, y1 = 0) {
  const from = near(x0, z0, y0), to = near(x1, z1, y1), heap = [[0, from]];
  if (costs.length < free.length) { costs = new Float64Array(free.length); cames = new Int32Array(free.length); marks0 = new Int32Array(free.length); dears = new Float64Array(free.length); asked = new Int32Array(free.length); }
  const dearly = (n) => { const flat = n % N, k = n - flat + (Math.floor(flat / wide) >> 1) * wide + ((flat % wide) >> 1); if (asked[k] !== search) { asked[k] = search; dears[k] = 1 + dear(cx(n), cz(n)); } return dears[k]; }; // asked once of every metre
  search++; costs[from] = 0; cames[from] = -1; marks0[from] = search;
  const add = (c, n, g) => {
    if (marks0[n] === search && g >= costs[n]) return;
    costs[n] = g; cames[n] = c; marks0[n] = search;
    heap.push([g + hypot(cx(n) - cx(to), cz(n) - cz(to)) / G, n]);
    for (let k = heap.length - 1; k > 0;) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; }
  };
  let seen = 0;
  while (heap.length && seen++ < here.most) {
    const [, c] = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k; } }
    if (c === to) break;
    for (const [i, j, d] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]]) {
      const n = c + j * wide + i;
      if (!free[n] || (i && j && (!free[c + i] || !free[c + j * wide]))) continue;
      add(c, n, costs[c] + d * (dear ? dearly(n) : 1));
    }
    if (joins.has(c)) add(c, joins.get(c), costs[c] + 0.1);
  }
  if (marks0[to] !== search) return [];
  const all = [];
  for (let c = to; c !== -1 && c !== from; c = cames[c]) all.unshift([cx(c), cz(c), cy(c), costs[c], Math.floor(c / N)]);
  // Cutting a corner is all right unless it takes them out in the open, where a place minds about that.
  const worth = (a, b) => { if (!dear?.bends) return true; const d = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d); let sum = 0; for (let k = 0; k < n; k++) sum += 1 + dear(a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n); return (sum / n) * (d / G) < (b[3] - a[3]) * 1.06 + 1; };
  const out = [];
  let at = [x0, z0, cy(from), 0, Math.floor(from / N)];
  for (let i = 0; i < all.length; i++) if (i === all.length - 1 || !straight(at, all[i + 1]) || !worth(at, all[i + 1])) { out.push(all[i].slice(0, 3)); at = all[i]; }
  return out;
}
/** How far everywhere is from one spot, on foot. A whole crowd can go by the same one. `gates` is squares that cost more, and ways over between two that aren't joined: { cost, links }. */
export function field(x, z, y = 0, gates) {
  const size = gates ? 512 : 8, last = size - 1, far = new Int32Array(free.length).fill(1e9), rings = Array.from({ length: size }, () => []), from = near(x, z, y); // a ring for each distance; no step's longer than 7, unless something's nailed up
  far[from] = 0; rings[0].push(from);
  for (let at = 0, empty = 0; empty < size; at++) {
    const ring = rings[at & last]; if (!ring.length) { empty++; continue; } empty = 0;
    for (const c of ring) if (far[c] === at) for (const [i, j] of ROUND) {
      const n = c + j * wide + i, d = at + (i && j ? 7 : 5) + (gates && !gates.cost.has(c) ? gates.cost.get(n) ?? 0 : 0);
      if (!free[n] || far[n] <= d || (i && j && (!free[c + i] || !free[c + j * wide]))) continue;
      far[n] = d; rings[d & last].push(n);
    }
    if (gates) for (const c of ring) if (far[c] === at && gates.links.has(c)) { const [n, more] = gates.links.get(c); if (far[n] > at + more) { far[n] = at + more; rings[(at + more) & last].push(n); } }
    for (const c of ring) if (far[c] === at && joins.has(c)) { const n = joins.get(c); if (far[n] > at + 1) { far[n] = at + 1; rings[(at + 1) & last].push(n); } }
    ring.length = 0;
  }
  return far;
}
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** Where to head for next to get nearer by that, as [x, z], or null if you're there or can't be. */
export function nextBy(far, x, z, y = 0, gates) {
  let c = near(x, z, y); if (joins.has(c) && far[joins.get(c)] < far[c]) c = joins.get(c); // on up, or down
  const level = cy(c);
  if (!far[c] || far[c] >= 1e9) return null;
  const over = gates?.links.get(c); if (over && far[over[0]] + over[1] <= far[c]) return [cx(over[0]), cz(over[0])];
  for (let ahead = 0; ahead < 3; ahead++) { // a few squares on, so they don't walk in little corners
    let best = c;
    for (const [i, j] of ROUND) { const n = c + j * wide + i; if (free[n] && far[n] < far[best] && (!i || !j || (free[c + i] && free[c + j * wide]))) best = n; }
    if (best === c || (ahead && !straight([x, z, level], [cx(best), cz(best), level]))) break;
    c = best;
  }
  return [cx(c), cz(c)];
}
function straight([x0, z0, y0 = 0, , on], [x1, z1, y1 = 0, , to]) {
  const winds = rise && on !== undefined; if (winds ? on !== to || (on === 2 && abs(x0 - x1) > 0.01 && abs(z0 - z1) > 0.01) : y0 !== y1) return false; const level = winds ? on * N : storey(y0); // along one flight is straight, and round a corner of them isn't
  const d = hypot(x1 - x0, z1 - z0);
  for (let t = 0; t <= d; t += 0.25) if (!free[level + cell(x0 + ((x1 - x0) * t) / d, z0 + ((z1 - z0) * t) / d)]) return false;
  return true;
}
/** Which square that is, or -1 if there's no standing on it. */
export const squareOf = (x, z) => { const c = cell(x, z); return free[c] ? c : -1; };
/** Somewhere you could stand, as near as can be to there. */
export const beside = (x, z, y = 0) => { const c = near(x, z, y); return [cx(c), cz(c), cy(c)]; };
/** Every spot with something to get behind. */
export const covers = () => COVER;
export const person = (from) => ({ ...from, home: [from.x, from.z], post: Boolean(from.y), y: from.y ?? 0, yaw: from.face ?? (from.y ? (from.x > 0 ? PI / 2 : -PI / 2) : from.kind === "round" ? -PI / 2 : PI), hp: 100, state: "calm", know: 0, way: [], wait: 0, up: true, tall: 1, stride: 0, aim: 0, shots: 0, gap: 0, dead: 0, hurt: 0, flash: 0, last: null, lost: 0, seen: false, said: -9, mag: 18 });
/** How hard it is: how much a hit takes, and how long they need to aim. */
export const HARD = { easy: { hit: 0.6, aim: 1.4, many: 0.7 }, fair: { hit: 1, aim: 1, many: 1 }, hard: { hit: 1.35, aim: 0.78, many: 1.3 } };
/** What the crew know how to do, where there's more to a place than its switch. `flare` is how long between lights thrown at you, `push` is coming in after you once it's lit, `turn` is how long one waits for another, `mend` is how long before you're all right again, `wary` is how quickly they're sure of somebody keeping low. */
const WITS = { easy: { flare: 0, push: false, turn: 0.4, mend: 3, watch: 0, wary: 0.3 }, fair: { flare: 16, push: false, turn: 0.22, mend: 3.6, watch: 1, wary: 0.4 }, hard: { flare: 9, push: true, turn: 0.1, mend: 5, watch: 2, wary: 0.65, hit: 1.6, aim: 0.62 } };
export const BOTTLES = 3;
/** Doors are shut until somebody walks into one, and then they stay open. Each night has its own. */
function hang(w) {
  visit(w.place);
  w.place.doors?.forEach((d, i) => { d.box.open = w.doors[i].open; if (d.shop) { const at = paneOf(w.place.glass, i); d.box.hole = w.broken?.[at] ? w.place.glass[at] : undefined; } });
  if (w.place.match?.rooms) for (const d of w.place.doors) d.box.holes = undefined;
  if (w.broken && w.place.match?.rooms) for (const i in w.broken) { const g = w.place.glass[i]; if (w.broken[i].down && (g.kind === "panel" || g.kind === "port")) { const d = w.place.doors[g.leaf]; (d.box.holes ??= []).push(g); d.box.flat = d.along; } }
  w.place.autos?.forEach((one) => { one.hollow.gaps = w.gaps?.[one.n]; });
  w.game?.hang?.(w);
}
const PANES = new WeakMap();
/** Which piece of glass is in a door, by its place in the list. */
const paneOf = (glass, i) => { if (!PANES.has(glass)) PANES.set(glass, new Map(glass.flatMap((g, n) => (g.leaf === undefined ? [] : [[g.leaf, n]])))); return PANES.get(glass).get(i); };
/** Opens whatever `who` is about to walk into. Running at it makes a noise. One that's locked wants running at, or its lock shooting off; the crew have keys. */
function shove(w, who, near, loud) {
  if ((who.y ?? 0) > 1) return;
  w.place.doors?.forEach((d, i) => {
    const one = w.doors[i], [across, along] = d.along === "x" ? [who.z - d.z, who.x - d.x] : [who.x - d.x, who.z - d.z];
    if (one.open || one.barred || (w.search && !w.search.open && d.x === w.job.lock.x && d.z === w.job.lock.z) || abs(across) > near || abs(along) > d.wide / 2 + 0.05) return;
    if (d.lock && who === w && !loud) { if (w.time - (w.stuck ?? -9) > 1.6) { w.stuck = w.time; w.stuckOn = i; w.events.push({ type: "rattle", x: d.x, z: d.z, i }); hear(w, d.x, d.z, 5, false); } return; }
    swing(w, i, across > 0 ? 1 : -1, loud, d.thin || d.box.thin ? loud && who === w : false); if (who === w) hear(w, d.x, d.z, d.box.thin && loud ? 20 : loud ? 14 : 4, false);
  });
}
/** A door goes. `way` is which side it was pushed from, and `kick` is whether it was with a boot. */
function swing(w, i, way, loud, kick) {
  const d = w.place.doors[i]; Object.assign(w.doors[i], { open: true, way, at: w.time, hard: Boolean(kick) }); d.box.open = true; w.stuck = -9;
  w.events.push({ type: "door", x: d.x, z: d.z, loud, kick: Boolean(kick), i });
}
/** Somebody leaning on a shop door that's shut, who doesn't know about handles. It thumps, and then it gives: sooner the more of them there are. */
export function lean(w, e, dt) {
  if ((e.y ?? 0) > 1) return;
  w.place.doors?.forEach((d, i) => {
    const one = w.doors[i], [across, along] = d.along === "x" ? [e.z - d.z, e.x - d.x] : [e.x - d.x, e.z - d.z]; if (one.open || one.barred || !d.box.thin || abs(across) > 0.55 || abs(along) > 0.65) return;
    const was = one.lean ?? 0; one.lean = was + dt; if (Math.floor(was / 0.8) !== Math.floor(one.lean / 0.8)) w.events.push({ type: "rattle", x: d.x, z: d.z, i, thump: true });
    if (one.lean > 3.2) swing(w, i, across > 0 ? 1 : -1, true, true);
  });
}
/** The wooden doors a shot goes through on its way, and the marks it leaves in them. One in the lock, and the door's open. */
function boards(w, from, way, far) {
  const out = [];
  w.place.doors?.forEach((d, i) => {
    if (!d.box.thin || w.doors[i].open) return;
    const k = d.along === "z" ? 0 : 2, o = k ? 0 : 2; if (abs(way[k]) < 1e-6) return;
    const s = -Math.sign(way[k]), face = (k ? d.z : d.x) + s * 0.03, t = (face - from[k]) / way[k]; if (t <= 0 || t > far) return;
    const at = from.map((v, n) => v + way[n] * t), off = at[o] - (k ? d.x : d.z); if (abs(off) > d.wide / 2 || at[1] < 0 || at[1] > 2.2) return;
    const h = d.box.hole; if (h && at[1] > h.y0 && at[1] < h.y1 && at[2] > h.z0 && at[2] < h.z1) return;
    if (d.box.holes?.some((g) => at[1] > g.y0 && at[1] < g.y1 && at[o] > (k ? g.x0 : g.z0) && at[o] < (k ? g.x1 : g.z1))) return;
    const normal = k ? [0, 0, s] : [s, 0, 0]; out.push({ at, normal, stuff: "wood", out: 0.02, door: i, glass: Boolean(w.place.glass.some((g) => g.leaf === i && g.kind === "port" && at[1] > g.y0 && at[1] < g.y1 && at[o] > (k ? g.x0 : g.z0) && at[o] < (k ? g.x1 : g.z1)) || (d.shop && at[1] > 1.15 && at[1] < 2.02 && abs(off) < 0.38)) });
    if (!w.doors[i].barred && abs(off - lockOf(d)) < 0.2 && abs(at[1] - 1.03) < 0.24) swing(w, i, s, true, true);
  });
  return out;
}
/** How far from the middle of a door its lock is. */
export const LOCK = 0.45;
const lockOf = (d) => (d.wide > 1.3 ? 0 : d.along === "z" && !(d.s < 0) ? -LOCK : LOCK);
/** Which room the key's in, and the three the book gives, with at least one along each corridor. */
function hidden(rooms, random) {
  const any = (list) => list[Math.floor(random() * list.length)], room = any(rooms), across = any(rooms.filter((r) => r.x * room.x < 0)), third = any(rooms.filter((r) => r !== room && r !== across));
  return { room: room.number, maybe: [room, across, third].map((r) => r.number).sort((a, b) => a - b), read: false, seen: [], got: false, open: false, bare: null, bareAt: -9 };
}
/** How the searchlight does its job: how fast it goes across, how long you can be in it before it stops on you, how long it looks for you after that, how far off they hear about it, and how many come straight for you if you shoot it out. */
const SWEEP = { easy: { pace: 8, spare: 0.7, keen: 2, far: 28, all: 4 }, fair: { pace: 10, spare: 0.45, keen: 3, far: 38, all: 7 }, hard: { pace: 12, spare: 0.3, keen: 4, far: 55, all: 99 } };
/** Mending the line: how long one takes with your hands on it, how many come looking each time, and how far off they start. */
const MEND = { easy: { long: 7, come: 1 }, fair: { long: 8, come: 3 }, hard: { long: 9, come: 5 } };
/** One break in each stretch, a different three most nights. */
const snapped = (job, random) => job.breaks.map((some) => { const pole = some[Math.floor(random() * some.length)]; return { pole, ...job.poles[pole], full: 0, done: false, found: false, called: false }; });
/** Bringing the mast up: how long somebody needs at a cable. */
const YANK = { easy: 5.5, fair: 4.5, hard: 4 };
/** The places there are, by name. */
export const MAPS = { street: STREET, orchard: ORCHARD, hotel: HOTEL, airfield: AIRFIELD, forest: FOREST, mast: HILL };
/** `place` is the name of one of those, or a place that isn't on the way to anywhere. */
export function createNight({ random = Math.random, hard = "fair", place: id = "street", before = [], kit = [{ kind: "rifle" }, { kind: "pistol" }] } = {}) {
  const place = MAPS[id] ?? id, { START, LOOSE, LAMPS, job } = place, wits = job ? WITS[hard] : null;
  const CREW = job ? [...place.CREW, ...job.more.filter((e) => (e.from ?? 0) <= wits.watch)] : place.CREW;
  visit(place); place.autos?.forEach((one) => { one.hollow.gaps = undefined; });
  return {
    place, before, nous: hard, doors: (place.doors ?? []).map(() => ({ open: false, way: 1, at: -9 })),
    hard: { ...HARD[hard], ...(wits?.hit && { hit: wits.hit, aim: wits.aim }) }, morning: false, power: 0,
    job, wits, fuse: job?.fuses ? { ...job.fuses[random() < 0.5 ? 0 : 1], got: false } : null, pump: job?.pump ? { ...job.pump, long: job.pump.long[hard], most: job.pump.most[hard], on: false, started: false, full: 0, stage: 0, beat: 0 } : null, search: job?.rooms ? hidden(job.rooms, random) : null, sweep: job?.sweep ? { ...job.sweep, ...SWEEP[hard], on: true, at: [...job.sweep.route[0]], leg: 1, held: 0, got: false, lost: 0, near: false } : null, mend: job?.breaks ? { ...MEND[hard], breaks: snapped(job, random), at: null, next: null, spark: 0, sparkAt: -9 } : null, raise: job?.feeds ? { long: job.long[hard], most: job.most[hard], yank: YANK[hard], n: 0, on: false, started: false, tripped: false, full: 0, at: null, upAt: [], feed: null, next: 3 } : null, bottles: BOTTLES, thrown: [], flares: [], flareAt: 0, hush: 0, out: 0, wave: [], behind: null,
    random, time: 0, state: "play", from: 0,
    x: START.x, z: START.z, yaw: START.yaw, pitch: 0, vx: 0, vz: 0, y: 0, vy: 0, ground: true, air: 0, hop: 0, tall: EYE.stand, eye: EYE.stand, crouch: false, lean: 0, side: 0, aim: 0, run: 0, stride: 0,
    hp: 100, hurtAt: -9, hits: [], torch: false,
    guns: kit.map(loaded), slot: 0, to: 0, swap: 0, loose: LOOSE.map((l) => ({ ...l, fit: "plain", ammo: GUNS[l.kind].mag })), want: 0, gap: 0, reload: 0, kick: 0, twist: 0, bloom: 0, flash: 0, bob: 0, held: false,
    lit: 0, crew: CREW.map(person), lamps: LAMPS.map((l) => ({ ...l, on: true })), use: 0, back: 0, noise: null, turnTaken: 0, says: [], woken: [true, false, false], events: [], fired: 0, landed: 0, downs: 0,
  };
}
const eyeOf = (w) => [w.x + cos(w.yaw) * w.lean * 0.62, w.eye - abs(w.lean) * 0.07, w.z - sin(w.yaw) * w.lean * 0.62];
export const eyes = eyeOf;
/** Which way you're looking, kick and all. */
export const looking = (w) => { const p = w.pitch + w.kick, y = w.yaw + w.twist; return [-sin(y) * cos(p), sin(p), -cos(y) * cos(p)]; };
/** How far a spot is from the middle of the searchlight, in radians. */
export function offBeam({ x, y, z, at }, px, py, pz) {
  const a = [at[0] - x, -y, at[1] - z], b = [px - x, py - y, pz - z];
  return Math.acos(clamp((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (hypot(...a) * hypot(...b)), -1, 1));
}
/** Whether the searchlight's on a spot, with nothing in the way. */
const inBeam = ({ sweep: s }, x, y, z) => Boolean(s?.on) && offBeam(s, x, y, z) < s.half && clear(x, y, z, s.x, s.y, s.z);
/** How much light is on a spot, 0 to 1 or so. */
export function lightAt(w, x, y, z) {
  hang(w);
  if (w.back) return 1;
  if (w.power && !(w.game && (w.place.lanterns || w.place.strung))) return 0.6;
  let sum = w.place.sky; // what there is without a lamp
  if (w.power && w.place.strung) { sum += 0.12; for (const s of w.place.strung) { const d = hypot(s.x - x, s.z - z); if (d < 7) sum += (1 - d / 7) * 0.24 * (w.broken ? s.i.filter((i) => !w.broken[i]).length / s.i.length : 1); } } // strung overhead, so there's nothing much to be behind
  if (w.power && w.place.lanterns) { if (!w.place.strung) sum += 0.17; for (const g of w.place.lanterns) { const far = g.reach ?? 13, a = (g.x0 + g.x1) / 2, c = (g.z0 + g.z1) / 2, d = hypot(a - x, g.y0 - y, c - z); if (!w.broken?.[g.i] && d < far && clear(x, y, z, a, g.y0 - 0.15, c)) sum += (1 - d / far) * 0.55; } } // each of the road's own that hasn't been shot out
  for (const f of w.flares) { const d = hypot(f.x - x, f.y + 0.3 - y, f.z - z); if (d < 9 && clear(x, y, z, f.x, f.y + 0.3, f.z)) sum += (1 - d / 9) * 0.9; }
  if (w.pump?.stage && z > w.place.litTo(0) && z < w.place.litTo(w.pump.stage)) sum += 0.35; // among the trees the pump has lit
  if (inBeam(w, x, y, z)) sum += 0.9;
  if (w.raise && y < 2.2) for (let k = 0; k < w.raise.n; k++) { if (w.broken?.[w.job.landings[k].i]?.down) continue; const [a, b, c] = w.job.landings[k].lamp, d = hypot(a - x, c - z); if (d < 26 && clear(x, y, z, a, b, c)) sum += (1 - d / 26) * 0.5; } // they point down, so not on you up there
  if (w.mend?.at && w.time - w.mend.sparkAt < 0.3 && hypot(w.mend.at.x - x, w.mend.at.z - z) < 3) sum += 0.35;
  for (const l of w.lamps) {
    const d = hypot(l.x - x, l.y - y, l.z - z);
    if (l.on && d < l.r && clear(x, y, z, l.x, l.y, l.z)) sum += (1 - d / l.r) ** 1.3;
  }
  return sum;
}
export const say = (w, who, what, every = 2.2, own = null) => {
  if (w.game) return; // they don't talk, or not to each other
  if (w.time - (w.saidAt ?? -9) < every) return;
  w.saidAt = w.time;
  const all = own ?? (what === "see" ? [w.place.see, ...SAYS.see] : SAYS[what]), lines = all.filter((line) => all.length === 1 || line !== w.saidLast);
  w.saidLast = lines[Math.floor(w.random() * lines.length)];
  w.says.push({ at: w.time, text: w.saidLast, who });
  w.events.push({ type: "say", x: who.x, z: who.z });
};
// Each part of a place minds its own ground: a fight further down doesn't bring them out until you've come that far,
// or you've shot at one of them.
const minding = (w, e) => w.z > w.place.parts[e.part] && !w.woken[e.part];
/** Which floor you're on, as how high it is. */
const floorOf = (w) => (w.place.upper && !w.place.ramp && w.y > w.place.upper / 2 ? w.place.upper : 0);
/** Lets everybody near enough know where you were. */
function hear(w, x, z, far, sure) {
  if (w.game) { w.game.hear(w, x, z, far); return; }
  for (const e of w.crew) {
    if (e.dead || minding(w, e)) continue;
    const d = hypot(e.x - x, e.z - z);
    if (d > far) continue;
    const off = d * (sure ? 0.06 : 0.12);
    e.last = [x + (w.random() - 0.5) * off, z + (w.random() - 0.5) * off, hypot(x - w.x, z - w.z) < 0.5 ? floorOf(w) : 0];
    if (e.state === "calm") { e.state = sure ? "fight" : "look"; e.wait = 0.35 + w.random() * 0.5; e.way = []; if (!sure) say(w, e, "what"); }
    else if (e.state === "look" && sure) { e.state = "fight"; e.wait = 0.3 + w.random() * 0.4; e.way = []; }
    e.lost = 0;
  }
}

/** Something that isn't you: whoever hears it goes to see what it was. */
function lure(w, x, z, far) {
  if (w.game) { w.game.lure(w, x, z, far); return; }
  let first = null;
  for (const e of w.crew) {
    if (e.dead || e.state === "fight" || e.state === "gone" || hypot(e.x - x, e.z - z) > far) continue;
    Object.assign(e, { state: "look", last: [x + (w.random() - 0.5) * 1.6, z + (w.random() - 0.5) * 1.6], way: [], there: false, lost: 0, spot: null, aim: 0, shots: 0, wait: 0.5 + w.random() * 0.6 });
    first ??= e;
  }
  if (first) say(w, first, "what", 0.4);
}
/** A car making a fuss. They come to see what it is, and it's nowhere near you, if you're clever about it. */
function ringing(w, dt) {
  const a = w.alarm; if (!a) return;
  a.left -= dt; if ((a.call -= dt) <= 0 && a.left > 0) { a.call = 4; lure(w, a.x, a.z, 32); }
  if ((a.next -= dt) <= 0) { a.next = 0.62; w.events.push({ type: "horn", n: a.n, x: a.x, z: a.z }); }
  if (a.left <= 0) w.alarm = null;
}
/** Whoever you could take from behind without a sound, if there's anybody. */
export function reach(w) {
  if (!(w.job || w.game?.behind)) return null;
  return w.crew.find((e) => {
    if (e.dead || e.side === 0 || abs(w.y - (e.y ?? 0)) > 0.5 || (e.post && !w.place.upper) || e.state === "gone" || e.state === "fight") return false;
    const [dx, dz] = [w.x - e.x, w.z - e.z];
    return hypot(dx, dz) < 1.75 && abs(turn(atan2(-dx, -dz) - e.yaw)) > 1.3 && abs(turn(atan2(dx, dz) - w.yaw)) < 0.8 && clear(w.x, w.y + 1.3, w.z, e.x, w.y + 1.3, e.z);
  }) ?? null;
}
export function hush(w, e) {
  e.dead = 1e-6; e.fall = [-sin(w.yaw), -cos(w.yaw)]; w.downs++; w.hushed = (w.hushed ?? 0) + 1; w.hush = 1; w.gap = max(w.gap, 0.45);
  w.events.push({ type: "hush", e }); w.game?.struck?.(w, e);
}
const FALLS = 12;
/** A bottle from your hand, or a light from one of theirs, until it lands. */
function fly(w, t, dt) {
  t.vy -= FALLS * dt;
  const long = hypot(t.vx, t.vy, t.vz), hit = cast(t.x, t.y, t.z, t.vx / long, t.vy / long, t.vz / long, long * dt + 0.05);
  const lamp = t.light ? null : w.lamps.find((l) => l.on && hypot(l.x - t.x, l.y - t.y, l.z - t.z) < 0.42);
  if (!hit && !lamp && t.y > 0.04) { t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt; return true; }
  if (t.light) { // it slides down whatever it hit
    t.vx = t.vz = 0; if (hit && hit.ny !== 1 && t.y > 0.04) { t.vy = min(t.vy, -2); t.y += t.vy * dt; return t.y > 0.05 || land(w, t); }
    return land(w, t);
  }
  if (lamp) { lamp.on = false; w.events.push({ type: "lamp", at: [lamp.x, lamp.y, lamp.z] }); }
  w.events.push({ type: "smash", at: [t.x, max(0.05, t.y), t.z], n: hit ? [hit.nx, hit.ny, hit.nz] : [0, 1, 0] });
  lure(w, t.x, t.z, 15);
  return false;
}
function land(w, t) { w.flares.push({ x: t.x, y: max(0.05, t.y), z: t.z, until: w.time + 9 }); w.events.push({ type: "flare", x: t.x, z: t.z }); return false; }
/** A bottle, if you're throwing one, and everything already in the air. */
export function toss(w, i, dt) {
  if (i.throw && w.bottles > 0 && !w.hush) {
    const [x, y, z] = eyeOf(w), [dx, dy, dz] = looking(w);
    w.bottles--; w.hush = 0.6; w.gap = max(w.gap, 0.3);
    w.thrown.push({ x: x + cos(w.yaw) * -0.15, y: y - 0.05, z: z + sin(w.yaw) * 0.15, vx: dx * 14, vy: dy * 14 + 2.2, vz: dz * 14 }); w.events.push({ type: "throw" });
  }
  w.thrown = w.thrown.filter((t) => fly(w, t, dt));
}
/** The things that only happen where there's a job to do: throwing, finding somebody down, lights thrown at you, and the last of it. */
function tricks(w, i, dt) {
  w.hush = max(0, w.hush - dt * 2.6);
  w.behind = reach(w);
  if (w.fuse) for (const at of w.job.fuses) if (w.y < 1 && at.z !== w.fuse.z && hypot(at.x - w.x, at.z - w.z) < 3.4 && !w.looked?.includes(at.z)) w.looked = [...(w.looked ?? []), at.z];
  w.byFuse = w.fuse && !w.fuse.got && hypot(w.fuse.x - w.x, w.fuse.z - w.z) < 1.7;
  toss(w, i, dt);
  w.flares = w.flares.filter((f) => f.until > w.time);
  if (i.take) {
    if (w.behind) { hush(w, w.behind); w.behind = null; i.take = false; }
    else if (w.byFuse) { w.fuse.got = true; w.byFuse = false; w.bottles = BOTTLES; w.events.push({ type: "fuse" }); i.take = false; }
  }
  // Every so often: has anybody seen one of their own on the ground?
  if ((w.lookAt = (w.lookAt ?? 0) - dt) <= 0) {
    w.lookAt = 0.3;
    for (const body of w.crew) if (body.dead >= 1 && !body.found) {
      const e = w.crew.find((o) => !o.dead && (o.state === "calm" || o.state === "look") && hypot(o.x - body.x, o.z - body.z) < 10 && abs(turn(atan2(-(body.x - o.x), -(body.z - o.z)) - o.yaw)) < 1 && clear(o.x, tallOf(o) - 0.15, o.z, body.x, (body.y ?? 0) + 0.4, body.z) && (lightAt(w, body.x, (body.y ?? 0) + 0.5, body.z) > 0.22 || hypot(o.x - body.x, o.z - body.z) < 3));
      if (e) { body.found = true; lure(w, body.x, body.z, 13); say(w, e, "down", 0); }
    }
  }
  // They've lost you, but not by much: somebody throws a light where you were.
  const { wits } = w;
  if (wits.flare && w.time > w.flareAt && !w.crew.some((e) => !e.dead && e.seen)) {
    const e = w.crew.find((o) => !o.dead && !(o.y > 1) && !(o.last?.[2] > 1) && o.state === "fight" && o.lost > 2.2 && o.last && hypot(o.last[0] - o.x, o.last[1] - o.z) < 24 && hypot(o.last[0] - o.x, o.last[1] - o.z) > 4);
    if (e) {
      const T = 1, [tx, tz] = e.last; w.flareAt = w.time + wits.flare;
      w.thrown.push({ light: true, x: e.x, y: 1.9, z: e.z, vx: (tx - e.x) / T, vz: (tz - e.z) / T, vy: FALLS / 2 - 1.8 }); say(w, e, "lamp", 0); w.events.push({ type: "throw", x: e.x, z: e.z });
      if (wits.push) for (const o of w.crew.filter((one) => !one.dead && !one.post && one.state === "fight").sort((a, b) => hypot(a.x - tx, a.z - tz) - hypot(b.x - tx, b.z - tz)).slice(0, 2)) Object.assign(o, { push: true, spot: null, way: [], wait: 0.9, aim: 0, last: [tx, tz], lost: 0 });
    }
  }
  if (w.pump) { pumping(w, i, dt); return; }
  if (w.search) { searching(w, i, dt); return; }
  if (w.sweep) { sweeping(w, dt); return; }
  if (w.mend) { mending(w, i, dt); return; }
  if (w.raise) { raising(w, i, dt); return; }
  // The lights are on, and everybody left is coming to see who did it.
  if (!w.power || w.back) return;
  while (w.wave[0]?.at <= w.time) {
    const one = w.wave.shift(); let [x, z] = w.job.ways[one.way]; if (hypot(x - w.x, z - w.z) < 15) [x, z] = w.job.ways.reduce((a, b) => (hypot(a[0] - w.x, a[1] - w.z) > hypot(b[0] - w.x, b[1] - w.z) ? a : b));
    w.crew.push({ ...person({ kind: one.kind, x: x + (w.random() - 0.5) * 1.4, z, part: 0 }), state: "fight", last: [w.x, w.z, floorOf(w)], wait: 0.1 }); w.events.push({ type: "come", x, z });
  }
  for (const e of w.crew) if (!e.dead && (e.state !== "fight" || e.lost > 3.5)) Object.assign(e, { state: "fight", last: [w.x + (w.random() - 0.5) * 4, w.z + (w.random() - 0.5) * 4, floorOf(w)], lost: 0 }, e.way.length ? {} : { spot: null, aim: 0, shots: 0 });
  while (w.out < w.job.back.length - 1 && w.z > w.job.back[w.out + 1].z + 1) { w.out++; w.events.push({ type: "reached" }); }
  if (w.z > w.job.home && w.state === "play") { w.back = w.time; w.state = "done"; w.events.push({ type: "dawn" }); for (const e of w.crew) if (!e.dead) e.state = "gone"; }
}
/** The line: finding where it's cut, mending it with your hands while whoever saw the sparks comes to look, and the switch once it's whole. */
function mending(w, i, dt) {
  const m = w.mend, left = m.breaks.filter((b) => !b.done);
  for (const b of left) if (!b.found && ((hypot(b.x - w.x, b.z - w.z) < 13 && clear(w.x, w.eye, w.z, b.x - 0.3, 2.4, b.z + 0.3)) || w.z < b.z - 9)) { b.found = true; b.passed = w.z < b.z - 9; }
  m.next = left.filter((b) => b.found).sort((a, b) => hypot(a.x - w.x, a.z - w.z) - hypot(b.x - w.x, b.z - w.z))[0] ?? null; // the nearest you know about
  m.at = left.find((b) => hypot(b.x - w.x, b.z - w.z) < 1.9) ?? null; m.busy = false;
  if (m.at) {
    const b = m.at; b.found = true; b.passed = false; w.use = b.full;
    if (!i.use || w.swap || w.reload) return void come(w); // what you've done of it stays done
    m.busy = true; b.full = min(1, b.full + dt / m.long);
    if (!b.called) { b.called = true; w.wave = [...w.wave, ...w.job.hunt[m.breaks.indexOf(b)].slice(0, m.come + m.breaks.indexOf(b)).map(([at, kind]) => ({ at: w.time + at, kind, to: [b.x, b.z] }))].sort((a, c) => a.at - c.at); }
    if ((m.spark -= dt) <= 0) { m.spark = 0.7 + w.random() * 0.7; m.sparkAt = w.time; w.events.push({ type: "spark", at: [b.x, 1.75, b.z + 0.16] }); hear(w, b.x, b.z, 9, false); }
    if (b.full >= 1) { b.done = true; b.doneAt = w.time; m.at = m.next = null; w.use = 0; w.events.push({ type: "mended", left: left.length - 1 }); }
  } else if (!left.length && w.atSwitch && i.use && !w.busy) {
    w.use += dt / 1.2;
    if (w.use >= 1) { w.back = w.time; w.state = "done"; w.events.push({ type: "power" }); for (const e of w.crew) if (!e.dead) e.state = "gone"; return; }
  } else w.use = max(0, w.use - dt * 2);
  come(w);
}
/** They start a way off among the trees, where you can't see them set out, and head for the pole and not for you. */
function come(w) {
  while (w.wave[0]?.at <= w.time) {
    const one = w.wave.shift(); let best = null, top = -1e9;
    for (let k = 0; k < 14; k++) {
      const a = w.random() * PI * 2, r = 17 + w.random() * 6, [x, z] = beside(clamp(one.to[0] + cos(a) * r, -27, 27), clamp(one.to[1] + sin(a) * r, -116, -5)), d = hypot(x - w.x, z - w.z), score = (clear(x, 1.5, z, w.x, w.eye, w.z) ? -20 : 0) + min(d, 22);
      if (free[cell(x, z)] && score > top) { top = score; best = [x, z]; }
    }
    if (!best) continue;
    const e = { ...person({ kind: one.kind, x: best[0], z: best[1], part: 0 }), state: "look", last: [one.to[0] + (w.random() - 0.5) * 3, one.to[1] + (w.random() - 0.5) * 3], wait: 0.2 };
    w.crew.push(e); say(w, e, "mend", 6); w.events.push({ type: "come", x: e.x, z: e.z });
  }
}
/** The searchlight: going across, stopping on you, looking for you once it's lost you, and going back to it. */
function sweeping(w, dt) {
  const s = w.sweep; if (!s.on) return;
  const y = w.eye - 0.45, off = offBeam(s, w.x, y, w.z), bare = clear(w.x, y, w.z, s.x, s.y, s.z), on = bare && off < s.half;
  let to = s.route[s.leg], pace = s.pace;
  if (s.got) {
    s.lost = on ? 0 : s.lost + dt;
    if (bare && off < s.half * 2.5) { to = [w.x, w.z]; pace = 11; } else to = s.at; // it stops where it last had you
    if (on && (s.call -= dt) <= 0) { s.call = 1.2; hear(w, w.x, w.z, s.far, true); }
    if (s.lost > s.keen) { s.got = false; s.held = 0; w.events.push({ type: "sweep" }); }
  } else {
    s.held = on ? s.held + dt : max(0, s.held - dt * 0.8);
    if (s.held > s.spare) {
      Object.assign(s, { got: true, lost: 0, call: 1.2 }); w.events.push({ type: "caught" }); hear(w, w.x, w.z, s.far, true);
      const e = nearest(w)[0]; if (e) say(w, e, "beam", 0);
    }
  }
  const [dx, dz] = [to[0] - s.at[0], to[1] - s.at[1]], d = hypot(dx, dz), go = min(d, pace * dt);
  if (d > 1e-6) { s.at[0] += (dx / d) * go; s.at[1] += (dz / d) * go; }
  if (!s.got && d < 0.2) s.leg = (s.leg + 1) % s.route.length;
  // Close, and getting closer.
  s.near = bare && !on && !s.got && off < s.half * 3.4 && off < (s.was ?? 9) - 1e-6; s.was = off; s.in = on;
}
const nearest = (w) => w.crew.filter((e) => !e.dead).sort((a, b) => hypot(a.x - w.x, a.z - w.z) - hypot(b.x - w.x, b.z - w.z));
/** It's dark out there now, and everybody knows whose doing that was. The nearest come for you, and the rest come to look. */
function blind(w) {
  const s = w.sweep; if (w.game) { Object.assign(s, { on: false, got: false, near: false, in: false }); w.events.push({ type: "blind" }); w.game.dark?.(w, w.me); return; }
  Object.assign(s, { on: false, got: false, near: false, in: false, held: 0 }); w.woken = [true, true, true]; w.events.push({ type: "blind" });
  nearest(w).forEach((e, n) => { if (e.state !== "fight") Object.assign(e, { state: n < s.all ? "fight" : "look", last: [w.x + (w.random() - 0.5) * 3, w.z + (w.random() - 0.5) * 3], way: [], there: false, lost: 0, spot: null, aim: 0, shots: 0, wait: 0.4 + n * 0.15 + w.random() * 0.4 }); });
  const e = nearest(w)[0]; if (e) say(w, e, "blind", 0);
}
/** The key: the book that says where it might be, the wardrobes, whoever comes looking once you've got it, the lock, and the switch behind it. */
function searching(w, i, dt) {
  const s = w.search, { rooms, book, lock, ways } = w.job, by = (at, far) => hypot(at.x - w.x, at.z - w.z) < far, room = rooms.find((r) => by(r, 1.35));
  s.byBook = !s.read && !s.got && by(book, 1.5);
  s.byRoom = room && !s.seen.includes(room.number) ? room : null;
  s.byKey = !s.got && room?.number === s.room && s.seen.includes(s.room);
  s.byLock = !s.open && by(lock, 1.5);
  if (i.take && s.byBook) { s.read = true; i.take = false; w.events.push({ type: "page" }); }
  else if (i.take && s.byKey) {
    s.got = true; i.take = false; w.bottles = BOTTLES; w.events.push({ type: "key" });
    w.wave = [...w.job.hunt, ...(w.wits.watch > 1 ? w.job.huntHard : [])].slice(0, w.wits.watch ? 9 : 2).map(([at, kind, way]) => ({ at: w.time + at, kind, way, to: [room.x, room.z] })).sort((a, b) => a.at - b.at);
  }
  const does = s.byRoom ? 0.9 : s.byLock && s.got ? 1.3 : s.open && w.atSwitch && !w.busy ? 1.2 : 0;
  if (!does || !i.use) w.use = max(0, w.use - dt * 2);
  else if ((w.use += dt / does) >= 1) {
    w.use = 0;
    if (s.byRoom) { s.seen.push(room.number); w.events.push({ type: "wardrobe" }); hear(w, w.x, w.z, 5, false); if (room.number !== s.room) { s.bare = room.number; s.bareAt = w.time; } }
    else if (s.byLock) { s.open = true; w.events.push({ type: "unlock" }); w.crew.push(...w.job.inside.filter((e) => (e.from ?? 0) <= w.wits.watch).map(person)); }
    else { w.back = w.time; w.state = "done"; w.events.push({ type: "power" }); for (const e of w.crew) if (!e.dead) e.state = "gone"; return; }
  }
  while (w.wave[0]?.at <= w.time) { // they don't know where you are, only which room it came from
    const one = w.wave.shift(), [x, z] = [0, 1, 2, 3].map((k) => ways[(one.way + k) % ways.length]).find(([a, b]) => hypot(a - w.x, b - w.z) > 12 && !clear(a, 1.5, b, w.x, w.eye, w.z)) ?? ways[one.way];
    const e = { ...person({ kind: one.kind, x, z, part: 0 }), state: "look", last: one.to, wait: 0.2 + w.random() * 0.4 }; w.crew.push(e); if (!s.told) { s.told = true; say(w, e, "key", 0); } w.events.push({ type: "come", x, z });
  }
}
const comers = (w) => [...w.job.come, ...(w.wits.watch > 1 ? w.job.comeHard : [])].filter((_, n) => w.wits.watch || n % 5 !== 2 && n % 5 !== 4).map(([at, kind, way, after]) => ({ at, kind, way, after })).sort((a, b) => a.at - b.at);
const SHUT = 2.4; // seconds they need at it
/** The pump: starting it, how far it's got, who comes to stop it, and the switch once it's ready. */
function pumping(w, i, dt) {
  const p = w.pump, ready = p.full >= 1;
  w.atPump = !p.on && !ready && hypot(p.at.x - w.x, p.at.z - w.z) < 1.5;
  if (w.atPump && i.use && (p.started || !w.busy)) {
    w.use += dt / (p.started ? 1.2 : 2);
    if (w.use >= 1) {
      w.use = 0; p.on = true; p.beat = 0; w.events.push({ type: "pump", first: !p.started });
      if (!p.started) { p.started = true; w.wave = comers(w); const e = w.crew.find((one) => !one.dead); if (e) say(w, e, "start", 0); }
    }
  } else if (ready && w.atSwitch && i.use) {
    w.use += dt / 1.2;
    if (w.use >= 1) { w.back = w.time; w.state = "done"; w.events.push({ type: "power" }); for (const e of w.crew) if (!e.dead) e.state = "gone"; return; }
  } else w.use = max(0, w.use - dt * 2);
  if (!p.started) return;
  // It builds while it runs, and leaks away again when it doesn't, but never past the last stretch that's lit.
  if (p.on) { if (!ready) p.full = min(1, p.full + dt / p.long); if ((p.beat -= dt) <= 0) { p.beat = 0.95 - p.full * 0.45; w.events.push({ type: "beat", x: -3, z: p.at.z }); } } else p.full = max(p.stage / 4, p.full - dt / p.long / 2);
  const stage = Math.floor(p.full * 4 + 1e-9);
  if (stage > p.stage) { p.stage = stage; w.events.push({ type: stage < 4 ? "stretch" : "ready", n: stage }); }
  while (w.wave[0]?.at <= p.full && w.crew.filter((e) => !e.dead && hypot(e.x - w.x, e.z - w.z) < 32).length < p.most) {
    const one = w.wave.shift(), way = (k) => w.job.ways[(one.way + k) % w.job.ways.length], [x, z] = [0, 1, 2, 3].map(way).find(([a, b]) => hypot(a - w.x, b - w.z) > 15) ?? way(0);
    w.crew.push({ ...person({ kind: one.kind, x: x + (w.random() - 0.5) * 1.6, z, part: 0 }), state: "fight", last: [w.x, w.z, floorOf(w)], wait: 0.1, wave: true, job: one.after ? "switch" : "cover", nerve: w.random() * 2, pull: 0 }); w.events.push({ type: "come", x, z });
  }
  // Whoever you slipped past on the way up comes as well, but not all at once.
  p.next = (p.next ?? 3) - dt;
  if (p.on && p.next <= 0 && w.crew.filter((e) => !e.dead && (e.wave || e.state === "fight")).length < p.most - 2) {
    const e = w.crew.filter((one) => !one.dead && !one.wave).sort((a, b) => a.z - b.z)[0]; p.next = 5;
    if (e) Object.assign(e, { wave: "old", job: "cover", nerve: 0, pull: 0 }, e.state === "fight" ? {} : { way: [], spot: null, aim: 0, shots: 0, state: "fight", last: [w.x, w.z, floorOf(w)], lost: 0 });
  }
  const mine = w.crew.filter((e) => e.wave && !e.dead);
  if (p.on && !ready && mine.length && !mine.some((e) => e.job === "switch")) mine[0].job = "switch";
  for (const e of mine) if (!e.pull && e.state !== "come" && (e.state !== "fight" || e.lost > 3.5)) Object.assign(e, { state: "fight", last: [w.x + (w.random() - 0.5) * 4, w.z + (w.random() - 0.5) * 4, floorOf(w)], lost: 0 }, e.way.length ? {} : { spot: null, aim: 0, shots: 0 });
  w.pulling = p.on && !ready ? mine.find((e) => e.pull > 0) ?? null : null;
  if (w.pulling?.pull >= SHUT) { p.on = false; w.pulling = null; w.events.push({ type: "stall", x: p.at.x, z: p.at.z }); }
  if (!p.on || ready) for (const e of mine) if (e.pull || e.state === "come") Object.assign(e, { pull: 0, state: "fight", last: [w.x, w.z, floorOf(w)], lost: 0, way: [], spot: null, aim: 0, shots: 0, wait: 0.3 });
}
/** Who comes for each stretch of the mast. */
const forStretch = (w, n) => [...w.job.come[n], ...(w.wits.watch > 1 ? w.job.comeHard[n] : [])].filter((_, k) => w.wits.watch || k % 3 !== 1).map(([at, kind, way, after]) => ({ at, kind, way, after })).sort((a, b) => a.at - b.at);
/** The mast: a switch on each landing, whoever's left coming for the cables while that stretch comes up, and the last switch at the top. */
function raising(w, i, dt) {
  const r = w.raise, { landings, feeds, ways } = w.job, here = landings[r.n], alive = (e) => !e.dead, fresh = { way: [], spot: null, aim: 0, shots: 0, lost: 0 };
  r.at = here && !r.on && abs(w.y - here.y) < 0.8 && hypot(here.x - w.x, here.z - w.z) < 1.15 ? here : null;
  if (r.at && i.use) { // even with them after you, since from up there you can't always see who it is
    w.use += dt;
    if (w.use >= 1) {
      w.use = 0; r.at = null; r.on = true; w.events.push({ type: "raise" });
      if (!r.tripped) { w.wave = forStretch(w, r.n).filter((one) => one.at >= r.full); if (!r.started) { r.started = true; w.woken = [true, true, true]; const e = nearest(w)[0]; if (e) say(w, e, "raise", 0); } }
      r.tripped = false;
    }
  } else if (!here && w.atSwitch && i.use) {
    w.use += dt / 1.4;
    if (w.use >= 1) { w.back = w.time; w.state = "done"; w.events.push({ type: "power" }); for (const e of w.crew) if (alive(e)) e.state = "gone"; return; }
  } else w.use = max(0, w.use - dt * 2);
  if (!r.started) return;
  if (r.on) {
    r.full = min(1, r.full + dt / r.long);
    if (r.full >= 1) { r.n++; r.on = false; r.full = 0; r.upAt.push(w.time); w.wave = []; w.events.push({ type: "stretch", n: r.n }); }
  }
  while (r.on && w.wave[0]?.at <= r.full && w.crew.filter((e) => alive(e) && hypot(e.x - w.x, e.z - w.z) < 34).length < r.most) {
    const one = w.wave.shift(), [x, z] = [0, 1, 2, 3, 4].map((k) => ways[(one.way + k) % ways.length]).find(([a, b]) => hypot(a - w.x, b - w.z) > 15) ?? ways[one.way];
    w.crew.push({ ...person({ kind: one.kind, x: x + (w.random() - 0.5) * 1.6, z, part: 0 }), state: "fight", last: [w.x, w.z, floorOf(w)], wait: 0.1, wave: true, job: one.after ? "switch" : "cover", nerve: 0, pull: 0 }); w.events.push({ type: "come", x, z });
  }
  // Whoever you slipped past on the way up comes as well, but not all at once.
  if ((r.next -= dt) <= 0 && r.on && w.crew.filter((e) => alive(e) && (e.wave || e.state === "fight")).length < r.most - 2) {
    const e = w.crew.filter((one) => alive(one) && !one.wave).sort((a, b) => a.z - b.z)[0]; r.next = 6;
    if (e) Object.assign(e, { wave: "old", job: "cover", nerve: 0, pull: 0 }, e.state === "fight" ? {} : { ...fresh, state: "fight", last: [w.x, w.z, floorOf(w)] });
  }
  const mine = w.crew.filter((e) => e.wave && alive(e)), after = mine.filter((e) => e.job === "switch");
  if (r.on && mine.length && !after.length) { mine[0].job = "switch"; after.push(mine[0]); }
  for (const e of after) e.feed ??= feeds.map((f, k) => [k, hypot(f.x - e.x, f.z - e.z) + (after.some((o) => o !== e && o.feed === k) ? 30 : 0)]).sort((a, b) => a[1] - b[1])[0][0];
  for (const e of mine) if (!e.pull && e.state !== "come" && (e.state !== "fight" || e.lost > 3.5)) Object.assign(e, { state: "fight", last: [w.x + (w.random() - 0.5) * 4, w.z + (w.random() - 0.5) * 4, floorOf(w)], lost: 0 }, e.way.length ? {} : { spot: null, aim: 0, shots: 0 });
  w.pulling = r.on ? after.filter((e) => e.pull > 0).sort((a, b) => b.pull - a.pull)[0] ?? null : null;
  r.feed = w.pulling?.feed ?? null;
  if (w.pulling?.pull >= r.yank) { r.on = false; r.tripped = true; r.full /= 2; w.events.push({ type: "stall", ...feeds[r.feed] }); w.pulling = null; r.feed = null; }
  if (!r.on) for (const e of after) if (e.pull || e.state === "come") Object.assign(e, fresh, { pull: 0, run: false, state: "fight", last: [w.x, w.z, floorOf(w)], wait: 0.3 });
}
/** Somebody at an upstairs window. They only look, shoot, and get back out of sight. */
function watch(w, e, k, could, dt, px, py, pz, d) {
  const out = e.x > 0 ? PI / 2 : -PI / 2, real = w.place.rooms, duck = real ? 1 : 0;
  if (real && could && hypot(w.x - e.x, w.z - e.z) < 7 && w.y > 1 && e.know >= 1) { e.post = false; e.state = "fight"; e.spot = null; return; } // you've come up the stairs
  if (e.state === "calm") { if (real) atWindow(w, e, 1, dt); e.tall += (1 - e.tall) * dt * 5; if (e.know <= 0.3) e.yaw = turn(out + sin(w.time * 0.45 + e.z) * 1.15); return; }
  if (e.lost > 9) { e.state = "calm"; e.know = 0; e.asked = false; e.aim = 0; e.shots = 0; return; }
  if (e.wait > 0) { if (real && e.state === "fight") atWindow(w, e, 0, dt); e.tall += ((e.state === "fight" ? duck : 1) - e.tall) * dt * 8; return; }
  if (real && !atWindow(w, e, 1, dt)) return;
  e.tall += (1 - e.tall) * dt * 7;
  if (e.shots > 0) { fire(w, e, k, d, px, py, pz, dt); return; }
  if (look(e, e.last[0] - e.x, e.last[1] - e.z, dt, 5) > 0.2 || e.tall < 0.85) return;
  e.aim += dt / w.hard.aim;
  if (could && e.know >= 1 && e.aim > k.aim + 0.25 && w.turnTaken <= 0) { e.shots = min(3, e.mag); e.gap = 0; e.first = true; w.turnTaken = w.wits.turn; }
}

/** One shot, or one pellet of one: where it goes, and who or what it hits. */
function trace(w, x, y, z, dx, dy, dz) {
  const wall = pierce(x, y, z, dx, dy, dz, 120), floor = dy < 0 ? -y / dy : 1e9;
  let far = min(wall?.t ?? 120, floor), who = null, head = false, lamp = null;
  const isFloor = far === floor;
  for (const e of w.crew) {
    if (e.dead || e.side === 0) continue; // yours go past your own
    const tall = tallOf(e), up = e.y ?? 0, sill = e.post && !w.place.upper;
    if (sill && e.tall < 0.4) continue; // back from the window
    const low = e.tall < -0.5; // along the ground, so there's more of them behind than under
    for (const [cy, r, top, back = 0] of low ? [[up + 0.42, 0.2, true], [up + 0.28, 0.24, false, 0.4], [up + 0.2, 0.22, false, 0.8]] : [[tall - 0.17, 0.19, true, -0.75 * (e.stoop ?? 0)], [tall - 0.55, 0.3, false, -0.35 * (e.stoop ?? 0)], [up + (tall - up) * 0.38, 0.25, false], ...(w.hours ? [[up + 0.24, 0.2, false]] : [])]) {
      if (sill && cy < up + 0.8) continue;
      const [mx, my, mz] = [e.x + sin(e.yaw) * back - x, cy - y, e.z + cos(e.yaw) * back - z], t = mx * dx + my * dy + mz * dz;
      if (t <= 0 || t > far) continue;
      if (hypot(mx - dx * t, my - dy * t, mz - dz * t) < r * (e.wide ?? 1)) { far = max(0, t - r * 0.5); who = e; head = top; }
    }
  }
  for (const l of w.sweep ? [...w.lamps, w.sweep] : w.lamps) {
    const [mx, my, mz] = [l.x - x, l.y - y, l.z - z], t = mx * dx + my * dy + mz * dz;
    if (l.on && t > 0 && t < far + 0.2 && hypot(mx - dx * t, my - dy * t, mz - dz * t) < (l === w.sweep ? l.r : 0.24)) { far = t; who = null; lamp = l; }
  }
  const normal = who || lamp ? null : isFloor ? [0, 1, 0] : wall ? [wall.nx, wall.ny, wall.nz] : null;
  return { at: [x + dx * far, y + dy * far, z + dz * far], far, normal, who, head, lamp, box: normal && !isFloor ? wall.box : null };
}
function shoot(w) {
  const g = gunOf(w), [x, y, z] = eyeOf(w), d = looking(w), loose = spread(w), right = [cos(w.yaw), 0, -sin(w.yaw)], struck = new Map(), marks = [], through = [];
  held(w).ammo--; w.gap = g.gap; w.fired++; w.flash = 1;
  for (let n = 0; n < (g.shots ?? 1); n++) {
    const a = w.random() * PI * 2, k = Math.sqrt(w.random()) * loose;
    let dx = d[0] + right[0] * cos(a) * k, dy = d[1] + sin(a) * k, dz = d[2] + right[2] * cos(a) * k;
    const long = hypot(dx, dy, dz); dx /= long; dy /= long; dz /= long;
    const t = trace(w, x, y, z, dx, dy, dz), wood = boards(w, [x, y, z], [dx, dy, dz], t.far); wood.push(...(w.game?.nicks?.(w, [x, y, z], [dx, dy, dz], t.far) ?? []));
    marks.push(Object.assign(t, landed(w, [x, y, z], t.at, t.normal, t.box)));
    through.push(...wood);
    if (t.lamp?.on && t.lamp === w.sweep) { w.events.push({ type: "lamp", at: t.at }); blind(w); }
    else if (t.lamp?.on) { t.lamp.on = false; w.events.push({ type: "lamp", at: t.at }); const e = w.crew.find((one) => !one.dead && hypot(one.x - t.lamp.x, one.z - t.lamp.z) < 16); if (e) say(w, e, "out", 0); }
    if (t.who) { const was = struck.get(t.who) ?? { much: 0, head: false, dx, dz }; const much = g.damage * (t.head ? g.head : 1) * clamp(1.35 - t.far / (g.far * 2.6), 0.3, 1) * (wood.length ? 0.65 : 1); was.much += much * (t.head ? 1 : w.game?.limb?.(w, t.who, t.at, much, [dx, dz]) ?? 1); was.head ||= t.head; struck.set(t.who, was); }
  }
  w.events.push({ type: "shot", gun: held(w).kind, quiet: held(w).fit.includes("quiet"), marks, through });
  if (struck.size) w.landed++;
  for (const [e, hit] of struck) {
    w.woken[e.part] = true; e.hp -= hit.much; e.hurt = 1; e.aim = 0; e.shots = 0; e.gap = max(e.gap, 0.3);
    if (e.hp <= 0) {
      e.dead = 1e-6; e.fall = [hit.dx, hit.dz]; w.downs++;
      w.events.push({ type: "down", e, head: hit.head });
      const pal = w.crew.find((one) => !one.dead && hypot(one.x - e.x, one.z - e.z) < 18); if (pal) say(w, pal, "down", 1);
    } else w.events.push({ type: "hit", e });
    w.game?.struck?.(w, e);
  }
  // The kick: up, a little to one side, and more of it the longer you hold on.
  const firm = 1 - 0.42 * w.aim - (w.crouch ? 0.14 : 0);
  w.kick += g.up * (1 + w.bloom * 0.6) * firm; w.twist += (w.random() - 0.46) * g.up * 0.6 * firm; w.bloom = min(1, w.bloom + g.grow);
  hear(w, x, z, g.loud, true);
}
/** How wide a shot can go, in radians or near enough. */
export const spread = (w) => { const g = gunOf(w); return (1 - w.aim) * (g.hip + min(0.03, hypot(w.vx, w.vz) * 0.005) + w.bloom * 0.024 + (w.ground ? 0 : 0.04)) + w.aim * (g.aimed + w.bloom * 0.0045 + (w.ground ? 0 : 0.02)); };
export const tallOf = (e) => (e.y ?? 0) + 1.1 + 0.66 * e.tall;

/** When you're aiming next to an edge you lean out past it, and from low down you come up just enough to see over. */
function peek(w) {
  const [fx, fz] = [-sin(w.yaw), -cos(w.yaw)], [rx, rz] = [cos(w.yaw), -sin(w.yaw)], y = w.y + (w.crouch ? EYE.crouch : EYE.stand);
  const shut = (off, at) => { const hit = cast(w.x + rx * off, at, w.z + rz * off, fx, 0, fz, 1.5); return hit ? hit.box : null; };
  const wall = shut(0, y) ?? shut(0.16, y) ?? shut(-0.16, y);
  if (!wall) return { lean: 0, up: 0 };
  const over = wall.y1 + 0.2 - w.y;
  if (over <= EYE.stand + 0.02 && !shut(0, w.y + over)) return { lean: 0, up: max(over, EYE.crouch) };
  const room = (s) => !cast(w.x, y, w.z, rx * s, 0, rz * s, 0.8) && !shut(s * 0.64, y) && !shut(s * 0.52, y);
  return { lean: (w.lean < -0.1 ? [-1, 1] : [1, -1]).find(room) ?? 0, up: 0 };
}
/** Rounds into a gun, out of your pocket if you're counting them. */
const load = (gun, many) => { const n = min(many, gun.spare ?? many); gun.ammo += n; if (gun.spare !== undefined) gun.spare -= n; };
const change = (w, slot) => { if (slot === w.to || (slot === w.slot && !w.swap)) return; w.to = slot; if (!w.swap) w.swap = 0.42; w.reload = 0; w.events.push({ type: "swap" }); };

/** One step. `i`: { mx, my, dyaw, dpitch, fire, aim, run, use } while they're held, and { tap, jump, crouch, reload, torch, swap, slot, take, throw } for one press. */
export function step(w, i, dt) {
  const { STARTS, SWITCH } = w.place;
  hang(w);
  w.time += dt;
  if (w.state === "down") { w.downFor += dt; if (w.morning) night(w, dt); w.game?.down?.(w, dt); return; }
  ringing(w, dt);
  w.yaw = turn(w.yaw + i.dyaw); w.pitch = clamp(w.pitch + i.dpitch, -1.35, 1.35);
  if (i.crouch) w.crouch = !w.crouch;
  if (i.torch) { w.torch = !w.torch; w.torched = true; w.events.push({ type: "torch" }); }
  if (i.tap) w.want = 0.4; // a press counts even if the gun needs a moment to come up
  if (i.jump) w.hop = 0.14;
  const going = hypot(i.mx, i.my) > 0.1, running = i.run && i.my > 0.3 && !i.aim && !i.fire && w.want <= 0 && going;
  if (running && w.crouch) w.crouch = false;
  w.run += ((running && w.ground ? 1 : 0) - w.run) * (1 - exp(-dt * 11));
  const ready = w.run < 0.35 && !w.reload && !w.swap;
  w.aim = clamp(w.aim + (i.aim && ready ? dt / (gunOf(w).raise ?? 0.15) : -dt / 0.12));
  const pace = running ? PACE.run : w.crouch ? PACE.crouch : PACE.walk + (PACE.aim - PACE.walk) * w.aim;
  const n = max(1, hypot(i.mx, i.my)), s = sin(w.yaw), c = cos(w.yaw), ax = (i.mx * c - i.my * s) / n, az = (-i.mx * s - i.my * c) / n;
  const grip = 1 - exp(-dt * (w.ground ? (going ? 13 : 17) : 3));
  w.vx += (ax * pace - w.vx) * grip; w.vz += (az * pace - w.vz) * grip;
  const was = [w.x, w.z];
  w.x += w.vx * dt; w.z += w.vz * dt;
  if (going) shove(w, w, R + 0.08, running);
  for (const e of w.crew) if (!e.dead && !(e.post && !w.place.upper) && e.state !== "gone" && abs(w.y - (e.y ?? 0)) < 1.2) { const [ox, oz] = [w.x - e.x, w.z - e.z], q = hypot(ox, oz); if (q < 0.62 && q > 1e-4) { const o = e.side === 0 ? e : w, k = (o === e ? -1 : 1) * (0.62 - q) / q; o.x += ox * k; o.z += oz * k; if (o === e) settle(e, dt); } } // anybody with you gets out of your way
  push(w, R, w.y);
  const moved = hypot(w.x - was[0], w.z - was[1]), before = w.stride;
  // Up and down.
  w.hop -= dt; w.air = w.ground ? 0 : w.air + dt;
  if (w.hop > 0 && w.air < 0.09 && w.vy <= 0) { w.vy = SPRING; w.ground = false; w.air = 1; w.hop = 0; w.crouch = false; w.events.push({ type: "jump" }); }
  const floor = ground(w.x, w.z, w.y);
  if (w.ground && floor < w.y - 0.05) w.ground = false;
  if (w.ground) w.y += (floor - w.y) * (1 - exp(-dt * 18));
  else {
    w.vy -= FALL * dt; w.y += w.vy * dt;
    if (w.vy > 0) { const lid = boxes.find((b) => b.y0 > w.y + 1 && b.y0 < w.y + 1.78 && w.x > b.x0 - 0.2 && w.x < b.x1 + 0.2 && w.z > b.z0 - 0.2 && w.z < b.z1 + 0.2); if (lid) { w.vy = 0; w.y = lid.y0 - 1.78; } }
    if (w.vy <= 0 && w.y <= floor) { w.thud = min(1, -w.vy / 9); w.y = floor; w.vy = 0; w.ground = true; w.events.push({ type: "land", hard: w.thud }); if (w.thud > 0.5) hear(w, w.x, w.z, 9, false); }
  }
  w.thud = max(0, (w.thud ?? 0) - dt * 4);
  if (w.ground) w.stride += moved / (w.run > 0.5 ? 2.3 : 1.55);
  if (Math.floor(w.stride) > Math.floor(before)) { const loud = w.run > 0.5 ? 13 : w.crouch ? 0 : 5; w.events.push({ type: "step", loud }); if (loud) hear(w, w.x, w.z, loud, false); }
  const out = i.aim && ready && w.ground ? peek(w) : { lean: 0, up: 0 };
  w.tall += ((out.up || (w.crouch ? EYE.crouch : EYE.stand)) - w.tall) * (1 - exp(-dt * 12)); w.eye = w.y + w.tall;
  w.lean += (out.lean - w.lean) * (1 - exp(-dt * 11));
  // The gun.
  const g = gunOf(w), mine = held(w);
  w.gap -= dt; w.want -= dt; w.flash = max(0, w.flash - dt * 9); w.bloom = max(0, w.bloom - dt * 2.6);
  const calmer = exp(-dt * (i.fire && mine.ammo && !g.slow && !g.shots ? 4 : 9)); w.kick *= calmer; w.twist *= calmer;
  if (i.swap) change(w, 1 - w.to); if (i.slot !== undefined) change(w, i.slot);
  if (w.swap) { const had = w.swap; w.swap = max(0, w.swap - dt); if (had > 0.24 && w.swap <= 0.24) { w.slot = w.to; w.gap = 0; w.bloom = 0; } if (!w.swap) w.to = w.slot; }
  if (w.reload) {
    if (g.shell && mine.ammo && (w.want > 0 || i.fire)) w.reload = 0; // stop filling it and shoot
    else {
      w.reload -= dt;
      if (w.reload <= 0) {
        w.reload = 0;
        if (g.shell) { load(mine, 1); w.events.push({ type: "shell" }); if (mine.ammo < g.mag && mine.spare !== 0) w.reload = w.long = g.shell; } else { load(mine, g.mag - mine.ammo); w.events.push({ type: "loaded" }); }
      }
    }
  } else if (!w.swap && mine.spare !== 0 && ((i.reload && mine.ammo < g.mag) || (!mine.ammo && w.gap < -0.12))) { w.reload = w.long = g.shell ?? (mine.ammo ? g.reload : g.empty); if (!g.shell) w.events.push({ type: "reload", long: w.long }); }
  const go = w.want > 0 || (i.fire && (!g.slow || w.gap < g.gap - g.slow));
  if (go && w.gap <= 0 && w.run < 0.3 && !w.reload && !w.swap && mine.ammo > 0) { w.want = 0; shoot(w); }
  if (w.job) { tricks(w, i, dt); if (w.state !== "play") return; }
  if (w.game) { w.game.step(w, i, dt); if (w.state !== "play") return; }
  // Something better on a counter.
  w.near = w.loose.find((l) => hypot(l.x - w.x, l.z - w.z) < 2 && (!w.place.upper || l.y - w.y < 2 && l.y > w.y)) ?? null;
  if (i.take && w.near && !w.swap) { const l = w.near, had = { ...mine }; Object.assign(mine, { kind: l.kind, fit: l.fit, ammo: l.ammo, spare: l.spare }); Object.assign(l, had); w.reload = 0; w.swap = 0.24; w.gap = 0; w.events.push({ type: "take" }); }
  // You.
  if (w.time - w.hurtAt > (w.wits?.mend ?? w.game?.mend ?? 3.6)) w.hp = min(100, w.hp + dt * 34);
  w.hits = w.hits.filter((h) => w.time - h.at < 2.4);
  const [ex, ey, ez] = eyeOf(w);
  w.shine = lightAt(w, w.x, w.eye - 0.4, w.z);
  const beam = w.crew.some((e) => e.kind === "lamp" && !e.dead && e.side !== 0 && (e.seen && hypot(e.x - w.x, e.z - w.z) < 24 || caught(w, e, ex, ey, ez)));
  const lit = clamp(w.shine + (w.torch ? 0.45 : 0) + (beam ? 0.5 : 0) + w.bloom * 0.9);
  w.lit += (lit - w.lit) * (1 - exp(-dt * 7));
  if (w.game) return;
  w.turnTaken -= dt;
  squad(w, dt); for (const e of w.crew) crew(w, e, dt, ex, ey, ez);
  // Getting on: doorways, and the switch.
  for (let k = STARTS.length - 1; k > w.from; k--) if (w.z < STARTS[k].z - 1) { w.from = k; w.events.push({ type: "reached" }); break; }
  w.atSwitch = !w.back && hypot(w.x - SWITCH.x, w.z - SWITCH.z) < 1.9 && (SWITCH.y < 3 || w.y > SWITCH.y - 2); // not from the floor below
  if (w.morning) { night(w, dt, i); return; }
  w.busy = w.crew.some((e) => !e.dead && e.state === "fight" && hypot(e.x - w.x, e.z - w.z) < 40); // not while you're being shot at
  if (w.fuse?.got && w.atSwitch && !w.power && i.use && !w.busy) {
    w.use += dt / 1.6;
    if (w.use >= 1) {
      w.use = 0; w.power = w.time; w.woken = [true, true, true]; w.events.push({ type: "power" });
      w.wave = [...w.job.last, ...(w.wits.watch > 1 ? w.job.lastHard : [])].filter((_, n) => w.wits.watch || n % 2 === 0).map(([at, kind, way]) => ({ at: w.time + at, kind, way })).sort((a, b) => a.at - b.at);
    }
  } else if ((!w.job || w.sweep) && w.atSwitch && i.use && !w.busy) { w.use += dt / 1.2; if (w.use >= 1) { w.back = w.time; w.state = "done"; w.events.push({ type: "power" }); for (const e of w.crew) if (!e.dead) e.state = "gone"; } } else if (!w.pump && !w.search && !w.mend && !w.raise) w.use = max(0, w.use - dt * 2);
}
/** Where there are no lamps, a torch shows you up to all of them as soon as it's on you. */
function caught(w, e, x, y, z) {
  if (w.place.LAMPS.length) return false;
  const [dx, dz] = [w.x - e.x, w.z - e.z];
  return hypot(dx, dz) < 22 && abs(turn(atan2(-dx, -dz) - e.yaw)) < 0.33 && clear(e.x, 1.4, e.z, x, y, z);
}
export function hurt(w, e, much) {
  if (w.state !== "play") return;
  w.hp -= much; w.hurtAt = w.time; w.hits.push({ at: w.time, x: e.x, z: e.z });
  w.events.push({ type: "hurt" });
  if (w.hp <= 0) { w.hp = 0; w.state = "down"; w.downFor = 0; w.events.push({ type: "over" }); }
}
/** You, on your feet at `at` with nothing the matter. */
export const stand = (w, at) => Object.assign(w, { x: at.x, z: at.z, y: 0, vy: 0, ground: true, tall: EYE.stand, eye: EYE.stand, lean: 0, yaw: at.yaw, pitch: 0, vx: 0, vz: 0, hp: 100, state: "play", reload: 0, swap: 0, to: w.slot, want: 0, crouch: false, kick: 0, twist: 0, bloom: 0, flash: 0, torch: false, hits: [], use: 0 });
/** Up again in the last doorway that's safe. Whoever's down stays down, and the rest go back to what they were doing. */
export function again(w) {
  if (w.game) { w.game.again(w); return; }
  const { STARTS } = w.place;
  if (w.pump) { // it's stopped again, but what's lit stays lit, and they come again from there
    const p = w.pump; w.crew = w.crew.filter((e) => e.dead || e.wave !== true); Object.assign(p, { on: false, full: p.stage / 4 }); w.pulling = null;
    if (p.started) w.wave = comers(w).filter((one) => one.at > p.full);
  }
  if (w.raise) { // and so does every stretch of the mast that's up
    const r = w.raise; w.crew = w.crew.filter((e) => e.dead || e.wave !== true); w.wave = []; w.pulling = null; Object.assign(r, { on: false, tripped: false, full: r.full / 2, at: null, feed: null, next: 3 }); // and half of the one you were on
  }
  if (w.mend) { w.wave = []; w.mend.at = null; } // what's mended stays mended
  if (w.sweep) Object.assign(w.sweep, { got: false, held: 0, lost: 0, near: false }); // if you shot it out, it stays out
  w.crew = w.crew.map((e) => (e.dead ? e : person({ kind: e.kind, x: e.home[0], z: e.home[1], to: e.to, part: e.part, face: e.face, y: e.post ? e.y : undefined })));
  const leaving = Boolean(w.job && w.power), doors = leaving ? w.job.back : STARTS;
  let k = leaving ? w.out : w.from;
  while (k > 0 && w.crew.some((e) => !e.dead && hypot(e.x - doors[k].x, e.z - doors[k].z) < (w.place.clearOf ?? 14))) k--;
  const at = doors[k];
  for (const g of w.guns) g.ammo = fitted(g.kind, g.fit).mag;
  stand(w, at);
  if (w.raise?.n) { const { x, y, z } = w.job.landings[w.raise.n - 1]; Object.assign(w, { x, y, z, eye: y + EYE.stand, yaw: 0 }); } // on the last landing you lit
  Object.assign(w, { says: [], woken: [true, leaving, leaving], bottles: BOTTLES, thrown: [], flares: [], hush: 0 });
}
/** Whether one of their own is in the way. */
const across = (w, e) => {
  const [dx, dz] = [e.last[0] - e.x, e.last[1] - e.z], d = hypot(dx, dz) || 1;
  return !e.post && w.crew.some((o) => { if (o === e || o.dead || o.post || abs((o.y ?? 0) - (e.y ?? 0)) > 1.2) return false; const t = ((o.x - e.x) * dx + (o.z - e.z) * dz) / d; return t > 0.2 && t < d && abs((o.x - e.x) * dz - (o.z - e.z) * dx) / d < 0.5; });
};

export function walk(w, e, pace, dt, face = true) {
  const to = e.way[0];
  if (!to) return false;
  const [dx, dz] = [to[0] - e.x, to[1] - e.z], d = hypot(dx, dz);
  if (d < 0.22) { e.way.shift(); return e.way.length > 0; }
  const s = min(d, pace * dt);
  shove(w, e, 0.75, pace > 3);
  e.x += (dx / d) * s; e.z += (dz / d) * s; e.stride += s / 1.5; e.moving = pace;
  for (const o of w.crew) if (o !== e && !o.dead && !o.post && abs((o.y ?? 0) - (e.y ?? 0)) < 1.2) { const [ox, oz] = [e.x - o.x, e.z - o.z], q = hypot(ox, oz), room = here.ramp && e.y > 0.1 ? 0.3 : 0.7; if (q < room && q > 0.01) { e.x += (ox / q) * (room - q) * 0.5; e.z += (oz / q) * (room - q) * 0.5; } } // two can squeeze by on the stairs
  settle(e, dt);
  if (face) look(e, dx, dz, dt, 9);
  return true;
}
/** Out of whatever they've walked into, and up or down to whatever's under them. */
export function settle(e, dt) {
  if (!here.upper) { push(e, 0.28); return; }
  const y = e.y ?? 0; push(e, 0.28, y); const to = ground(e.x, e.z, y); e.y = to || y > 0.01 ? y + (to - y) * min(1, dt * 16) : 0;
}
export const look = (e, dx, dz, dt, quick) => { const want = atan2(-dx, -dz), off = turn(want - e.yaw); e.yaw += clamp(off, -quick * dt, quick * dt); return abs(off); };
/** Somewhere to stand that you can't shoot, with somewhere to shoot from by standing up or stepping out. */
export function hide(w, e) {
  const k = e.k ?? KINDS[e.kind], [px, pz, high = 0] = e.last, py = 1.5 + high;
  let best = null, top = -1e9, tried = 0;
  const spots = COVER.map((c) => [c, hypot(c[0] - e.x, c[1] - e.z), hypot(c[0] - px, c[1] - pz)]).filter(([, d, far]) => d < 17 && far > k.near && far < k.far + 4);
  for (let t = 0; t < 46 && spots.length; t++) {
    const [[x, z], d, far] = spots[Math.floor(w.random() * spots.length)];
    if (w.crew.some((o) => o !== e && !o.dead && hypot((o.spot?.x ?? o.x) - x, (o.spot?.z ?? o.z) - z) < 1.6)) continue;
    if (clear(x, 0.85, z, px, py, pz)) continue;
    tried++;
    let out = clear(x, 1.6, z, px, py, pz) ? [x, z] : null;
    if (!out) for (const [i, j] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]]) if (free[cell(x + i, z + j)] && clear(x + i, 1.6, z + j, px, py, pz)) { out = [x + i, z + j]; break; }
    if (!out) continue;
    const score = -d * 1 - abs(far - (k.near + k.far) / 2) * 0.5 + (z < pz ? 3 : 0) + w.random() * 4;
    if (score > top) { top = score; best = { x, z, out, low: out[0] === x && out[1] === z }; }
  }
  return best;
}
function crew(w, e, dt, px, py, pz) {
  if (e.dead) { e.dead = min(1, e.dead + dt / 0.55); return; }
  const k = e.fled === true ? SHAKEN : KINDS[e.push ? "rush" : e.kind], [dx, dz] = [w.x - e.x, w.z - e.z], d = hypot(dx, dz);
  e.moving = 0; e.flash = max(0, e.flash - dt * 7); e.hurt = max(0, e.hurt - dt * 3.2); e.gap -= dt; e.wait -= dt;
  if (e.state === "gone" || (w.state !== "play" && !w.morning)) { e.tall += (1 - e.tall) * dt * 5; return; }
  // Seeing. In the dark they have to be close; once they know you're about, they look harder.
  const top = tallOf(e) - 0.15, front = abs(turn(atan2(-dx, -dz) - e.yaw)), sharp = e.state === "calm" ? 1 : 1.5;
  const reach = (4.5 + w.lit * 32) * sharp * (w.crouch ? 0.8 : 1);
  const could = w.state === "play" && d < reach && (front < 1.15 || (d < 1.6 && !(w.job && w.crouch))) && (d < 14 || !minding(w, e)) && (clear(e.x, top, e.z, px, py, pz) || clear(e.x, top, e.z, w.x, w.eye - 0.45, w.z));
  e.seen = could;
  if (could) {
    e.know += dt * (0.5 + 2.4 * clamp(1 - d / reach) + (d < 5 ? 1.6 : 0)) * (e.state === "calm" ? 0.85 : 3) * (w.job && w.crouch && e.state !== "fight" && d > 3 ? w.wits.wary : 1);
    if (e.state === "calm" && e.know > 0.3) { e.last = [w.x, w.z, floorOf(w)]; look(e, dx, dz, dt, 3); if (e.know > 0.34 && !e.asked) { e.asked = true; say(w, e, "what", 0.5); } }
    if (e.know >= 1) {
      e.know = 1; e.last = [w.x, w.z, floorOf(w)]; e.lost = 0;
      if (e.state !== "fight") {
        e.state = "fight"; e.way = []; e.spot = null; e.wait = 0.25 + w.random() * 0.35;
        say(w, e, e.kind === "steady" ? "see" : e.kind, 0.8);
        for (const o of w.crew) if (!o.dead && o !== e && o.state !== "fight" && !minding(w, o) && hypot(o.x - e.x, o.z - e.z) < 15) { o.state = "fight"; o.last = [...e.last]; o.wait = 0.5 + w.random() * 0.9; o.way = []; }
      }
    }
  } else { e.know = max(0, e.know - dt * 0.3); e.lost += dt; }

  if (e.post) { watch(w, e, k, could, dt, px, py, pz, d); return; }
  if (e.state === "calm") {
    e.tall += (1 - e.tall) * dt * 6;
    if (e.know > 0.3) return;
    if (e.to && e.wait <= 0) {
      if (!e.way.length) { const back = hypot(e.x - e.to[0], e.z - e.to[1]) < 1, [x, z] = back ? e.home : e.to; e.way = path(e.x, e.z, x, z, null, e.y); e.wait = 1.6 + w.random() * 1.6; } else walk(w, e, 1.35, dt);
    } else if (!e.to) { if (!e.turnAt || w.time > e.turnAt) { e.turnAt = w.time + 2.5 + w.random() * 3; e.want = (e.face ?? PI) + (w.random() - 0.5) * (e.face === undefined ? 2.4 : 1.2); } e.yaw += clamp(turn(e.want - e.yaw), -1.3 * dt, 1.3 * dt); }
    return;
  }
  if (e.state === "look") {
    e.tall += (1 - e.tall) * dt * 6;
    if (e.wait > 0) { look(e, e.last[0] - e.x, e.last[1] - e.z, dt, 4); return; }
    if (!e.way.length && !e.there) { e.way = way(e, e.last); e.there = true; }
    if (walk(w, e, e.met ? 2.6 : 2, dt)) { if (w.place.rooms) e.lost = min(e.lost, 5); return; }
    if (e.lost > 7.5 && (e.turns = lookOn(w, e))) { e.last = e.turns; e.way = way(e, e.last); e.lost = 4; return; }
    e.yaw += sin(w.time * 1.4 + e.home[0]) * dt * 1.5;
    if (e.lost > 9) { e.state = "calm"; e.there = false; e.asked = false; e.met = false; e.asks = 0; e.know = 0; e.way = way(e, e.home); e.wait = 0; e.to ??= null; }
    return;
  }
  if ((w.morning || (e.wave && e.job === "switch" && (w.raise ? w.raise.on : w.pump.on && w.pump.full < 1))) && press(w, e, k, d, could, dt, px, py, pz)) return;
  if (w.place.rooms && e.state === "fight" && (running(w, e, k, dt) || going(w, e, k, could, dt))) return;
  // Fighting.
  if (e.lost > 6 && e.state === "fight") {
    say(w, e, "lost", 4); e.state = "look"; e.met = true; e.asks = 0; e.way = []; e.there = false; e.spot = null; e.wait = 0.4 + w.random(); e.aim = 0; e.shots = 0;
    return;
  }
  if (e.wait > 0 && !e.way.length) { look(e, e.last[0] - e.x, e.last[1] - e.z, dt, 7); if (e.spot?.low) e.tall += (0 - e.tall) * dt * 9; if (e.spot && !e.aim) return; }
  if (e.wait > 0 && !e.spot && !e.way.length) return;
  if (e.shots > 0) { fire(w, e, k, d, px, py, pz, dt); return; }
  if (!e.spot) {
    e.aim = 0;
    if (e.kind === "round" && !e.been && !e.fled) { // round by whichever way you aren't looking
      e.been = true;
      const side = e.last[0] > 0 ? -1 : 1, to = near(clamp(e.last[0] + side * 5, -here.flank.x, here.flank.x), min(here.flank.z, e.last[1] + 7));
      e.way = path(e.x, e.z, cx(to), cz(to), open(e.last), e.y);
      e.spot = { x: cx(to), z: cz(to), out: [cx(to), cz(to)], low: false, open: true };
    } else if ((e.kind === "rush" || e.push) && e.fled !== true) {
      const a = atan2(e.x - e.last[0], e.z - e.last[1]) + (w.random() - 0.5) * 1.5, r = 3.5 + w.random() * 2.5, to = near(e.last[0] + sin(a) * r, e.last[1] + cos(a) * r, e.last[2]);
      e.way = path(e.x, e.z, cx(to), cz(to), null, e.y, cy(to)); e.spot = { x: cx(to), z: cz(to), out: [cx(to), cz(to)], low: false, open: true };
    } else {
      e.spot = hide(w, e) ?? { x: e.x, z: e.z, out: [e.x, e.z], low: false, open: true, same: true };
      e.way = e.spot.same ? [] : path(e.x, e.z, e.spot.x, e.spot.z, null, e.y);
    }
    e.wait = 0;
  }
  if (e.way.length) {
    e.tall += (1 - e.tall) * dt * 8;
    // Caught in the open with you right there: stop and shoot.
    if (could && e.know >= 1 && e.gap <= 0 && (d < 7 || e.spot?.open) && d < 13 && w.turnTaken <= 0) { e.way = []; e.spot = { x: e.x, z: e.z, out: [e.x, e.z], low: false, open: true }; }
    else {
      walk(w, e, k.pace, dt, !could); e.wait = 0.2 + w.random() * 0.4;
      // On the run they shoot from the hip, which is more to keep your head down than anything.
      if (could && e.know >= 1) { look(e, dx, dz, dt, 8); e.snap = (e.snap ?? 0.45 + w.random() * 0.4) - dt; if (e.snap <= 0 && e.mag > 3 && w.turnTaken <= 0 && !across(w, e)) { e.snap = 0.2 + w.random() * 0.5; e.shots = 1; e.gap = 0; e.first = e.first ?? true; fire(w, e, { ...k, hit: k.hit * 0.5 }, d, px, py, pz, dt); } }
      return;
    }
  }
  // Up, or out from behind it, then a moment to aim, which is your moment too.
  const [ox, oz] = e.spot.out, off = hypot(ox - e.x, oz - e.z);
  if (e.wait <= 0) {
    if (off > 0.12) { const s = min(off, 2.6 * dt); e.x += ((ox - e.x) / off) * s; e.z += ((oz - e.z) / off) * s; e.moving = 2; settle(e, dt); }
    e.tall += (1 - e.tall) * dt * 8;
    const turned = look(e, e.last[0] - e.x, e.last[1] - e.z, dt, 6);
    if (e.tall > 0.85 && off < 0.2 && turned < 0.2) {
      e.aim += dt / w.hard.aim;
      if (e.aim > k.aim && across(w, e)) { e.aim = 0; e.wait = 0.2; if (w.random() < 0.6) e.spot = null; }
      else if (could && e.know >= 1 && e.aim > k.aim && e.gap <= 0 && w.turnTaken <= 0) { e.shots = min(k.burst, e.mag); e.gap = 0; e.first = true; w.turnTaken = w.wits?.turn ?? 0.24; }
      else if (!could && e.aim > k.aim + 1.5) { e.aim = 0; rest(w, e, k); if (w.random() < 0.55) e.spot = null; }
    }
  }
}
/** The way there, from whichever floor to whichever. */
export const way = (e, [x, z, y = 0]) => path(e.x, e.z, x, z, null, e.y ?? 0, y);
/** Ground you could see them cross, worth going round. */
export function open([px, pz]) {
  const known = new Map();
  return (x, z) => {
    const at = Math.round(x) * 1000 + Math.round(z);
    if (!known.has(at)) known.set(at, clear(x, 1.5, z, px, 1.5, pz) ? 3 : 0);
    return known.get(at);
  };
}
function rest(w, e, k) {
  e.wait = k.rest[0] + w.random() * (k.rest[1] - k.rest[0]);
  if (e.mag <= 0) { e.mag = 18; e.wait += 1.3; say(w, e, "load", 1); }
  if (e.spot && !e.spot.low && !e.spot.open) { e.way = [[e.spot.x, e.spot.z]]; }
  if (e.spot?.open || w.random() < 0.3) e.spot = null;
}
function fire(w, e, k, d, px, py, pz, dt) {
  look(e, e.last[0] - e.x, e.last[1] - e.z, dt, 5);
  if (e.gap > 0) return;
  if (across(w, e)) { e.shots = 0; if (!e.way.length) { e.aim = 0; rest(w, e, k); } return; }
  e.gap = k.gap; e.shots--; e.mag--; e.flash = 1;
  const y = tallOf(e) - 0.35, [ax, az] = e.last, way = open0(e.x, y, e.z, px, py - 0.1, pz) || open0(e.x, y, e.z, w.x, w.eye - 0.5, w.z);
  const moving = hypot(w.vx, w.vz), odds = k.hit * clamp(1.15 - d / 42, 0.25, 1) * (moving > 5 ? 0.45 : moving > 1.5 ? 0.72 : 1) * (w.crouch ? 0.8 : 1) * (0.5 + 0.5 * clamp(w.lit * 1.6)) * (w.time - w.hurtAt < 0.25 ? 0.4 : 1);
  const hit = way && e.know >= 1 && !e.first && hypot(ax - w.x, az - w.z) < 1.6 && w.random() < odds; // the first one always goes by you
  e.first = false;
  const wide = hit ? 0 : 0.35 + w.random() * 0.7, a = w.random() * PI * 2;
  const [tx, ty, tz] = hit ? [px, py - 0.25, pz] : [ax + cos(a) * wide, w.eye - 0.1 + sin(a) * wide * 0.6, az + sin(a) * wide];
  let [dx, dy, dz] = [tx - e.x, ty - y, tz - e.z]; const n = hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
  const wall = pierce(e.x, y, e.z, dx, dy, dz, 90), floor = dy < 0 ? -y / dy : 1e9, far = hit ? n : min(wall?.t ?? 90, floor);
  const at = [e.x + dx * far, y + dy * far, e.z + dz * far], normal = hit ? null : far === floor ? [0, 1, 0] : wall ? [wall.nx, wall.ny, wall.nz] : null;
  const wood = boards(w, [e.x, y, e.z], [dx, dy, dz], far); w.events.push({ type: "theirs", e, hit, through: wood, from: [e.x + dx * 0.6, y, e.z + dz * 0.6], at, normal, ...landed(w, [e.x, y, e.z], at, normal, far === floor ? null : wall?.box), past: way && !hit });
  if (hit) hurt(w, e, 15 * w.hard.hit);
  if (e.shots <= 0 && !e.way.length) { e.aim = 0; rest(w, e, k); }
}

// Until Morning. The power's on and they want it off. You have the yard, from midnight until six.
export const HOUR = 55, NIGHT = HOUR * 6, DARK = 45, PULL = 3; // seconds: an hour, the night, how long it can be off, how long they need at the switch
const COME = [["steady", "rush", "steady"], ["lamp", "rush", "steady", "rush"], ["steady", "round", "rush", "steady", "rush"], ["rush", "lamp", "round", "rush", "steady", "steady"], ["steady", "rush", "round", "rush", "steady", "rush", "round"], ["rush", "lamp", "steady", "round", "rush", "rush", "steady", "round"]];
const WAYS = [[-3, -1.6], [3, -1.6], [-14.6, -49], [14.6, -41]]; // the bottom of the street, and the back doors of two shops
const RISE = [[-13, -76.9], [13, -76.9], [-13, -63.4], [13, -63.4], [5, -76.8], [-5, -76.8]];
export function createMorning({ random = Math.random, hard = "fair", kit } = {}) {
  const w = createNight({ random, hard, kit }), due = [];
  COME.forEach((who, h) => { const many = max(1, Math.round(who.length * w.hard.many)); for (let n = 0; n < many; n++) due.push({ at: h * HOUR + 4 + (n % 4) * 1.3 + Math.floor(n / 4) * 13 + random(), kind: who[n % who.length], way: h < 1 ? n % 2 : (n + h) % 4, job: n % 3 !== 0 || who[n % who.length] === "round" }); });
  return Object.assign(w, { job: null, wits: null, fuse: null, hard: HARD[hard], morning: true, power: -20, crew: [], due: due.sort((a, b) => a.at - b.at), outs: 0, offAt: 0, x: 0, z: -68.6, yaw: PI, lamps: w.lamps.map((l) => ({ ...l, on: false })), loose: [{ kind: "smg", fit: "plain", x: -4.7, y: 1.1, z: -65.75, ammo: GUNS.smg.mag }, { kind: "shotgun", fit: "plain", x: 5.5, y: 1.1, z: -66.75, ammo: GUNS.shotgun.mag }], pulling: null });
}
/** What time it is, in hours after midnight. */
export const hourOf = (w) => w.hours?.shown ?? min(6, w.time / HOUR);
function night(w, dt, i) {
  if (!i) { const [px, py, pz] = eyeOf(w); for (const e of w.crew) crew(w, e, dt, px, py, pz); }
  while (w.due[0]?.at <= w.time) {
    const n = w.due.shift(); let [x, z] = WAYS[n.way]; if (hypot(x - w.x, z - w.z) < 16) [x, z] = WAYS[0]; // never next to you
    w.crew.push({ ...person({ kind: n.kind, x: x + (w.random() - 0.5) * 1.5, z, part: 0 }), yaw: 0, state: "come", job: n.job ? "switch" : "cover", nerve: 2 + w.random() * 3, pull: 0, id: n.at }); w.events.push({ type: "come", x, z });
  }
  w.crew = w.crew.filter((e) => !e.dead || (e.gone = (e.gone ?? 0) + dt) < 14);
  if (!w.crew.some((e) => !e.dead && e.job === "switch")) { const e = w.crew.find((one) => !one.dead); if (e) e.job = "switch"; }
  // Somebody at the switch.
  const at = w.crew.find((e) => !e.dead && e.pull > 0) ?? null; w.pulling = at;
  if (at && at.pull >= PULL && w.power) { w.power = 0; w.offAt = w.time; w.outs++; w.events.push({ type: "cut" }); for (const e of w.crew) { e.pull = 0; if (!e.dead) { e.way = []; e.spot = null; } } }
  if (i && w.atSwitch && !w.power && i.use) { w.use += dt / 2; if (w.use >= 1) { w.use = 0; w.power = w.time; w.events.push({ type: "power" }); for (const e of w.crew) e.way = []; } } else w.use = max(0, w.use - dt * 2);
  if (!w.power && w.time - w.offAt > DARK) { w.state = "lost"; w.events.push({ type: "over" }); return; }
  if (w.time >= NIGHT && w.power && w.state === "play") { w.state = "done"; w.back = w.time; w.events.push({ type: "dawn" }); for (const e of w.crew) if (!e.dead) e.state = "gone"; return; }
  if (w.state === "down" && w.downFor > 5) { // up again, wherever's furthest from all of them
    const [x, z] = RISE.map((p) => [p, min(40, ...w.crew.filter((e) => !e.dead).map((e) => hypot(e.x - p[0], e.z - p[1]) + (clear(e.x, 1.5, e.z, p[0], 1.5, p[1]) ? 0 : 8)))]).sort((a, b) => b[1] - a[1])[0][0];
    for (const g of w.guns) g.ammo = fitted(g.kind, g.fit).mag;
    stand(w, { x, z, yaw: atan2(x, z + 68) });
    w.ups = (w.ups ?? 0) + 1; w.events.push({ type: "up" });
  }
}
/** Getting to the switch comes before getting at you. Returns true when that's what they're doing. */
function press(w, e, k, d, could, dt, px, py, pz) {
  const feed = w.raise ? w.job.feeds[e.feed ?? 0] : null, SWITCH = feed ?? w.pump?.at ?? w.place.SWITCH, live = w.raise ? w.raise.on : w.pump ? w.pump.on : w.power, far = hypot(e.x - SWITCH.x, e.z - SWITCH.z), facing = could && e.know >= 1;
  e.nerve -= dt;
  const fight = () => { e.run = false; if (!e.spot) e.aim = 0; return false; };
  if (e.state === "look" || (e.state === "fight" && e.lost > 3)) { e.state = "come"; e.way = []; e.spot = null; e.aim = 0; e.shots = 0; e.wait = 0; }
  if (e.pull > 0 && (far > 2.2 || !live || e.hurt > 0.5 || (facing && d < 6))) { e.pull = 0; e.way = []; e.nerve = 3; if (facing) e.state = "fight"; }
  if (e.state === "fight") {
    if (e.job === "cover" || !live || e.shots > 0 || (facing && d < 6) || e.nerve > 0) return fight();
    if (e.nerve < -(e.kind === "rush" ? 8 : 5)) { e.nerve = (e.kind === "rush" ? 1.5 : 3) + w.random() * 3; e.way = []; e.spot = null; return fight(); } // had enough of running, so shoot for a bit
  }
  e.tall += (1 - e.tall) * dt * 8;
  if (live && far < 1.9) { if (!e.pull) { e.pull = 1e-3; w.events.push({ type: "hands", x: SWITCH.x, z: SWITCH.z }); say(w, e, feed ? "cable" : w.pump ? "pump" : "pull", 1); } e.pull += dt; e.way = []; look(e, SWITCH.x - e.x, SWITCH.z - e.z, dt, 7); return true; }
  const mind = live ? 1 : 0;
  if (!e.way.length || e.minds !== mind || !e.run) {
    if (!live && e.minds === mind && e.wait > 0) { e.yaw += sin(w.time * 1.3 + e.nerve) * dt * 1.4; return true; } // looking about for you
    e.minds = mind; e.run = true; e.spot = null; e.aim = 0;
    if (mind && feed) e.way = path(e.x, e.z, SWITCH.x - Math.sign(SWITCH.x) * 1.4, SWITCH.z + (w.random() - 0.5) * 0.8); // on the side you can see from the mast
    else if (mind) e.way = path(e.x, e.z, SWITCH.x + (w.random() - 0.5) * 1.2, SWITCH.z + 0.9, e.kind === "round" ? (x) => max(0, 6 - abs(x)) * 0.25 : null, e.y);
    else { e.way = path(e.x, e.z, (w.random() - 0.5) * 18, -64 - w.random() * 12, null, e.y); e.wait = 1 + w.random() * 1.5; }
    if (!e.way.length) return e.state !== "fight";
  }
  walk(w, e, e.state === "fight" ? k.pace : mind ? k.pace * 0.86 : 2.4, dt, !facing);
  if (!facing) return true;
  look(e, w.x - e.x, w.z - e.z, dt, 8); e.snap = (e.snap ?? 0.5) - dt;
  if (e.snap <= 0 && e.gap <= 0 && w.turnTaken <= 0 && !across(w, e)) { if (e.mag <= 0) { e.mag = 18; e.snap = 1.6; return true; } e.snap = 0.35 + w.random() * 0.6; e.shots = 1; fire(w, e, { ...k, hit: k.hit * 0.5 }, d, px, py, pz, dt); e.shots = 0; }
  return true;
}
