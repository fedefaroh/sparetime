// A Lamplight house with its front taken off, like a doll's house: its rooms and what's in them, the walls between, and the light
// going along them from every lamp. The rules are in lamplight.js. No React.
import { drawLantern, drawRoof, grainOf, homeOf } from "./lamp-homes.js";
import { drawNight, drawTree, starsOf, twinkle } from "./lamp-lane.js";
import { LAMP, NONE, ROOM } from "./lamplight.js";
import { Light } from "./night-drive-light.js";
import { seeded } from "./pixel-buffer.js";

const HEADROOM = 130; // how far down the stars over the cart go
const OWN = {
  cottages: ["bed", "table", "stove", "plant", "clock", "shelf", "armchair", "window", "cat", "stairs", "kettle"],
  street: ["counter", "jars", "till", "clock", "shelf", "window", "crates", "scales", "stairs", "plant", "hats"],
  farm: ["sacks", "barrel", "tools", "ladder", "stove", "window", "crates", "table", "bed", "churn", "cat"],
  hill: ["books", "desk", "globe", "window", "picture", "armchair", "clock", "stairs", "candles", "plant", "scope"],
  hotel: ["bed", "sidelamp", "bath", "wardrobe", "trunk", "picture", "mirror", "plant", "armchair", "window", "coats"],
};
/** Each thing on a sixteenth-of-a-room grid, up from its floor: box(x, up, w, h, how dark), dot(x, up, r, how dark), rule(x, up, x, up, how dark). */
const THINGS = {
  bed: (b) => { b(2, 0, 1, 6, 0.44); b(2, 1.4, 12, 1.4, 0.44); b(13, 0, 1, 4, 0.44); b(3, 2.8, 10, 1.6, 0.2); b(3.2, 4.2, 3, 1.2, 0.12); },
  table: (b) => { b(2.5, 4.6, 8.5, 0.9, 0.44); b(3.4, 0, 0.8, 4.6, 0.44); b(9.4, 0, 0.8, 4.6, 0.44); b(5.4, 5.5, 2.4, 1.8, 0.28); b(13, 0, 0.8, 7.4, 0.44); b(11.6, 3, 2.2, 0.8, 0.44); b(11.6, 0, 0.7, 3, 0.44); },
  stove: (b, d) => { b(4, 0.8, 7.5, 6, 0.42); b(5.2, 2, 5, 2.8, 0.24); b(3.6, 6.6, 8.3, 0.9, 0.46); b(9, 7.5, 1.5, 8.5, 0.36); d(5.6, 8.4, 1, 0.3); b(4, 0, 1, 0.8, 0.46); b(10.5, 0, 1, 0.8, 0.46); },
  plant: (b, d, l) => { b(6.2, 0, 3.8, 3, 0.42); b(5.8, 2.8, 4.6, 0.9, 0.46); for (const [x, y] of [[4, 9], [6.4, 11], [8.2, 12], [10.4, 10.6], [12, 8.4]]) { l(8.1, 3.6, x, y, 0.4); d(x, y, 0.9, 0.36); } },
  clock: (b, d, l) => { b(6, 0, 4.4, 12, 0.34); b(5.6, 11.6, 5.2, 1, 0.44); b(6.8, 1.6, 2.8, 5, 0.2); d(8.2, 9.4, 1.6, 0.04); l(8.2, 9.4, 8.2, 10.6, 0.5); l(8.2, 9.4, 9, 9.4, 0.5); d(8.2, 3.6, 0.6, 0.44); },
  shelf: (b) => { for (const y of [4.6, 8.6]) { b(3, y, 10, 0.8, 0.42); [1.6, 2.2, 1.4, 2.6, 1.8].forEach((t, i) => b(3.6 + i * 1.8, y + 0.8, 1.1, t, 0.2 + (i % 3) * 0.1)); } b(3.6, 0, 8.8, 2.6, 0.26); },
  armchair: (b) => { b(4, 1, 8, 3, 0.32); b(4, 4, 2.4, 5, 0.36); b(3.6, 8.4, 3, 1, 0.4); b(10.6, 3.6, 1.8, 2.4, 0.42); b(4.4, 0, 1, 1, 0.46); b(10.8, 0, 1, 1, 0.46); },
  window: (b) => { b(4.6, 5, 7, 7, 0.46); b(5.2, 5.6, 2.6, 5.8, 0.56); b(8.4, 5.6, 2.6, 5.8, 0.56); b(4, 4.2, 8.2, 0.9, 0.34); b(4, 5, 1.4, 7.4, 0.2); b(10.8, 5, 1.4, 7.4, 0.2); },
  cat: (b, d, l) => { b(4, 0, 8.6, 2, 0.2); b(6, 1.6, 4.4, 2.6, 0.5); d(6, 4.4, 1.2, 0.5); b(5, 5.4, 0.7, 0.9, 0.5); b(6.6, 5.4, 0.7, 0.9, 0.5); l(10.4, 2, 12, 4.4, 0.5); },
  stairs: (b) => { for (let i = 0; i < 6; i += 1) { b(1 + i * 2.4, 0, 2.5, (i + 1) * 2.1, 0.22); b(1 + i * 2.4, (i + 1) * 2.1 - 0.5, 2.6, 0.7, 0.44); } },
  kettle: (b, d) => { b(3, 0, 10, 4.4, 0.3); b(2.6, 4.2, 10.8, 0.9, 0.44); d(6.4, 6.6, 1.5, 0.4); b(7.8, 6.4, 1.6, 0.8, 0.4); b(10.6, 5, 1.4, 1.6, 0.2); b(4, 1, 3.6, 2.6, 0.2); b(8.6, 1, 3.6, 2.6, 0.2); },
  counter: (b) => { b(2, 0, 12, 5, 0.3); b(1.6, 4.8, 12.8, 1, 0.46); for (let i = 0; i < 3; i += 1) b(3 + i * 3.8, 1, 2.8, 2.8, 0.2); b(9.6, 5.8, 2.6, 2.2, 0.36); },
  jars: (b) => { for (const y of [3, 7.6]) { b(2.6, y, 10.8, 0.8, 0.44); for (let i = 0; i < 4; i += 1) { b(3.3 + i * 2.6, y + 0.8, 1.7, 2.2, 0.16 + ((i + y) % 3) * 0.08); b(3.5 + i * 2.6, y + 3, 1.3, 0.6, 0.46); } } },
  till: (b) => { b(2, 0, 12, 4.4, 0.26); b(1.6, 4.2, 12.8, 0.9, 0.44); b(5, 5, 6, 2.2, 0.4); b(6.2, 7, 4, 2.4, 0.3); b(6.8, 7.6, 2.8, 1.2, 0.08); },
  crates: (b) => { for (const [x, y] of [[2.6, 0], [8, 0], [5.2, 4.4]]) { b(x, y, 5, 4.2, 0.4); b(x + 0.6, y + 0.6, 3.8, 0.9, 0.18); b(x + 0.6, y + 2.6, 3.8, 0.9, 0.18); } },
  scales: (b, d, l) => { b(3, 0, 10, 3.4, 0.28); b(5.6, 3.4, 5, 0.9, 0.44); b(7.8, 4, 0.7, 6, 0.44); l(4.4, 9.6, 12, 9.6, 0.44); l(4.4, 9.6, 4.4, 7, 0.36); l(12, 9.6, 12, 7, 0.36); b(3, 6.2, 3, 0.9, 0.44); b(10.6, 6.2, 3, 0.9, 0.44); },
  hats: (b) => { b(3, 9.6, 10, 0.8, 0.42); for (const x of [3.8, 9]) { b(x, 10.4, 3.4, 0.7, 0.44); b(x + 0.7, 11, 2, 1.5, 0.44); } b(6, 0, 4.2, 6, 0.24); b(5.6, 5.8, 5, 0.8, 0.44); },
  sacks: (b, d) => { for (const [x, r] of [[4.6, 2.5], [10, 2.7]]) { d(x, 2.4, r, 0.32); b(x - 1, 4.6, 2, 1.4, 0.42); } d(7.4, 6.6, 2, 0.26); b(6.8, 8.4, 1.5, 1.1, 0.42); },
  barrel: (b) => { b(4, 0, 7.6, 8.4, 0.32); b(3.6, 1.4, 8.4, 1, 0.46); b(3.6, 5.8, 8.4, 1, 0.46); b(7.4, 2.8, 1, 1.4, 0.5); },
  tools: (b, d, l) => { b(3, 11, 10, 0.7, 0.42); l(4.6, 11, 4.6, 3, 0.4); b(3.6, 1.6, 2.2, 2.4, 0.4); l(8, 11, 8, 3.4, 0.4); b(6.4, 2.6, 3.4, 0.8, 0.4); for (const x of [6.6, 7.9, 9.2]) b(x, 1, 0.5, 1.8, 0.4); l(11.6, 11, 11.6, 5, 0.4); b(10.4, 4, 2.6, 1.6, 0.44); },
  ladder: (b) => { b(4.6, 0, 0.9, 15, 0.4); b(10, 0, 0.9, 15, 0.4); for (let i = 0; i < 5; i += 1) b(5, 1.6 + i * 2.8, 5.4, 0.8, 0.36); },
  churn: (b) => { b(5, 0, 5.4, 7, 0.34); b(6, 7, 3.4, 1.8, 0.3); b(5.4, 8.6, 4.6, 0.9, 0.46); b(5, 3.4, 5.4, 0.7, 0.46); },
  books: (b) => { b(2.6, 0, 0.8, 13, 0.44); b(12.8, 0, 0.8, 13, 0.44); for (let j = 0; j < 3; j += 1) { b(2.6, 0.4 + j * 4.2, 11, 0.7, 0.44); for (let i = 0; i < 6; i += 1) b(3.6 + i * 1.5, 1.1 + j * 4.2, 1.1, 2 + ((i * 3 + j) % 3) * 0.5, 0.16 + ((i + j * 2) % 4) * 0.08); } },
  desk: (b, d, l) => { b(2, 4.6, 11, 0.9, 0.44); b(2.6, 0, 3.4, 4.6, 0.32); b(12, 0, 0.8, 4.6, 0.44); b(7, 5.5, 3.6, 0.6, 0.1); l(4, 5.5, 5.4, 9, 0.4); b(4.8, 8.6, 2.8, 1.2, 0.4); },
  globe: (b, d) => { b(5.6, 0, 5, 0.9, 0.44); b(7.6, 0.8, 1, 3, 0.44); d(8.1, 7, 3.1, 0.3); d(7.2, 7.8, 1.2, 0.16); d(9.4, 6, 0.8, 0.16); },
  picture: (b, d) => { b(3.6, 6, 9, 6.6, 0.44); b(4.4, 6.8, 7.4, 5, 0.1); d(10, 10.4, 0.8, 0.34); b(4.4, 6.8, 7.4, 1.8, 0.28); b(3, 0, 10, 3, 0.24); b(2.6, 2.8, 10.8, 0.8, 0.42); },
  candles: (b) => { b(3, 0, 10, 5, 0.26); b(2.4, 4.8, 11.2, 1, 0.42); for (const x of [4, 7.4, 10.8]) { b(x, 5.8, 1.2, 3.2, 0.12); b(x + 0.3, 9, 0.6, 1, 0.4); } },
  scope: (b, d, l) => { l(8, 6, 5, 0, 0.44); l(8, 6, 11, 0, 0.44); l(8, 6, 8, 0, 0.44); for (const o of [0, 0.7, 1.4]) l(3.6, 5 + o, 12.4, 10 + o, 0.42); },
  sidelamp: (b) => { b(5, 0, 6, 4.4, 0.3); b(4.6, 4.2, 6.8, 0.8, 0.44); b(7.6, 5, 0.9, 3, 0.44); b(5.8, 7.8, 4.6, 2.8, 0.24); b(7.4, 2, 1.2, 0.7, 0.46); },
  bath: (b) => { b(2.4, 1.4, 11, 3.8, 0.2); b(1.8, 5, 12.2, 0.9, 0.42); b(3.4, 0, 1.2, 1.4, 0.46); b(11, 0, 1.2, 1.4, 0.46); b(12.2, 5.8, 0.8, 3, 0.42); b(10.6, 8.2, 2.4, 0.8, 0.42); },
  wardrobe: (b) => { b(3.4, 0.6, 9, 11.4, 0.34); b(3, 11.8, 9.8, 1, 0.46); b(7.7, 0.8, 0.6, 11, 0.5); b(6.6, 5.6, 0.6, 1.4, 0.1); b(8.9, 5.6, 0.6, 1.4, 0.1); },
  trunk: (b) => { b(2.8, 0, 10.4, 5.4, 0.32); b(2.8, 3.4, 10.4, 0.7, 0.46); b(4.4, 0, 1.1, 5.4, 0.46); b(10.4, 0, 1.1, 5.4, 0.46); b(7.3, 2.8, 1.5, 1.6, 0.1); b(5, 5.4, 6, 2.4, 0.24); },
  mirror: (b) => { b(5, 3.6, 6, 9, 0.44); b(5.8, 4.4, 4.4, 7.4, 0.08); b(4, 0, 8, 2.6, 0.3); b(3.6, 2.4, 8.8, 0.8, 0.44); },
  coats: (b) => { b(2.6, 10.8, 10.8, 0.8, 0.42); for (const [x, t] of [[3.4, 6.4], [6.8, 7.6], [10.2, 5.4]]) { b(x, 10.8 - t, 2.6, t, 0.36); b(x + 0.8, 10.6, 1, 0.8, 0.44); } },
};
export const THING_NAMES = Object.keys(THINGS);
/** One thing in a room `s` across: how dark each of its pixels is. */
export function drawThing(name, s) {
  const p = new Light(s, s), u = s / 16, floor = s - Math.max(2, Math.round(s * 0.1)), X = (a) => Math.round(a * u), Y = (b) => floor - Math.round(b * u);
  THINGS[name]((x, y, w, h, v) => p.rect(X(x), Y(y + h), Math.max(1, X(x + w) - X(x)), Math.max(1, Y(y) - Y(y + h)), v), (x, y, r, v) => p.disc(X(x), Y(y), Math.max(0.6, r * u), v), (a, b, c, d, v) => p.line(X(a), Y(b), X(c), Y(d), v));
  return p.level;
}
/** What's in each room: never the same thing in two rooms side by side. */
export function thingsIn({ plan, size }, place, id) {
  const own = OWN[place], random = seeded(id.length * 91 + id.charCodeAt(id.length - 1) * 7), found = [];
  for (let at = 0; at < plan.length; at += 1) { if (plan[at] !== ROOM) { found.push(null); continue; } const near = [at % size ? found[at - 1] : null, at % size > 1 ? found[at - 2] : null, found[at - size]]; let pick = Math.floor(random() * own.length); while (near.includes(own[pick])) pick = (pick + 1) % own.length; found.push(own[pick]); }
  return found;
}

/** Everything outside the open house: the night, its own roof, the walls it stands in, and the ground. */
export function drawOutside(plan, id, lights = []) {
  const { w, h, board, thick, roof, ground, shape, things } = plan, p = new Light(w, h), wide = shape === "wide", { wall } = homeOf(id), sky = shape === "narrow" ? board.y + Math.round(board.h * 0.7) : ground;
  drawNight(p, w, sky, { from: 34, seed: id.charCodeAt(id.length - 1) % 7, lights, moon: wide ? [(board.x + board.w + thick + things.x) / 2 / w, 0.09, 8] : [0.07, 0.05, 4] });
  if (sky < h) p.rect(0, sky, w, h - sky, 0.1);
  const random = seeded(id.charCodeAt(0) + id.charCodeAt(id.length - 1) * 3), [left, right] = [board.x - thick, board.x + board.w + thick];
  if (wide) for (let x = 6; x < w; x += 15 + random() * 26) if (x < left - 10 || x > right + 10) drawTree(p, Math.round(x), ground, Math.round(30 + random() * 46), 0.045);
  const stars = starsOf(w, Math.max(20, sky * 0.55), 77).filter(({ x, y }) => y > 35 && (y < roof.y - roof.h || x < left - 4 || x > right + 4));
  const chimney = drawRoof(p, id, left, roof.y + 1, right - left, roof.h);
  p.rect(left - 1, board.y - thick, right - left + 2, board.h + thick * 2, 0.02); p.rect(left, board.y - thick, right - left, board.h + thick * 2, (x, y) => ({ plaster: 0.3, brick: 0.22, stone: 0.25, board: 0.18 })[wall] + grainOf(wall, x + 400, y + 400, 1) * 0.06); p.rect(board.x - 1, board.y - 1, board.w + 2, board.h + 2, 0.02);
  if (ground < h) p.rect(0, ground, w, h - ground, (x, y) => (y === ground ? 0.28 : 0.1 + ((x * 7 + y * 13) % 19 === 0 ? 0.1 : 0)));
  if (wide) for (let x = 0; x < w; x += 1) { if ((x * 7) % 5 < 2) p.set(x, ground - 1, 0.2); if ((x * 11) % 17 === 0) p.set(x, ground - 2, 0.2); }
  if (things) for (const { x, y, v } of starsOf(w, HEADROOM, 78)) if (x > things.x && y > 38) p.set(x, y, v);
  return { out: p, stars, chimney };
}

/** The living part of the open house: the rooms, and a margin round them for the light that falls out of its windows. */
export function createHouse({ plan, house, place, id, out, stars, chimney }) {
  const { size: n } = house, { cell: s, board } = plan, floor = Math.max(2, Math.round(s * 0.1)), things = thingsIn(house, place, id), M = 4;
  const area = { x: 0, y: 34, w: plan.things ? plan.things.x - 2 : plan.shape === "low" ? plan.panel.x - 2 : plan.w, h: (plan.shape === "narrow" ? plan.panel.y - 2 : plan.h) - 34 }, p = new Light(area.w, area.h), ox = board.x - area.x, oy = board.y - area.y;
  const under = new Float32Array(area.w * area.h); for (let y = 0; y < area.h; y += 1) for (let x = 0; x < area.w; x += 1) under[y * area.w + x] = out.level[(y + area.y) * out.width + x + area.x]; // what the room already shows there
  const inside = stars.map((star) => ({ ...star, x: star.x - area.x, y: star.y - area.y })).filter(({ x, y }) => x < area.w && y >= 0 && y < area.h);
  const papers = { cottages: (x) => (x % 5 === 0 ? 0.05 : 0), street: (x, y) => ((x >> 2) + (y >> 2)) % 2 ? 0.03 : 0, farm: (x) => (x % 6 === 0 ? 0.08 : 0), hill: (x, y) => ((x % 6 === 0 && y % 6 === 0) || (x % 6 === 3 && y % 6 === 3) ? 0.09 : 0), hotel: (x) => (x % 7 < 2 ? 0.05 : 0) }, paper = papers[place];
  const dark = new Float32Array(n * n * s * s), lit = new Float32Array(n * n * s * s), drawn = {};
  for (let at = 0; at < n * n; at += 1) {
    if (!things[at]) continue; const thing = (drawn[things[at]] ??= drawThing(things[at], s)), flip = (at * 7) % 3 === 0;
    for (let y = 0; y < s; y += 1) for (let x = 0; x < s; x += 1) {
      const ink = thing[y * s + (flip ? s - 1 - x : x)], i = at * s * s + y * s + x, base = y >= s - floor, line = y === s - floor;
      if (x === 0 || y === s - 1) { dark[i] = 0.05; lit[i] = 0.4; continue; }
      const back = paper(x, y) + ink; dark[i] = line ? 0.09 : base ? 0.17 : 0.215 - Math.min(0.15, back * 0.28); lit[i] = line ? 0.5 : base ? 0.76 : 0.98 - back * 1.05;
    }
  }
  const level = new Float32Array(n * n), goal = new Float32Array(n * n), starts = new Float32Array(n * n); let look = null, marks = "", people = [], shown = false, last = 0; const waves = {};
  const at2 = (at) => [ox + (at % n) * s, oy + Math.floor(at / n) * s], far = (a, b) => Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n));
  const rooms = house.rooms;
  return {
    area, things,
    set(nextMarks, nextLook, now, quiet) {
      if (shown && nextMarks === marks) return;
      const lamps = rooms.filter((at) => nextMarks[at] === LAMP), changed = rooms.filter((at) => (nextMarks[at] === LAMP) !== (marks[at] === LAMP));
      for (const at of rooms) {
        const near = lamps.filter((lamp) => lamp === at || house.sees[at].includes(lamp)).map((lamp) => far(at, lamp)), to = near.length ? 1 - Math.min(0.13, Math.min(...near) * 0.02) : 0;
        if (to !== goal[at] || !shown) { goal[at] = to; starts[at] = now + (shown && changed.length ? Math.min(...changed.map((one) => far(at, one))) * 0.035 : 0); if (!shown || quiet) level[at] = to; }
      }
      if (nextLook.solved && !look?.solved) { const random = seeded(id.charCodeAt(id.length - 1) * 5), free = rooms.filter((at) => nextMarks[at] !== LAMP && !["stairs", "bath", "bed"].includes(things[at])); people = []; for (let i = 0; i < Math.round(n * 0.7) && free.length; i += 1) { const [at] = free.splice(Math.floor(random() * free.length), 1); people.push({ at, kind: Math.floor(random() * 3), from: now + 0.5 + i * 0.16, turn: random() * 6 }); } } else if (!nextLook.solved) people = [];
      [marks, look, shown] = [nextMarks, nextLook, true];
    },
    home: (at) => people.some((one) => one.at === at),
    wave(at, now) { waves[at] = now; },
    /** `hold`: { at, reach } where a lamp in the hand would go. `ring`: the rooms a hint means, and what it goes by. Returns whether anything's still changing. */
    paint(target, time, quiet, { hold = null, ring = null, lifted = null } = {}) {
      const pass = Math.min(0.1, Math.max(0, time - last)); last = time; let moving = false;
      p.level.set(under); twinkle(p, inside, quiet ? 1 : time);
      const t = quiet ? 1 : time, anyLit = rooms.some((at) => goal[at]);
      if (chimney.smokes && anyLit) for (let i = 0; i < 5; i += 1) { const up = (t * 0.13 + i / 5) % 1; p.disc(chimney.x - area.x + Math.sin(up * 5 + i) * 3 + up * 9, chimney.y - area.y - up * 22, 1 + up * 3.4, 0.26 - up * 0.13); }
      for (const at of rooms) {
        if (level[at] !== goal[at]) { if (quiet) level[at] = goal[at]; else { moving = true; if (time >= starts[at]) { const gap = goal[at] - level[at], go = pass * 7; level[at] = Math.abs(gap) <= go ? goal[at] : level[at] + Math.sign(gap) * go; } } }
        const [x, y] = at2(at), from = at * s * s, more = hold && level[at] < 0.5 ? (hold.at === at ? 0.17 : hold.reach?.includes(at) ? 0.075 : 0) : 0, v = Math.min(1, level[at] + more), clash = look.clashes.has(at), busy = marks[at] === LAMP && at !== lifted ? 0.72 : marks[at] === NONE && !look.solved ? 0.45 : 0;
        for (let j = 0; j < s; j += 1) for (let i = 0; i < s; i += 1) { const a = from + j * s + i, value = dark[a] + (lit[a] - dark[a]) * v, plain = i && j < s - floor ? 0.2 + 0.77 * v : value; p.level[(y + j) * area.w + x + i] = value + (plain - value) * busy - (clash && (i + j) % 6 < 2 ? 0.42 : 0); }
      }
      // The walls: solid, with the numbers on plates screwed to them.
      for (let at = 0; at < n * n; at += 1) {
        const c = house.plan[at]; if (c === ROOM) continue; const [x, y] = at2(at), course = Math.max(4, Math.round(s / 5)), long = course * 2 + 2;
        p.rect(x, y, s, s, (a, b) => { const r = Math.floor((b - y) / course); return (b - y) % course === 0 || (a - x + r * (course + 1)) % long === 0 ? 0.11 : 0.035; });
        if (c === "#") continue;
        const k = Math.max(2, Math.floor((s * 0.62) / 5)), pw = Math.min(s - 2, 3 * k + Math.max(4, Math.round(s * 0.3))), ph = Math.min(s - 2, 5 * k + Math.max(4, Math.round(s * 0.22))), px = x + ((s - pw + 1) >> 1), py = y + ((s - ph + 1) >> 1), done = look.done.has(at), over = look.over.has(at);
        p.rect(px - 1, py - 1, pw + 2, ph + 2, 0.02); p.rect(px, py, pw, ph, done ? 0.13 : over ? (a, b) => ((a + b) % 6 < 3 ? 0.99 : 0.35) : 0.76); if (over) p.rect(px + 2, py + 2, pw - 4, ph - 4, 0.99);
        if (s > 24) for (const a of [px + 1, px + pw - 2]) for (const b of [py + 1, py + ph - 2]) p.set(a, b, done ? 0.4 : 0.1); p.text(px + ((pw - 3 * k + 1) >> 1), py + ((ph - 5 * k + 1) >> 1), c, done ? 0.5 : 0.02, k);
      }
      // Whoever lives here comes back when every room is lit.
      for (const { at, kind, from, turn } of people) { if (!quiet && time < from) { moving = true; continue; } const [x, y] = at2(at), up = quiet ? 1 : Math.min(1, (time - from) * 3); if (up < 1) moving = true; const waved = waves[at] !== undefined && time - waves[at] < 1.8; if (waved && !quiet) moving = true; person(p, x + s * 0.5, y + s - floor - (waved && !quiet ? Math.round(Math.abs(Math.sin(time * 9)) * s * 0.05) : 0), (s - floor) * (kind === 2 ? 0.56 : 0.76) * up, kind, waved ? (quiet ? 1 : Math.sin(time * 14)) : null, quiet ? 0 : Math.sin(time * 0.9 + turn)); }
      for (const at of rooms) {
        const [x, y] = at2(at);
        if (marks[at] === LAMP && at !== lifted) { const high = Math.round(s * 0.7); p.glow(x + s / 2, y + s * 0.6, s * 0.6, 0.35); drawLantern(p, x + s / 2, y + s - floor, high, 1 + (quiet ? 0 : Math.sin(time * 9 + at) * 0.07), 0.01); }
        if (marks[at] === NONE && !look.solved) { const r = Math.max(2, Math.round(s * 0.15)), v = level[at] > 0.5 ? 0.25 : 0.82, [cx, cy] = [x + (s >> 1), y + (s >> 1)], thick = s > 26 ? 2 : 1; for (let i = -r; i <= r; i += 1) if ((i * 7 + at) % 11 !== 0) { p.rect(cx + i, cy + i, thick, thick, v); p.rect(cx - i, cy + i, thick, thick, v); } }
      }
      if (hold && marks[hold.at] === ROOM && house.plan[hold.at] === ROOM) { const [x, y] = at2(hold.at), high = Math.round(s * 0.7), ghost = new Light(s, s); ghost.level.fill(-1); drawLantern(ghost, s / 2, s - floor, high, 0, 0); for (let j = 0; j < s; j += 1) for (let i = 0; i < s; i += 1) if (ghost.level[j * s + i] === 0 && (i + j) % 2 === 0) p.set(x + i, y + j, level[hold.at] > 0.5 ? 0.35 : 0.75); }
      if (ring) for (const [list, dotted] of [[ring.squares, false], [ring.squares.includes(ring.at) ? [] : [ring.at], true]]) for (const at of list) { if (at === undefined) continue; const [x, y] = at2(at), phase = quiet ? 0 : Math.floor(time * 5); for (let i = 0; i < s; i += 1) for (const o of [0, 1, 2]) { const on = dotted ? (i >> 1) % 2 === 0 : ((i + phase) >> 2) % 3 !== 0, v = o === 2 ? 0.01 : on ? 0.99 : 0.01; if (i < o || i > s - 1 - o) continue; p.set(x + i, y + o, v); p.set(x + i, y + s - 1 - o, v); p.set(x + o, y + i, v); p.set(x + s - 1 - o, y + i, v); } }
      // Light through the windows in the end walls, out over the grass.
      for (let row = 0; row < n; row += 1) for (const [at, side] of [[row * n, -1], [row * n + n - 1, 1]]) { if (house.plan[at] !== ROOM || level[at] < 0.3 || plan.thick < 5) continue; const y = oy + row * s + Math.round(s * 0.28), tall = Math.round(s * 0.36), x = side < 0 ? ox - 1 : ox + n * s, reach = Math.min(26, side < 0 ? x : area.w - x - plan.thick); p.rect(side < 0 ? x - plan.thick : x, y, plan.thick + 1, tall, 0.98 * level[at]); for (let i = 1; i < reach; i += 1) for (let j = 0; j < tall + i * 0.5; j += 1) p.add(side < 0 ? x - plan.thick - i : x + plan.thick + i, y + j + Math.round(i * 0.35), 0.3 * level[at] * (1 - i / reach)); }
      p.onto(target); return moving;
    },
  };
}
function person(p, x, foot, tall, kind, wave, sway) {
  const u = tall / 16, box = (a, b, w, h, v = 0.03) => p.rect(Math.round(x + a * u), Math.round(foot - (b + h) * u), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(h * u)), v), lean = Math.round(sway * 0.6) * 0.4;
  if (kind === 1) p.shape([[x - 3.4 * u, foot], [x + 3.4 * u, foot], [x + 1.6 * u, foot - 9 * u], [x - 1.6 * u, foot - 9 * u]], 0.03); else { box(-2, 0, 1.6, 4); box(0.5, 0, 1.6, 4); box(-2.4, 3.6, 4.8, 6.4); }
  box(-2.2, 9, 4.4, 1.6); box(-1.8 + lean, 10.8, 3.6, 3.8); if (kind === 0) box(-2.6 + lean, 14.2, 5.2, 1); if (kind === 1) box(-2.3 + lean, 12.6, 1.4, 3);
  box(-3.4, 4.6, 1.2, 5); if (wave === null) box(2.2, 4.6, 1.2, 5); else { const tip = 5.6 + wave * 1.6; for (const o of [0, 1]) p.line(Math.round(x + 2 * u) + o, Math.round(foot - 9 * u), Math.round(x + tip * u) + o, Math.round(foot - 15.5 * u), 0.03); box(tip - 0.8, 15, 2.2, 2); }
}
