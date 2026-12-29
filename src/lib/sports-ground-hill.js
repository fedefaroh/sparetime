// The Sports Ground, from wherever you're standing: the hill above it, or halfway down. Everything on it is in metres, so the way in is a real walk. Each place's name is part of it. No React.
import { Light } from "./night-drive-light.js";
import { limb, speck } from "./sports-ground-people.js";
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const NAMES = { cup: "THE CUP", soccer: "SOCCER", track: "TRACK", football: "FOOTBALL", golf: "GOLF", baseball: "BASEBALL", basketball: "BASKETBALL", penalties: "PENALTIES" };
export const PLACES = Object.keys(NAMES);

// Two ways of laying the same ground out: across the valley, or up it on a phone.
const WIDE = {
  far: 540, front: 189,
  track: { x: -60, d: 276, half: 36, r: 36, word: 12 }, field: { x: 90, d: 292, w: 45, h: 24 }, court: { x: 49, d: 216, w: 22, h: 10 },
  diamond: { x: -13, d: 190, r: 38 }, barn: { x: -82, d: 206, w: 46 }, wall: { x: 105, d: 208, w: 34 }, house: { x: 2, d: 356, w: 56 },
  hole: [[128, 352], [152, 376], [140, 402], [104, 410], [72, 428]], hedge: { x: 122, d: 430, w: 58, tall: 17 }, sand: [[88, 412], [118, 420], [57, 418]], paths: [[[2, 352], [28, 318], [36, 262], [24, 236], [22, 188]], [[36, 262], [49, 230]], [[28, 318], [42, 300]], [[2, 352], [-4, 314]], [[24, 236], [-20, 234], [-58, 206]], [[22, 200], [70, 200], [96, 204]], [[2, 352], [60, 340], [124, 352]]], reach: [[125, 208], [-132, 276], [138, 292]],
};
const TALL = {
  far: 1000, front: 294,
  track: { x: 0, d: 452, half: 44, r: 40, word: -20 }, field: { x: 38, d: 590, w: 56, h: 30 }, court: { x: 38, d: 324, w: 31, h: 13 },
  diamond: { x: -38, d: 352, r: 37 }, barn: { x: 48, d: 372, w: 62 }, wall: { x: -40, d: 304, w: 60 }, house: { x: -66, d: 590, w: 70 },
  hole: [[104, 690], [122, 730], [60, 760], [6, 770], [-52, 790]], hedge: { x: 52, d: 800, w: 110, tall: 34 }, sand: [[-22, 760], [30, 750], [-84, 775]], paths: [[[-66, 582], [-30, 548], [-14, 494]], [[-30, 548], [-18, 570]], [[-66, 582], [-96, 520], [-92, 420], [-4, 400], [0, 330], [0, 292]], [[-4, 400], [20, 372]], [[0, 330], [8, 326]], [[-66, 582], [10, 640], [104, 684]], [[0, 312], [-14, 302]]], reach: [[88, 452], [-88, 452], [74, 304]],
};
export const planFor = (w, h) => (w / h < 0.95 ? TALL : WIDE);

/** Where you stand to see all of it, in a picture `w` by `h` with `foot` rows kept at the bottom for the rail. */
export function overlook(plan, w, h, foot) {
  const f = Math.min(...plan.reach.map(([x, d]) => ((w / 2 - 5) * d) / Math.abs(x)));
  const top = h * (plan === TALL ? 0.11 : 0.15);
  const k = (h - foot - 3 - top) / (1 / plan.front - 1 / plan.far);
  return { x: 0, z: 0, f, h: k / f, hz: top - k / plan.far };
}
const middle = (plan, id) => { const at = { cup: plan.house, soccer: plan.track, track: plan.track, football: plan.field, basketball: plan.court, baseball: plan.diamond, penalties: plan.wall }[id]; return id === "golf" ? { x: plan.hedge.x, d: plan.hedge.d - 14 } : id === "baseball" ? { x: at.x, d: at.d + 6 } : id === "track" ? { x: at.x, d: at.d - at.r + 5 } : at; };
/** And where you stand once you've walked down to a place. */
export function beside(plan, id, w, h) {
  const { x, d } = middle(plan, id);
  const back = { track: 46, basketball: 44, baseball: 50, penalties: 54, golf: 70, cup: 88 }[id] ?? 72;
  const f = Math.min(w * 0.8, h * 1.28);
  const aside = id === "penalties" && plan === WIDE ? (w * 0.21 * back) / f : 0; // so the board never stands in front of its name
  return { x: x + aside, z: d - back, f, h: 13, hz: h * 0.3 };
}
export const between = (a, b, t) => { const e = t * t * (3 - 2 * t); const mix = (p, q) => p + (q - p) * e; return { x: mix(a.x, b.x), z: mix(a.z, b.z), f: mix(a.f, b.f), h: Math.exp(mix(Math.log(a.h), Math.log(b.h))), hz: mix(a.hz, b.hz) }; };
const eyes = (cam, w) => (x, d) => { const s = cam.f / Math.max(1, d - cam.z); return [w / 2 + (x - cam.x) * s, cam.hz + cam.h * s, s]; };

// Letters, as they'd be cut out of card, to paint through.
const cards = new Map();
function card(word) {
  if (cards.has(word)) return cards.get(word);
  const c = document.createElement("canvas"); c.width = 900; c.height = 150; const g = c.getContext("2d", { willReadFrequently: true });
  g.font = '800 110px Anybody, "Arial Black", sans-serif'; g.textBaseline = "alphabetic"; g.fillText(word, 10, 118);
  const { data } = g.getImageData(0, 0, 900, 150);
  let [l, r, t, b] = [900, 0, 150, 0];
  for (let y = 0; y < 150; y += 1) for (let x = 0; x < 900; x += 1) if (data[(y * 900 + x) * 4 + 3] > 90) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  const [w, h] = [r - l + 1, b - t + 1]; const on = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) on[y * w + x] = data[((y + t) * 900 + x + l) * 4 + 3] > 110 ? 1 : 0;
  const made = { w, h, on }; cards.set(word, made); return made;
}
/** How much of a small patch of the card is cut away, at u, v from 0 to 1. */
function cut({ w, h, on }, u, v, du, dv) {
  let n = 0;
  for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const [x, y] = [Math.floor((u + (i * du) / 3) * w), Math.floor((v + (j * dv) / 3) * h)]; if (x >= 0 && y >= 0 && x < w && y < h) n += on[y * w + x]; }
  return n / 9;
}
/** A word standing up: `tone(px, py, how much)` is asked for each pixel it covers. */
function sign(p, word, left, top, wide, high, paint) {
  const c = card(word);
  for (let y = Math.max(0, Math.floor(top)); y < Math.min(p.height, top + high); y += 1) for (let x = Math.max(0, Math.floor(left)); x < Math.min(p.width, left + wide); x += 1) { const a = cut(c, (x + 0.5 - left) / wide, (y + 0.5 - top) / high, 1 / wide, 1 / high); if (a > 0.3) { const i = y * p.width + x; p.level[i] = paint(x, y, Math.min(1, a * 1.25), p.level[i]); } }
}

const lampsOf = (plan) => {
  const { track: t, field: g, court: c, diamond: b, hole, wall, hedge } = plan;
  return {
    soccer: [[t.x - 33, t.d - 25], [t.x + 33, t.d - 25], [t.x - 33, t.d + 25], [t.x + 33, t.d + 25]], track: [[t.x - 74, t.d - 28], [t.x + 74, t.d - 28], [t.x - 74, t.d + 28], [t.x + 74, t.d + 28]],
    football: [[g.x - g.w - 3, g.d - g.h - 2], [g.x + g.w + 3, g.d - g.h - 2], [g.x - g.w - 3, g.d + g.h + 4], [g.x + g.w + 3, g.d + g.h + 4]], basketball: [[c.x - c.w - 3, c.d], [c.x + c.w + 3, c.d]],
    baseball: [[b.x - 30, b.d + 25], [b.x + 30, b.d + 25], [b.x - 19, b.d - 1], [b.x + 19, b.d - 1]], golf: [[hedge.x - hedge.w * 0.6, hedge.d - 8], [hedge.x + hedge.w * 0.6, hedge.d - 8], hole[2], hole.at(-1)], penalties: [[wall.x - wall.w / 2 - 2, wall.d - 1], [wall.x + wall.w / 2 + 2, wall.d - 1]], cup: [],
  };
};
const tallOf = { golf: 9, basketball: 13, penalties: 13 };

function shape(plan) {
  const { track: T, diamond: B, hole } = plan;
  const oval = (x, d) => Math.hypot(Math.max(0, Math.abs(x - T.x) - T.half), d - T.d);
  const diamond = (x, d) => { const [a, b] = [Math.abs(x - B.x), d - B.d]; return b > a - 6 ? Math.hypot(a, b) : Infinity; };
  const fairway = (x, d) => { let least = Infinity; for (let i = 1; i < hole.length; i += 1) { const [[ax, ad], [bx, bd]] = [hole[i - 1], hole[i]]; const t = clamp(((x - ax) * (bx - ax) + (d - ad) * (bd - ad)) / ((bx - ax) ** 2 + (bd - ad) ** 2)); least = Math.min(least, Math.hypot(x - ax - (bx - ax) * t, d - ad - (bd - ad) * t)); } return least; };
  const legs = plan.paths.flatMap((path) => path.slice(1).map((to, i) => [...path[i], ...to])); const wide = plan === TALL ? 3.4 : 2.3;
  const trodden = (x, d) => { let least = 1; for (const [ax, ad, bx, bd] of legs) { if (d < Math.min(ad, bd) - wide || d > Math.max(ad, bd) + wide || x < Math.min(ax, bx) - 9 || x > Math.max(ax, bx) + 9) continue; const t = clamp(((x - ax) * (bx - ax) + (d - ad) * (bd - ad)) / ((bx - ax) ** 2 + (bd - ad) ** 2)); least = Math.min(least, Math.hypot(x - ax - (bx - ax) * t + Math.sin(d / 5) * 1.2, d - ad - (bd - ad) * t) / wide); } return least; };
  return { oval, diamond, fairway, trodden };
}
const woods = new Map();
function treesOf(plan) {
  if (woods.has(plan)) return woods.get(plan);
  const { oval, diamond, fairway } = shape(plan); const { field: g, court: c, barn, wall, house, hedge } = plan;
  const clear = (x, d) => { const near = (o, a, b) => Math.abs(x - o.x) < a && Math.abs(d - o.d) < b; return oval(x, d) > 50 && fairway(x, d) > 17 && diamond(x, d) > 60 && !near(g, g.w + 14, g.h + 16) && !near(c, c.w + 14, 34) && !near(barn, barn.w * 0.75, 30) && !near(wall, wall.w * 0.8, 26) && !near(house, house.w * 0.75, 34) && !(Math.abs(x - hedge.x) < hedge.w * 0.75 && d < hedge.d + 14 && d > hedge.d - 60) && !(x > barn.x - 40 && x < barn.x + 40 && d < barn.d + 60) && d > plan.front + 60; };
  const list = Array.from({ length: 260 }, (_, i) => [(speck(i, 1) - 0.5) * plan.far * 1.5, plan.front + speck(i, 2) * (plan.far - plan.front - 12), (6 + speck(i, 3) * 8) * (plan === TALL ? 1.6 : 1)]).filter(([x, d]) => clear(x, d)).sort((a, b) => b[1] - a[1]);
  woods.set(plan, list); return list;
}

/** The ground with nobody on it: what colour everything is, before anybody's put a lamp on. */
function daylight(p, plan, cam, foot) {
  const [W, H] = [p.width, p.height]; const at = eyes(cam, W); const { oval, diamond, fairway, trodden } = shape(plan);
  const { track: T, field: G, court: C, diamond: B, barn, wall, house, hole, hedge } = plan;
  const land = Math.max(4, cam.hz + (cam.h * cam.f) / (plan.far - cam.z));
  const up = W / 640;
  p.rect(0, 0, W, land + 3, (x, y) => 0.08 + (y / land) * 0.2 + Math.max(0, 0.15 * Math.exp(-((x / W - 0.24) ** 2) / 0.12) * (y / land) ** 2) + speck(x, y) * 0.012);
  for (let i = 0; i < 170; i += 1) { const y = speck(i, 2) * land * 0.8; p.set(speck(i, 1) * W, y, 0.3 + speck(i, 3) * 0.55); }
  const [mx, my] = [W * 0.86, Math.max(12, land * 0.3)]; p.glow(mx, my, 24, 0.2); p.disc(mx, my, 6, 0.93); p.disc(mx + 3.4, my - 1.8, 5.2, 0.14);
  for (const [low, tall, long, tone, seed] of [[0.36, 0.42, 150, 0.13, 2], [0.15, 0.26, 84, 0.095, 6]]) for (let x = 0; x < W; x += 1) { const q = (x - W / 2 - cam.x * 0.2) / up; const y = land * (1 - low) - (Math.sin(q / long + seed) * 0.6 + Math.sin((q / long) * 2.7 + seed) * 0.4) * tall * land * 0.5; p.rect(x, y - speck(x, seed) * 2, 1, land + 4 - y, tone); }
  const bx = W * 0.17; limb(p, bx, land * 0.32, bx, land * 0.78, 1, 0.3); p.glow(bx, land * 0.3, 8, 0.5); p.set(bx, land * 0.3, 1);
  const words = [
    { c: card(NAMES.soccer), x: T.x, d: T.d - 11.5, w: 48, h: 11, tone: 0.9 }, { c: card(NAMES.track), x: T.x + T.word, d: T.d - T.r + 5.4, w: 48, h: 6.8, tone: 0.97 },
    { c: card(NAMES.football), x: G.x, d: G.d, w: G.w * 1.42, h: G.h * 0.72, tone: 0.93 }, { c: card(NAMES.basketball), x: C.x, d: C.d - C.h - 5.6, w: C.w * 1.96, h: 7.2, tone: 0.93 },
  ];
  for (let py = Math.max(0, Math.floor(land)); py < H; py += 1) {
    const dd = (cam.h * cam.f) / Math.max(0.5, py + 0.5 - cam.hz); const d = cam.z + dd; const m = cam.f / dd; const thin = 0.45 / m; const deep = dd / Math.max(1, py + 0.5 - cam.hz); // metres a row covers
    const inTrack = Math.abs(d - T.d) < T.r + 1; const inField = Math.abs(d - G.d) < G.h; const inCourt = d > C.d - C.h - 11 && d < C.d + C.h + 1; const inB = d > B.d - 8 && d < B.d + B.r; const inHole = d > hole[0][1] - 20 && d < Math.max(...hole.map(([, z]) => z)) + 20;
    const here = words.filter((one) => Math.abs(d - one.d) < one.h / 2 + deep);
    for (let px = 0; px < W; px += 1) {
      const x = cam.x + ((px + 0.5 - W / 2) * dd) / cam.f;
      let tone = 0.165 - clamp((d - plan.front) / (plan.far - plan.front)) * 0.035 + (speck(px, py) - 0.5) * 0.05 + (speck(px >> 3, py >> 2) - 0.5) * 0.03;
      if (d < plan.house.d) { const path = trodden(x, d); if (path < 1) tone += 0.075 * (1 - path * path) + (speck(px, py) - 0.5) * 0.03; } // where everybody walks
      if (inHole) {
        const way = fairway(x, d); const k = plan === TALL ? 1.7 : 1;
        if (way < 11 * k) tone = 0.3 + (Math.floor(d / (9 * k)) % 2) * 0.035;
        const [gx, gd] = hole.at(-1); if (Math.hypot(x - gx, d - gd) < 13 * k) tone = 0.46;
        for (const [sx, sd] of plan.sand) if (Math.hypot(x - sx, (d - sd) * 0.9) < 6 * k) tone = 0.7;
      }
      if (inTrack) {
        const o = oval(x, d); const { r } = T;
        if (o < r) {
          tone = o > r - 10 ? 0.37 : 0.26;
          if (o > r - 10) for (let lane = 0; lane <= 4; lane += 1) if (Math.abs(o - r + lane * 2.5) < Math.max(0.1, Math.min(deep * 0.5, thin * 0.8))) tone = 0.66;
          const [sx, sd] = [Math.abs(x - T.x), Math.abs(d - T.d)];
          if (sx < 34 && sd < 22) {
            tone = 0.27 + (Math.floor((x - T.x + 34) / 6.8) % 2) * 0.05;
            if (sx > 34 - thin * 2 || sd > 22 - deep || sx < thin || Math.abs(Math.hypot(sx, sd) - 6) < thin * 1.3 || (Math.abs(sx - 24) < thin && sd < 12) || (Math.abs(sd - 12) < deep * 0.5 && sx > 24)) tone = 0.7;
          }
        }
      }
      if (inField) {
        const [fx, fd] = [x - G.x, Math.abs(d - G.d)];
        if (Math.abs(fx) < G.w) {
          tone = Math.abs(fx) > G.w - 9 ? 0.2 + (Math.floor((fx + fd * Math.sign(fx) + 90) / 2.4) % 2) * 0.17 : 0.27 + (Math.floor((fx + 100) / 16.4) % 2) * 0.035;
          if (fd > G.h - deep || Math.abs(fx) > G.w - thin * 2 || (Math.abs(fx) < G.w - 8 && Math.abs(((fx + 100) % 8.2) - 4.1) < thin)) tone = 0.64;
        }
      }
      if (inB) {
        const r = diamond(x, d);
        if (r < B.r) {
          const [ax, ad] = [Math.abs(x - B.x), d - B.d]; tone = 0.25 + (Math.floor((x + d * 0.4) / 5) % 2) * 0.045;
          const out = Math.abs(ax + Math.abs(ad - 13) - 13); const back = Math.hypot(ax, ad - 13);
          if (out < 2 || r < 4.4 || back < 2.4 || (back > 14.6 && back < 18 && ad > 9 && ad > ax - 1)) tone = 0.46 + (speck(px, py) - 0.5) * 0.05;
          if (ad > 0 && Math.abs(ax - ad) < Math.max(0.3, thin)) tone = 0.9;
          for (const [ex, ed] of [[0, 0], [13, 13], [0, 26]]) if (Math.abs(ax - ex) < 0.8 && Math.abs(ad - ed) < 0.9) tone = 1;
        }
      }
      if (inCourt) {
        const [cx, cd] = [x - C.x, Math.abs(d - C.d)];
        if (Math.abs(cx) < C.w + 2) {
          tone = 0.3 + (speck(px, py) - 0.5) * 0.05; // tarmac
          if (Math.abs(cx) < C.w && cd < C.h) {
            tone = 0.42;
            if (Math.abs(cx) > C.w - Math.max(0.5, thin) || cd > C.h - Math.max(0.5, deep * 0.6) || Math.abs(cx) < 0.35 || Math.abs(Math.hypot(cx, cd) - 3) < 0.4 || Math.abs(Math.hypot(C.w - 1.5 - Math.abs(cx), cd) - 8.4) < 0.4) tone = 0.85;
            else if (Math.abs(cx) > C.w - 8 && cd < 3.2) tone = 0.55;
          }
        }
      }
      for (const { c, x: wx, d: wd, w, h, tone: white } of here) {
        const u = (x - wx) / w + 0.5; if (u < -0.02 || u > 1.02) continue;
        const v = 0.5 - (d - wd) / h; const a = cut(c, u, v, 1 / (w * m), deep / h);
        if (a > 0.28) tone += (white - (speck(px, py) > 0.93 ? 0.12 : 0) - tone) * Math.min(1, a * 1.3); // paint, a little worn
      }
      p.level[py * W + px] = tone;
    }
  }
  // Trees go behind, or in front, by how far off they are; the golf letters are the same trees, clipped.
  const standing = [];
  for (const [x, d, tall] of treesOf(plan)) standing.push([d, () => { const [c, r, s] = at(x, d); if (c < -30 || c > W + 30 || r > H + 60) return; const h = tall * s; for (let k = 0; k < h; k += 1) { const wide = k * 0.24 * (0.75 + speck(k, x) * 0.5); p.rect(c - wide, r - h + k, wide * 2 + 1, 1, 0.045 + speck(k >> 1, x) * 0.05); } }]);
  // The clubhouse, with its name standing on the roof.
  standing.push([house.d, () => { const [hx, hy, m] = at(house.x, house.d); const w = house.w * m; const q = w / 44;
    p.rect(hx - w / 2 + 2 * q, hy - 9 * q, w - 4 * q, 9 * q, (x, y) => 0.33 + (Math.floor(y - hy + 9 * q) % Math.max(3, Math.round(1.6 * q)) ? 0 : -0.07)); p.rect(hx + w * 0.3, hy - 20 * q, 3.4 * q, 8 * q, 0.3); p.rect(hx + w * 0.3 - 1, hy - 20 * q, 3.4 * q + 2, 1, 0.45);
    p.shape([[hx - w / 2, hy - 8.6 * q], [hx + w / 2, hy - 8.6 * q], [hx + w * 0.44, hy - 15 * q], [hx - w * 0.44, hy - 15 * q]], (x, y) => 0.2 + (y % 3 ? 0 : 0.05) + (speck(x >> 2, y) - 0.5) * 0.03); p.rect(hx - w / 2, hy - 8.8 * q, w, 1, 0.42); p.rect(hx - w * 0.44, hy - 15 * q, w * 0.88, 1, 0.4);
    for (let i = 0; i < 5; i += 1) if (i !== 2) { p.rect(hx - 18 * q + i * 7.7 * q, hy - 7.2 * q, 5.2 * q, 4.6 * q, 0.14); p.rect(hx - 17.5 * q + i * 7.7 * q, hy - 6.8 * q, 4.4 * q, 3.8 * q, 0.92); } p.rect(hx - 2.2 * q, hy - 6.8 * q, 4.4 * q, 6.8 * q, 0.6);
    p.rect(hx - w * 0.43, hy - 16.2 * q, w * 0.86, Math.max(1, q * 0.6), 0.5); for (const n of [-0.4, -0.2, 0, 0.2, 0.4]) limb(p, hx + n * w, hy - 13 * q, hx + n * w, hy - 17 * q, 1, 0.5);
    sign(p, NAMES.cup, hx - w * 0.42 + 1, hy - 25.4 * q + 1, w * 0.84, 9.2 * q, (x, y, a, was) => was * 0.5); sign(p, NAMES.cup, hx - w * 0.42, hy - 25.4 * q, w * 0.84, 9.2 * q, (x, y, a, was) => was + (0.86 - was) * a); }, 'cup']);
  standing.push([hedge.d, () => { const [c, r, s] = at(hedge.x, hedge.d); const [w, h] = [hedge.w * s, hedge.tall * s]; const k = Math.max(1, Math.round(s * 1.1)); sign(p, NAMES.golf, c - w / 2 + k * 2, r - h + k, w, h, (x, y, a, was) => was * 0.45); sign(p, NAMES.golf, c - w / 2 + k, r - h, w, h, () => 0.2); sign(p, NAMES.golf, c - w / 2, r - h, w, h, (x, y, a) => (a > 0.55 ? 0.6 + (speck(x, y) - 0.5) * 0.24 - ((y - r + h) / h) * 0.1 : 0.42)); }, 'golf']);
  // Hill Farms' barn, side on, with its name painted on the roof for anybody flying over.
  standing.push([barn.d, () => { const [c, r, s] = at(barn.x, barn.d); const w = barn.w * s; const q = w / 46; const eaves = r - 6.5 * q; const ridge = r - 18.5 * q; p.rect(c - w / 2 + 2 * q, eaves, w - 4 * q, 6.5 * q, (x) => 0.32 + speck(Math.floor(x / Math.max(1, q)), 3) * 0.07); p.shape([[c - w / 2, eaves], [c + w / 2, eaves], [c + w / 2 - 2.4 * q, ridge], [c - w / 2 + 2.4 * q, ridge]], (x, y) => 0.21 + (Math.floor((y - ridge) / Math.max(2, 1.7 * q)) % 2) * 0.035 + (speck(x >> 2, y) - 0.5) * 0.04); p.rect(c - w / 2 + 2.4 * q, ridge, w - 4.8 * q, 1, 0.5); p.rect(c - w / 2, eaves - 1, w, 1, 0.46); p.rect(c - w / 2 + 2 * q, eaves, w - 4 * q, 1, 0.1); p.rect(c - 4 * q, r - 5.6 * q, 8 * q, 5.6 * q, 0.7); p.rect(c - 0.3 * q, r - 5.6 * q, Math.max(1, 0.6 * q), 5.6 * q, 0.25);
    for (const n of [-15, 12]) p.rect(c + n * q, r - 4.4 * q, 3 * q, 2 * q, 0.5);
    sign(p, NAMES.baseball, c - w * 0.42, ridge + 2 * q, w * 0.84, 8.2 * q, (x, y, a, was) => was + (0.9 - (speck(x, y) > 0.9 ? 0.16 : 0) - was) * a); }, 'baseball']);
  standing.push([B.d + B.r * 0.8, () => { for (let i = 0; i <= 24; i += 1) { const a = Math.PI * (0.25 + (i / 24) * 0.5); const [c, r, s] = at(B.x + Math.cos(a) * B.r, B.d + Math.sin(a) * B.r); p.rect(c - 1.05 * s, r - 1.7 * s, 2.1 * s - 1, 1.7 * s, 0.36); p.rect(c - 1.05 * s, r - 1.7 * s, 2.1 * s - 1, 1, 0.55); } }]);
  // The back wall, where everybody learnt: a goal in chalk, and the name over it.
  standing.push([wall.d, () => { const [c, r, s] = at(wall.x, wall.d); const w = wall.w * s; const q = w / 34; const h = 15 * q; const brick = Math.max(2, Math.round(1.1 * q)); p.rect(c - w / 2, r - h, w, h, (x, y) => { const row = Math.floor((y - r + h) / brick); return (y - Math.floor(r - h)) % brick === 0 || (x + (row % 2) * brick) % (brick * 2) === 0 ? 0.15 : 0.25 + speck(Math.floor((x + (row % 2) * brick) / (brick * 2)), row) * 0.07; }); p.rect(c - w / 2 - 1, r - h - 1, w + 2, Math.max(1, q), 0.42);
    const [gw, gh] = [10 * q, 7 * q]; limb(p, c - gw, r, c - gw, r - gh, 1, 0.85); limb(p, c + gw, r, c + gw, r - gh, 1, 0.85); limb(p, c - gw, r - gh, c + gw, r - gh, 1, 0.85);
    sign(p, NAMES.penalties, c - w * 0.44, r - 13.4 * q, w * 0.88, 5 * q, (x, y, a, was) => was + (0.92 - (speck(x, y) > 0.84 ? 0.2 : 0) - was) * a); }, 'penalties']);
  standing.push([T.d, () => { for (const side of [-1, 1]) { const g = (z, h) => { const [c, r, s] = at(T.x + side * 34, T.d + z); return [c, r - h * s]; }; limb(p, ...g(-5, 0), ...g(-5, 4), 1, 0.95); limb(p, ...g(5, 0), ...g(5, 4), 1, 0.95); limb(p, ...g(-5, 4), ...g(5, 4), 1, 0.95); } }]);
  standing.push([G.d, () => { for (const side of [-1, 1]) { const g = (z, h) => { const [c, r, s] = at(G.x + side * G.w, G.d + z); return [c, r - h * s]; }; limb(p, ...g(0, 0), ...g(0, 4), 1, 0.9); limb(p, ...g(-4, 4), ...g(4, 4), 1, 0.95); limb(p, ...g(-4, 4), ...g(-4, 13), 1, 0.95); limb(p, ...g(4, 4), ...g(4, 13), 1, 0.95); } }]);
  standing.push([C.d, () => { for (const side of [-1, 1]) { const [c, r, s] = at(C.x + side * (C.w + 1), C.d); limb(p, c, r, c, r - 5 * s, 1, 0.3); p.rect(c - side * 2 * s - 1, r - 7 * s, 2, 3 * s, 0.95); limb(p, c, r - 5 * s, c - side * 2.5 * s, r - 5 * s, 1, 0.6); } }]);
  standing.push([hole.at(-1)[1], () => { const [gx, gy, gs] = at(...hole.at(-1)); limb(p, gx, gy, gx, gy - 14 * gs, 1, 0.9); p.shape([[gx + 1, gy - 14 * gs], [gx + 8, gy - 12 * gs], [gx + 1, gy - 9 * gs]], 0.95); }]);
  const k = plan === TALL ? 1.5 : 1;
  for (const [id, list] of Object.entries(lampsOf(plan))) for (const lamp of list) standing.push([lamp[1], () => { const [c, r, s] = at(...lamp); if (r > H - foot + 30) return; const tall = (tallOf[id] ?? 19) * k * s; limb(p, c, r, c, r - tall, 1, 0.3); p.rect(c - 3, r - tall - 2, 7, 3, 0.32); }]);
  const whose = new Uint8Array(W * H); // which pixels belong to something a lamp's pointed at
  standing.sort((a, b) => b[0] - a[0]).forEach(([d, draw, id]) => { if (d - cam.z < 3) return; if (!id) { draw(); return; } const was = p.level.slice(); draw(); const n = PLACES.indexOf(id) + 1; for (let i = 0; i < was.length; i += 1) if (was[i] !== p.level[i]) whose[i] = n; });
  if (foot) { // The bank you're standing on, and the rail along it.
    const top = H - foot; p.rect(0, top, W, foot, (x, y) => 0.1 + (speck(x, y) - 0.5) * 0.05 + (y < top + 3 + speck(x, 5) * 3 ? -0.05 : 0));
    for (let i = 0; i < W * 0.8; i += 1) { const x = speck(i, 71) * W; const y = top + speck(i, 72) * foot; limb(p, x, y, x + (speck(i, 73) - 0.5) * 3, y - 2 - speck(i, 74) * 4, 1, 0.08 + speck(i, 75) * 0.12); }
    const y = H - foot * 0.8; const bar = Math.max(3, Math.round(foot * 0.1));
    for (let x = W * 0.03; x < W; x += Math.max(52, W / 8)) { p.rect(x, y - bar, bar * 1.4, foot, 0.5); p.rect(x, y - bar, 1, foot, 0.72); }
    for (const r of [0, foot * 0.4]) { p.rect(0, y + r, W, bar, (x, yy) => 0.6 + (speck(x >> 3, yy) - 0.5) * 0.07); p.rect(0, y + r, W, 1, 0.8); p.rect(0, y + r + bar, W, 1, 0.05); }
  }
  return { land, whose };
}

/** Whether something `d` away, seen at c, r, is hidden by the clubhouse, the barn or the wall. */
function behind(plan, at, c, r, d) {
  return [[plan.house, 15], [plan.barn, 18], [plan.wall, 15]].some(([o, h]) => { if (d <= o.d) return false; const [x, y, s] = at(o.x, o.d); const tall = h * s * (o.w / (o === plan.house ? 44 : o === plan.barn ? 46 : 34)); return Math.abs(c - x) < (o.w * s) / 2 && r > y - tall && r < y + 2; });
}
/** What each place's lamps do to every pixel: how much brighter, and how much light is in the air. */
function lampLight(p, plan, cam, foot, { land, whose }, id) {
  const [W, H] = [p.width, p.height]; const at = eyes(cam, W); const more = new Float32Array(W * H); const air = new Light(W, H); const lamps = lampsOf(plan)[id]; const k = (plan === TALL ? 1.5 : 1);
  const spread = { golf: 420, basketball: 420, penalties: 300 }[id] ?? 640; const soft = spread * k; const reach = Math.sqrt(soft) * 2.4;
  const lit = id === "cup" ? [[plan.house.x, plan.house.d - 8]] : lamps;
  for (let py = Math.floor(land); py < H - foot; py += 1) { const dd = (cam.h * cam.f) / Math.max(0.5, py + 0.5 - cam.hz); const d = cam.z + dd; for (const [lx, ld] of lit) { const z = (d - ld) ** 2; if (z > reach * reach) continue; const mid = W / 2 + ((lx - cam.x) * cam.f) / dd; const wide = (reach * cam.f) / dd; for (let px = Math.max(0, Math.floor(mid - wide)); px < Math.min(W, mid + wide); px += 1) { const x = cam.x + ((px + 0.5 - W / 2) * dd) / cam.f; more[py * W + px] += 0.78 * Math.exp(-((x - lx) ** 2 + z) / soft); } } }
  const amount = { penalties: 0.75, baseball: 0.7, golf: 0.95, cup: 0.4 }[id]; const n = PLACES.indexOf(id) + 1;
  if (amount) for (let i = 0; i < more.length; i += 1) if (whose[i] === n) more[i] = amount;
  if (id === "cup") { const [c, r, s] = at(plan.house.x, plan.house.d); air.glow(c, r - 6 * s, plan.house.w * s * 1.1, 0.2); }
  if (id === "baseball") { const [c, r, s] = at(plan.barn.x, plan.barn.d); air.glow(c, r - 3 * s, 14 * s, 0.3); }
  for (const lamp of lamps) { if (lamp[1] - cam.z < 3) continue; const [c, r, s] = at(...lamp); if (id !== "penalties" && behind(plan, at, c, r - 19 * s, lamp[1])) continue; const y = r - (tallOf[id] ?? 19) * k * s; air.glow(c, y, Math.max(12, 11 * s), 0.55); air.rect(c - 3, y - 2, 7, 3, 1); }
  return { more, air: air.level };
}

/** One view of the ground, ready for its lamps to be put on and off. */
export function createView(plan, w, h, cam, foot = 0) {
  const p = new Light(w, h); const land = daylight(p, plan, cam, foot); const at = eyes(cam, w);
  const day = p.level.slice(); const lights = new Map();
  const light = (id) => { if (!lights.has(id)) lights.set(id, lampLight(p, plan, cam, foot, land, id)); return lights.get(id); };
  return {
    p, at, plan, light,
    /** `on` is how far up each place's lamps are, from 0 to 1. */
    draw(on, tick, dim = 0.9) {
      const lit = Object.entries(on).filter(([, v]) => v > 0.01).map(([id, v]) => [light(id), v]);
      const out = p.level;
      for (let i = 0; i < out.length; i += 1) { let m = dim; let a = 0; for (const [l, v] of lit) { m += l.more[i] * v; a += l.air[i] * v; } out[i] = day[i] * m + a; }
      people(p, plan, at, tick, h - foot);
    },
    /** Where each place is in the picture: [left, top, right, bottom]. */
    boxes() {
      const { track: T, field: G, court: C, diamond: B, barn, wall, house, hedge, hole } = plan;
      const flat = (l, near, r, far) => { const a = at(l, near); const b = at(r, near); const c = at(l, far); const e = at(r, far); return [Math.min(a[0], c[0]), c[1], Math.max(b[0], e[0]), a[1]]; };
      const up = (o, wide, tall) => { const [c, r, s] = at(o.x, o.d); return [c - (wide * s) / 2, r - tall * s, c + (wide * s) / 2, r]; };
      const both = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
      return {
        track: [flat(T.x - T.half - T.r, T.d - T.r, T.x + T.half + T.r, T.d + T.r)], soccer: [flat(T.x - 34, T.d - 22, T.x + 34, T.d + 22)], football: [flat(G.x - G.w, G.d - G.h, G.x + G.w, G.d + G.h)],
        cup: [up(house, house.w, (house.w / 44) * 26)], golf: [both(up(hedge, hedge.w * 1.1, hedge.tall * 1.1), flat(hole.at(-1)[0] - 12, hole.at(-1)[1] - 14, hedge.x + hedge.w * 0.5, hole.at(-1)[1]))],
        baseball: [flat(B.x - B.r * 0.74, B.d - 5, B.x + B.r * 0.74, B.d + B.r), up(barn, barn.w, (barn.w / 46) * 19)], basketball: [flat(C.x - C.w - 2, C.d - C.h - 10.5, C.x + C.w + 2, C.d + C.h)], penalties: [up(wall, wall.w, (wall.w / 34) * 16)],
      };
    },
  };
}

/** Whoever's out on it this evening. */
function people(p, plan, at, tick, floor) {
  const { track: T, field: G, court: C, diamond: B, wall, hole } = plan; const k = plan === TALL ? 1.35 : 1;
  const dot = (x, d, tone, stride = 0) => { const [c, r, s] = at(x, d); if (r > floor || r < 0 || s > p.width || c < -9 || c > p.width + 9 || behind(plan, at, c, r, d)) return; const h = Math.max(4, 3 * s * k); const w = Math.max(2, Math.round(h * 0.34)); const head = Math.max(2, Math.round(h * 0.28)); p.rect(c - w / 2, r - h, w, h * 0.65, tone); p.rect(c - head / 2, r - h - head, head, head, 0.75); p.rect(c - w / 2 + (Math.sin(stride) > 0 ? w / 2 : 0), r - h * 0.35, w / 2, h * 0.35, 0.08); };
  const ball = (x, d, up) => { const [c, r, s] = at(x, d); if (r <= floor && r > 0 && !behind(plan, at, c, r - up * s, d)) { const w = Math.max(2, Math.round(s * 0.5)); p.rect(c, r - up * s, w, w, 1); } };
  for (let i = 0; i < 10; i += 1) dot(T.x + (speck(i, 21) - 0.5) * 54 + Math.sin(tick / 90 + i * 2) * 4, T.d + 6 + (speck(i, 22) - 0.5) * 24 + Math.cos(tick / 70 + i) * 3, i % 2 ? 0.95 : 0.06, tick / 5 + i);
  ball(T.x + Math.sin(tick / 75) * 20, T.d + 6 + Math.cos(tick / 52) * 8, 0.6 + Math.abs(Math.sin(tick / 25)) * 2);
  for (let i = 0; i < 5; i += 1) { const lane = T.r - 1.4 - i * 1.9; const long = 4 * T.half + 2 * Math.PI * lane; let s = (tick * (0.13 + i * 0.004) + i * 5 + 60) % long; let [x, d] = [0, 0]; const h = T.half; if (s < 2 * h) [x, d] = [-h + s, -lane]; else if ((s -= 2 * h) < Math.PI * lane) [x, d] = [h + Math.sin(s / lane) * lane, -Math.cos(s / lane) * lane]; else if ((s -= Math.PI * lane) < 2 * h) [x, d] = [h - s, lane]; else { s -= 2 * h; [x, d] = [-h - Math.sin(s / lane) * lane, Math.cos(s / lane) * lane]; } dot(T.x + x, T.d + d, i % 2 ? 0.95 : 0.12, tick / 3 + i); }
  for (let i = 0; i < 6; i += 1) dot(C.x + Math.sin(tick / 160) * 9 + (speck(i, 31) - 0.5) * 13 + Math.sin(tick / 50 + i * 2) * 2, C.d + (speck(i, 32) - 0.5) * 13 + Math.cos(tick / 60 + i) * 1.5, i % 2 ? 0.97 : 0.05, tick / 5 + i);
  ball(C.x + Math.sin(tick / 160) * 9 + Math.sin(tick / 45) * 4, C.d, 2 + Math.abs(Math.sin(tick / 30)) * 6);
  const down = G.x + Math.sin(tick / 420) * 22;
  for (let i = 0; i < 10; i += 1) { const row = Math.floor(i / 2) - 2; dot(down + (i % 2 ? 1 : -1) * (i < 6 ? 2.2 : 9) + Math.sin(tick / 60 + i * 2) * 2.4, G.d + row * G.h * 0.38 + Math.cos(tick / 75 + i) * 2, i % 2 ? 0.05 : 0.97, tick / 5 + i); }
  const up = (tick % 260) / 70; if (up < 1) ball(down - 10 + up * 26, G.d + 6 - up * 10, 2 + up * (1 - up) * 34);
  for (let i = 0; i < 18; i += 1) dot(G.x - G.w * 0.76 + i * G.w * 0.09 + speck(i, 35) * 2, G.d + G.h + 4, 0.12 + speck(i, 36) * 0.5);
  for (const [i, [x, d]] of [[0, 13], [12, 17], [5, 26], [-11, 18], [-14, 33], [13, 33]].entries()) dot(B.x + x + Math.sin(tick / 80 + i * 2) * (i ? 1.6 : 0.2), B.d + d + Math.cos(tick / 95 + i) * (i ? 1.2 : 0), 0.06, i ? tick / 9 + i : 0);
  dot(B.x - 1.6, B.d, 0.97);
  const pitch = (tick % 300) / 300; if (pitch < 0.12) ball(B.x, B.d + 12 - (pitch / 0.12) * 12, 2); else if (pitch < 0.42) ball(B.x + (pitch - 0.12) * 40, B.d + (pitch - 0.12) * 104, 2 + Math.sin(((pitch - 0.12) / 0.3) * Math.PI) * 16);
  const goes = (tick % 200) / 200; // somebody on their own, with a ball and a wall
  dot(wall.x - wall.w * 0.1, wall.d - 9, 0.95, goes < 0.2 ? 1 : 0); dot(wall.x + Math.sin(tick / 60) * wall.w * 0.12, wall.d - 1.5, 0.1, tick / 8); ball(wall.x - wall.w * 0.1 + (goes < 0.5 ? goes : 1 - goes) * wall.w * 0.36, wall.d - 8 + (goes < 0.5 ? goes : 1 - goes) * 14, 0.4 + (goes < 0.5 ? goes : 1 - goes) * 5);
  const walk = (tick / 1500) % 1; const along = (t) => { const n = clamp(t, 0, 0.999) * (hole.length - 1); const [a, b] = [hole[Math.floor(n)], hole[Math.floor(n) + 1]]; return [a[0] + (b[0] - a[0]) * (n % 1), a[1] + (b[1] - a[1]) * (n % 1)]; };
  for (let i = 0; i < 4; i += 1) { const [x, d] = along(walk - i * 0.022); dot(x + (i % 2) * 3, d + (i > 1 ? 5 : 0), i > 1 ? 0.05 : 0.97, tick / 7 + i); }
}
/** How many CSS pixels wide a drawn one is, on a screen this size. */
export const scaleFor = (w, h) => (w / h < 0.95 ? (w < 560 ? 1 : 1.5) : Math.max(1, Math.round(Math.min(w / 640, h / 360) * 2) / 2));
