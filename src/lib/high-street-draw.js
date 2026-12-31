// The town, drawn: High Street and Station Road side by side, two rows of shopfronts each, with the railway between and a pavement all the way round. What each shop looks like says who has it and how it's doing.
import { Light } from "./night-drive-light.js";
import { athlete, LOOKS } from "./sports-ground-athletes.js";
import { limb, speck, mix } from "./sports-ground-people.js";
import { cat } from "./sports-ground-oval.js";
import { FAR, PLACES, ROUND, isIn, nextDoor, ratesAt } from "./high-street-rules.js";
import { BRIDGE, LINE, ROAD_COATS, ROAD_FACES, ROAD_FRONTS, ROAD_GOODS, ROAD_OUTSIDE, boards, gates, market, notices, office, rails, signalBox, station, train } from "./high-street-road.js";
import { wideOf, write } from "./high-street-letters.js";
export const WIDE = 1280,
  HIGH = 330;
const LANE = 52,
  STEP = 67,
  OVER = 692, // where Station Road starts
  EACH = 8, // places along each side of each street

  BACK = 136,
  FRONT = 282;
export { BACK as FAR_BASE, FRONT as NEAR_BASE, LINE };
const ease = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** People who aren't at The Sports Ground, and what everybody wears here. */
export const FACES = {
  ...LOOKS,
  ...ROAD_FACES,
  Tomas: { skin: 0.46, hair: 0.08, style: "curls", beard: 0.1 },
  Odile: { skin: 0.72, hair: 0.06, style: "scarf", hat: 0.92 },
  Ottoline: { skin: 0.8, hair: 0.94, style: "curls", glasses: true, frame: 0.05 },
  Felix: { skin: 0.74, hair: 0.7, style: "bald", glasses: true, frame: 0.06 },
  Ida: { skin: 0.36, hair: 0.05, style: "bun", glasses: true },
  Rosa: { skin: 0.56, hair: 0.1, style: "tail" },
  Clare: { skin: 0.78, hair: 0.3, style: "bun" },
  Abel: { skin: 0.4, hair: 0.6, style: "cap", hat: 0.08, beard: 0.6 },
};
const COATS = {
  ...ROAD_COATS,
  Sid: [0.92, 0.3],
  Hal: [0.5, 0.8],
  Jack: [0.16, 0.5],
  Otto: [0.96, 0.5],
  Ines: [0.24, 0.8],
  Tomas: [0.38, 0.8],
  Nell: [0.88, 0.4],
  Odile: [0.12, 0.95],
  Ottoline: [0.55, 0.2],
  Felix: [0.2, 0.7],
  Ida: [0.96, 0.7],
  Vera: [0.2, 0.9],
  Rosa: [0.78, 0.2],
  Clare: [0.1, 0.9],
  Joan: [0.42, 0.9],
  Amos: [0.72, 0.3],
  Peg: [0.94, 0.3],
  Abel: [0.14, 0.7],
};
export const coat = (name) => {
  const [shirt, trim] = COATS[name] ?? [0.5, 0.2];
  return { shirt, trim, shorts: 0.13, socks: 0.13, long: true };
};
export function face(name, size = 72) {
  const p = new Light(size, size);
  p.rect(0, 0, size, size, (x, y) => 0.13 + 0.3 * Math.exp(-((x - size / 2) ** 2 + (y - size * 0.55) ** 2) / (size * size * 0.14)));
  athlete(p, size / 2, size * 2.55, size * 2.35, coat(name), { ...FACES[name], tall: 1 }, { view: "front" });
  return p;
}
export function wireless() {
  const p = new Light(72, 72);
  p.rect(0, 0, 72, 72, 0.13);
  limb(p, 50, 22, 62, 8, 2, 0.6);
  p.rect(10, 22, 52, 36, 0.62);
  p.rect(10, 22, 52, 3, 0.85);
  p.rect(14, 29, 26, 24, (x, y) => (y % 4 < 2 ? 0.14 : 0.4));
  p.rect(44, 29, 14, 8, 0.95);
  p.rect(50, 29, 1, 8, 0.1);
  p.disc(51, 47, 5, 0.18);
  p.disc(51, 47, 2, 0.8);
  return p;
}

/** Whose is whose: four cloths. `u` and `v` count in little squares. */
export const cloth = (who, x, y, s = 4) => {
  const [u, v] = [Math.floor(x / s), Math.floor(y / s)];
  return who === 0 ? (u & 1 ? 0.08 : 0.98) : who === 1 ? ((u + v) & 1 ? 0.12 : 0.72) : who === 2 ? (((x % (s * 2)) - s) ** 2 + ((y % (s * 2)) - s) ** 2 < s * s * 0.42 ? 0.98 : 0.13) : 0.99;
};
export function swatch(who, w = 44, h = 28) {
  const p = new Light(w, h);
  p.rect(0, 0, w, h, 0.03);
  p.rect(2, 2, w - 4, h - 4, (x, y) => cloth(who, x - 2, y - 2, 6));
  return p;
}

export const LINED = EACH + 1; // the crossing
const HALT = ROUND - LINED; // the station
/** Where a place is: the middle of its front, and where somebody stands. */
export function spot(at) {
  if (at === 0) return { x: 26, y: 236, box: [2, 92, 48, 150] };
  if (at === FAR) return { x: WIDE - 26, y: 236, box: [WIDE - 50, 164, 48, 78] };
  const back = at < FAR;
  if (at === LINED) return { x: 611, y: 149, box: [589, 56, 102, 96] };
  if (at === HALT) return { x: 676, y: 297, box: [589, 188, 102, 112] };
  // How far along from the left, and which side of the line.
  const along = (back ? at : ROUND - at) - 1;
  const x = (along < EACH ? LANE + STEP * along : OVER + STEP * (along - LINED)) + 33.5;
  return { x, y: back ? 149 : 297, box: [x - 33, back ? 42 : 188, 66, back ? 110 : 112] };
}
export const placeAt = (x, y) =>
  PLACES.findIndex((_, i) => {
    const [a, b, w, h] = spot(i).box;
    return x >= a && x < a + w && y >= b && y < b + h;
  });
/** Somewhere along the pavement, `far` places round from the clock. */
export function along(far) {
  const from = ((Math.floor(far) % ROUND) + ROUND) % ROUND,
    t = far - Math.floor(far);
  const a = spot(from),
    b = spot((from + 1) % ROUND);
  const corner = { 0: [26, 149], [FAR - 1]: [WIDE - 26, 149], [FAR]: [WIDE - 26, 297], [ROUND - 1]: [26, 297] }[from];
  if (!corner) return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), dir: Math.sign(b.x - a.x) };
  const one = Math.hypot(corner[0] - a.x, corner[1] - a.y),
    two = Math.hypot(b.x - corner[0], b.y - corner[1]),
    d = t * (one + two);
  return d < one
    ? { x: mix(a.x, corner[0], d / one), y: mix(a.y, corner[1], d / one), dir: Math.sign(corner[0] - a.x) || 1 }
    : { x: mix(corner[0], b.x, (d - one) / two), y: mix(corner[1], b.y, (d - one) / two), dir: Math.sign(b.x - corner[0]) || 1 };
}

/** What's in the window, about 30 across and 17 up from the sill. */
export const GOODS = {
  ...ROAD_GOODS,
  barber: (p, x, y, n) => {
    p.rect(x + 3, y - 14, 9, 12, 0.7);
    p.rect(x + 4, y - 13, 7, 10, 0.3);
    p.rect(x + 18, y - 9, 7, 3, 0.5);
    p.rect(x + 23, y - 14, 2, 8, 0.5);
    p.rect(x + 20, y - 6, 2, 6, 0.6);
    if (n) for (let i = 0; i < 4; i += 1) p.rect(x + 13 + (i & 1) * 2, y - 4 - i, 2, 4, 0.2 + i * 0.2);
  },
  honey: (p, x, y, n) => {
    for (let r = 0; r <= (n ? 1 : 0); r += 1)
      for (let i = 0; i < 5; i += 1) {
        p.rect(x + 1 + i * 6, y - 6 - r * 8, 5, 6, 0.55);
        p.rect(x + 1 + i * 6, y - 7 - r * 8, 5, 2, 0.95);
      }
  },
  iron: (p, x, y, n) => {
    limb(p, x + 4, y - 1, x + 4, y - 14, 1.5, 0.6);
    p.rect(x + 1, y - 15, 7, 3, 0.7);
    limb(p, x + 13, y - 1, x + 13, y - 13, 1.5, 0.55);
    p.rect(x + 10, y - 4, 6, 4, 0.7);
    if (n) {
      p.disc(x + 23, y - 6, 5, 0.6);
      p.disc(x + 23, y - 6, 3, 0.15);
    }
  },
  bakery: (p, x, y, n) => {
    for (let i = 0; i < 4; i += 1) {
      p.rect(x + 1 + i * 7, y - 4, 6, 4, 0.72);
      p.rect(x + 2 + i * 7, y - 5, 4, 1, 0.9);
    }
    if (n) {
      p.rect(x + 9, y - 11, 13, 6, 0.95);
      p.rect(x + 12, y - 15, 7, 4, 0.85);
      p.rect(x + 15, y - 17, 1, 2, 0.6);
    }
  },
  post: (p, x, y, n) => {
    p.rect(x + 2, y - 9, 11, 8, 0.72);
    limb(p, x + 7, y - 9, x + 7, y - 2, 1, 0.2);
    p.rect(x + 2, y - 6, 11, 1, 0.2);
    if (n) {
      p.rect(x + 16, y - 6, 12, 5, 0.6);
      p.rect(x + 18, y - 12, 8, 6, 0.85);
    }
  },
  radio: (p, x, y, n) => {
    p.rect(x + 2, y - 9, 13, 9, 0.62);
    p.rect(x + 4, y - 7, 5, 5, 0.15);
    p.rect(x + 10, y - 7, 4, 2, 0.98);
    if (n) {
      p.disc(x + 23, y - 9, 5, 0.6);
      p.disc(x + 23, y - 9, 2, 0.1);
      p.rect(x + 20, y - 4, 7, 4, 0.7);
    }
  },
  cheese: (p, x, y, n) => {
    p.rect(x + 2, y - 5, 11, 5, 0.9);
    p.rect(x + 2, y - 1, 11, 1, 0.5);
    p.shape(
      [
        [x + 15, y],
        [x + 27, y],
        [x + 27, y - 7],
      ],
      0.8,
    );
    if (n) {
      p.rect(x + 4, y - 9, 8, 4, 0.75);
      p.rect(x + 20, y - 13, 6, 5, 0.65);
    }
  },
  hats: (p, x, y, n) => {
    for (let i = 0; i < (n ? 3 : 2); i += 1) {
      const k = x + 2 + i * 10,
        up = i === 1 ? 7 : 3;
      p.rect(k + 3, y - up, 1, up, 0.4);
      p.rect(k, y - up - 2, 8, 2, 0.85 - i * 0.3);
      p.rect(k + 2, y - up - 6, 4, 4, 0.85 - i * 0.3);
    }
  },
  finch: (p, x, y, n) => {
    p.rect(x + 2, y - 8, 3, 8, 0.6);
    p.disc(x + 3, y - 10, 3, 0.85);
    p.rect(x + 9, y - 6, 8, 6, 0.42);
    p.rect(x + 11, y - 9, 4, 3, 0.7);
    if (n) {
      p.rect(x + 20, y - 13, 7, 13, 0.55);
      p.disc(x + 23.5, y - 9, 2, 0.95);
    }
  },
  books: (p, x, y, n) => {
    for (let r = 0; r <= (n ? 1 : 0); r += 1)
      for (let i = 0; i < 9; i += 1) {
        const tall = 4 + speck(i, r) * 4;
        p.rect(x + 1 + i * 3, y - tall - r * 8, 2, tall, 0.35 + speck(i, r + 9) * 0.6);
      }
  },
  chemist: (p, x, y, n) => {
    for (let i = 0; i < 3; i += 1) {
      p.disc(x + 5 + i * 9, y - 4, 3.4, 0.45 + i * 0.2);
      p.rect(x + 4 + i * 9, y - 10, 2, 4, 0.8);
    }
    if (n) {
      p.rect(x + 13, y - 16, 2, 6, 1);
      p.rect(x + 11, y - 14, 6, 2, 1);
    }
  },
  clocks: (p, x, y, n) => {
    p.disc(x + 7, y - 6, 5, 0.95);
    p.rect(x + 7, y - 9, 1, 4, 0.05);
    p.rect(x + 7, y - 6, 3, 1, 0.05);
    p.rect(x + 16, y - 13, 6, 13, 0.5);
    p.disc(x + 18.5, y - 10, 2, 0.95);
    if (n) {
      p.disc(x + 26, y - 12, 2.6, 0.9);
      p.disc(x + 26, y - 4, 2.6, 0.8);
    }
  },
  tea: (p, x, y, n) => {
    p.rect(x + 3, y - 6, 9, 6, 0.95);
    p.rect(x + 12, y - 5, 2, 2, 0.8);
    p.rect(x + 5, y - 8, 5, 1, 0.8);
    p.rect(x + 17, y - 3, 10, 3, 0.75);
    if (n) {
      p.rect(x + 18, y - 8, 8, 5, 0.95);
      p.rect(x + 26, y - 7, 2, 2, 0.8);
    }
  },
  regal: (p, x, y, n) => {
    p.rect(x + 1, y - 15, 12, 14, 0.85);
    p.rect(x + 2, y - 14, 10, 8, 0.25);
    p.disc(x + 7, y - 10, 2.4, 0.8);
    p.rect(x + 16, y - 15, 12, 14, n ? 0.85 : 0.4);
    p.rect(x + 17, y - 14, 10, 8, 0.14);
    limb(p, x + 18, y - 7, x + 26, y - 13, 1.4, 0.7);
  },
};
const tint = (o, v) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, typeof x === "number" && !["tall", "wide"].includes(k) ? x * v : x]));
/** What gets put out on the pavement once the sign's been painted. `x` is its middle and `y` the ground. */
const box = (p, x, y, w, h, tone) => {
  p.rect(x - w / 2, y - h, w, h, tone);
  p.rect(x - w / 2, y - h, w, 1, Math.min(1, tone * 1.4));
  p.rect(x - w / 2, y - h * 0.5, w, 1, tone * 0.5);
};
const OUTSIDE = {
  ...ROAD_OUTSIDE,
  barber: (p, x, y) => {
    p.rect(x - 3, y - 27, 6, 23, (c, r) => ((c + r) % 6 < 3 ? 0.98 : 0.12));
    p.disc(x, y - 29, 3, 0.9);
    p.rect(x - 4, y - 4, 8, 4, 0.2);
  },
  honey: (p, x, y) => {
    box(p, x, y, 14, 8, 0.4);
    for (let i = 0; i < 3; i += 1) p.disc(x - 4 + i * 4, y - 9, 2.2, i & 1 ? 0.9 : 0.68);
  },
  iron: (p, x, y) => {
    for (const [k, t] of [
      [-4, 0.55],
      [4, 0.75],
    ]) {
      p.shape(
        [
          [x + k - 4, y - 8],
          [x + k + 4, y - 8],
          [x + k + 3, y],
          [x + k - 3, y],
        ],
        t,
      );
      p.rect(x + k - 4, y - 9, 8, 1, 0.95);
    }
    limb(p, x + 6, y - 6, x + 9, y - 24, 1.4, 0.85);
  },
  bakery: (p, x, y) => {
    box(p, x, y, 14, 9, 0.44);
    for (let i = 0; i < 4; i += 1) limb(p, x - 5 + i * 3, y - 8, x - 6 + i * 4, y - 17, 2, 0.8 - (i & 1) * 0.14);
  },
  post: (p, x, y) => {
    p.rect(x - 5, y - 23, 10, 23, 0.24);
    p.rect(x - 6, y - 25, 12, 3, 0.36);
    p.disc(x, y - 25, 4, 0.36);
    p.rect(x - 3, y - 19, 6, 2, 0.02);
    p.rect(x - 3, y - 14, 6, 5, 0.94);
    p.rect(x - 6, y - 2, 12, 2, 0.1);
  },
  radio: (p, x, y) => {
    box(p, x, y, 13, 9, 0.5);
    p.disc(x - 1, y - 18, 6, 0.8);
    p.disc(x - 1, y - 18, 3, 0.2);
    limb(p, x + 2, y - 14, x + 4, y - 9, 1.6, 0.7);
  },
  cheese: (p, x, y) => {
    p.shape(
      [
        [x - 4, y - 14],
        [x + 4, y - 14],
        [x + 6, y],
        [x - 6, y],
      ],
      0.78,
    );
    p.rect(x - 3, y - 18, 6, 4, 0.86);
    p.rect(x - 4, y - 19, 8, 1, 0.98);
    p.rect(x - 5, y - 9, 10, 1, 0.4);
  },
  hats: (p, x, y) => {
    p.rect(x - 0.5, y - 27, 1.4, 27, 0.4);
    p.rect(x - 4, y - 1, 9, 1, 0.3);
    for (const [a, b, t] of [
      [0, -27, 0.96],
      [-4, -19, 0.2],
      [4, -14, 0.7],
    ]) {
      p.rect(x + a - 5, y + b, 10, 2, t);
      p.rect(x + a - 2, y + b - 4, 5, 4, t);
    }
  },
  finch: (p, x, y) => {
    p.rect(x - 5, y - 21, 2, 21, 0.5);
    p.rect(x - 5, y - 11, 11, 3, 0.62);
    p.rect(x + 4, y - 9, 2, 9, 0.5);
    p.rect(x - 5, y - 18, 8, 1, 0.5);
    p.rect(x - 1, y - 18, 6, 7, 0.86);
    p.disc(x + 2, y - 15, 1.4, 0.2);
  },
  books: (p, x, y) => {
    p.rect(x - 8, y - 12, 16, 9, 0.36);
    for (let i = 0; i < 7; i += 1) p.rect(x - 7 + i * 2, y - 18 + (i % 3), 2, 7, 0.4 + speck(i, 3) * 0.6);
    for (const k of [-5, 5]) {
      p.disc(x + k, y - 2, 2.4, 0.1);
      p.set(x + k, y - 2, 0.8);
    }
  },
  chemist: (p, x, y) => {
    p.shape(
      [
        [x - 7, y],
        [x - 5, y - 18],
        [x + 5, y - 18],
        [x + 7, y],
      ],
      0.94,
    );
    p.rect(x - 1, y - 15, 3, 10, 0.12);
    p.rect(x - 4, y - 12, 9, 3, 0.12);
  },
  clocks: (p, x, y) => {
    p.rect(x - 4, y - 30, 9, 30, 0.34);
    p.rect(x - 5, y - 31, 11, 2, 0.6);
    p.disc(x, y - 25, 3.4, 0.98);
    p.rect(x, y - 27, 1, 3, 0.04);
    p.rect(x - 2, y - 18, 5, 12, 0.12);
    p.rect(x, y - 17, 1, 8, 0.8);
    p.disc(x, y - 9, 1.5, 0.95);
  },
  tea: (p, x, y) => {
    p.rect(x - 8, y - 12, 16, 2, 0.98);
    p.rect(x - 7, y - 10, 14, 3, 0.74);
    p.rect(x - 0.5, y - 8, 1.6, 8, 0.4);
    p.rect(x - 4, y, 9, 1, 0.3);
    p.rect(x - 5, y - 16, 4, 4, 0.9);
    p.rect(x + 2, y - 15, 3, 3, 0.86);
    p.rect(x + 9, y - 15, 1.4, 15, 0.5);
    p.rect(x + 5, y - 7, 5, 1.4, 0.5);
  },
  regal: (p, x, y) => {
    p.rect(x - 6, y - 26, 13, 20, 0.94);
    p.rect(x - 5, y - 25, 11, 13, 0.2);
    p.disc(x, y - 19, 4, 0.75);
    p.rect(x - 3, y - 10, 8, 1, 0.3);
    for (const k of [-6, 6]) p.rect(x + k, y - 26, 1, 26, 0.5);
  },
};
/** Each front: [wall, how it's built, how high, the roof, how high that is, which side the door is]. */
export const FRONTS = {
  ...ROAD_FRONTS,
  barber: [0.5, "brick", 82, "flat", 6, 1],
  honey: [0.68, "beam", 78, "gable", 15, -1],
  iron: [0.34, "brick", 84, "slate", 12, 1],
  bakery: [0.74, "plain", 80, "gable", 16, -1],
  post: [0.44, "stone", 88, "flat", 7, 1],
  radio: [0.6, "brick", 80, "slate", 13, -1],
  cheese: [0.78, "beam", 78, "gable", 15, 1],
  hats: [0.62, "plain", 86, "slate", 10, -1],
  finch: [0.4, "brick", 78, "gable", 14, 1],
  books: [0.52, "beam", 82, "gable", 14, -1],
  chemist: [0.72, "stone", 84, "flat", 7, 1],
  clocks: [0.46, "brick", 80, "slate", 13, -1],
  tea: [0.76, "plain", 79, "gable", 15, 1],
  regal: [0.56, "stone", 90, "round", 10, -1],
};
/** One shopfront. Things that shine are kept in `glow` and put on after the daylight's been taken off. */
function front(p, id, short, mid, base, { owner, level, shut }, dark, glow) {
  const [wall, built, high, roof, up, doorSide] = FRONTS[id];
  const x = Math.round(mid - 32),
    w = 64,
    top = base - high;
  const open = owner !== null;
  const grain = (c, r) => (speck(c, r) - 0.5) * 0.035;
  p.rect(x, top, w, high, (c, r) => {
    const [a, b] = [c - x, r - top];
    let t = wall;
    if (built === "brick") t *= b % 5 === 0 || (a + (Math.floor(b / 5) & 1) * 5) % 10 === 0 ? 0.8 : 0.96 + speck(Math.floor((a + (Math.floor(b / 5) & 1) * 5) / 10), Math.floor(b / 5)) * 0.12;
    if (built === "stone") t *= b % 11 === 0 || (a + (Math.floor(b / 11) & 1) * 8) % 17 === 0 ? 0.84 : 1;
    if (built === "beam" && b < high - 54 && (a < 3 || a > 60 || (a > 30 && a < 34) || b < 3 || Math.abs(((a + b * 1.4) % 31) - 15) < 0)) t = 0.16;
    return t * (a < 1 || a > 62 ? 0.6 : 1) + grain(c, r);
  });
  // The roof, and a chimney.
  const slate = (c, r) => (r % 4 === 0 || (c + (Math.floor(r / 4) & 1) * 3) % 7 === 0 ? 0.15 : 0.25) + grain(c, r);
  const pot = x + (doorSide > 0 ? 9 : 46);
  if (roof !== "round" && roof !== "flat") {
    p.rect(pot, top - up - 3, 8, up + 2, 0.34);
    p.rect(pot - 1, top - up - 4, 10, 2, 0.5);
  }
  if (roof === "gable") {
    p.shape(
      [
        [x - 2, top],
        [x + 32, top - up],
        [x + 66, top],
      ],
      built === "beam" ? wall * 0.96 : wall,
    );
    for (const s of [-1, 1]) limb(p, x + 32, top - up, x + 32 + s * 34, top, 3, 0.18);
    p.disc(x + 32, top - up * 0.36, 2.4, 0.12);
  } else if (roof === "slate")
    p.shape(
      [
        [x - 1, top],
        [x + 7, top - up],
        [x + 57, top - up],
        [x + 65, top],
      ],
      slate,
    );
  else if (roof === "round") {
    p.shape(
      [
        [x, top],
        [x + 8, top - 6],
        [x + 20, top - up],
        [x + 44, top - up],
        [x + 56, top - 6],
        [x + 64, top],
      ],
      wall,
    );
    p.rect(x + 28, top - up + 3, 8, 6, 0.95);
  } else {
    p.rect(x - 1, top - up, 66, up, wall * 0.92);
    p.rect(x - 2, top - up, 68, 2, Math.min(1, wall * 1.35));
  }
  p.rect(x - 1, top, 66, 2, wall * 0.6);
  // Upstairs.
  for (const k of [13, 39]) {
    p.rect(x + k - 1, base - 76, 14, 17, wall > 0.6 ? 0.24 : 0.82);
    p.rect(x + k, base - 75, 12, 15, 0.1);
    p.rect(x + k + 5.5, base - 75, 1, 15, 0.5);
    p.rect(x + k, base - 68, 12, 1, 0.5);
    p.rect(x + k - 2, base - 60, 16, 2, 0.7);
    if (open) {
      p.rect(x + k, base - 75, 3, 13, 0.62);
      p.rect(x + k + 9, base - 75, 3, 13, 0.62);
      p.rect(x + k, base - 75, 12, 2, 0.7);
    }
    p.rect(x + k - 1, base - 78, 14, 1, Math.min(1, wall * 1.3));
    if (!shut && (level > 2 || (dark > 0.55 && speck(mid, k) > 0.45)))
      glow.push((q) => {
        for (const [a, b] of [
          [0, 0],
          [6.5, 0],
          [0, 8],
          [6.5, 8],
        ])
          q.rect(x + k + a, base - 75 + b, a ? 5.5 : 5, 7, level > 2 ? 0.86 : 0.5);
        if (open) {
          q.rect(x + k, base - 75, 2, 15, 0.4);
          q.rect(x + k + 10, base - 75, 2, 15, 0.4);
        }
      });
  }
  // The sign: bare, lettered, and then freshly painted.
  const fresh = level > 0;
  const words = wideOf(short, 1, 2);
  const letter = (q, tone) => {
    write(q, x + 32.5 - words / 2, base - 52, short, tone, 1, 2);
  };
  const sign = open ? (fresh ? 0.96 : 0.14) : 0.24,
    ink = open ? (fresh ? 0.03 : 0.8) : 0.62;
  p.rect(x + 1, base - 56, 62, 15, fresh ? 0.05 : sign * 0.6);
  p.rect(x + 2, base - 55, 60, 13, sign);
  if (open) {
    p.rect(x + 4, base - 54, 56, 1, fresh ? 0.5 : 0.34);
    p.rect(x + 4, base - 44, 56, 1, fresh ? 0.5 : 0.34);
  }
  letter(p, ink);
  if (!fresh && dark > 0.25) glow.push((q) => letter(q, mix(ink, open ? 0.62 : 0.4, dark)));
  if (fresh && dark > 0.25)
    glow.push((q) => {
      q.rect(x + 2, base - 55, 60, 13, mix(0.96, 0.84, dark));
      q.rect(x + 4, base - 54, 56, 1, 0.5);
      q.rect(x + 4, base - 44, 56, 1, 0.5);
      letter(q, 0.02);
    });
  // The door and the window.
  const door = doorSide > 0 ? x + 47 : x + 4,
    pane = doorSide > 0 ? x + 5 : x + 23;
  const wood = open ? 0.2 : 0.3;
  p.rect(door - 1, base - 31, 14, 31, 0.08);
  p.rect(door, base - 30, 12, 30, wood);
  p.rect(door + 2, base - 27, 8, 13, open ? 0.42 : 0.12);
  p.disc(door + (doorSide > 0 ? 2 : 10), base - 11, 1, 0.9);
  p.rect(pane - 2, base - 28, 38, 25, 0.1);
  p.rect(pane - 2, base - 4, 38, 4, wall * 0.7);
  p.rect(pane, base - 26, 34, 21, open ? 0.16 : 0.3);
  if (!open || shut) {
    p.rect(pane, base - 28, 34, 23, (c, r) => ((r - base + 60) % 4 === 0 ? 0.14 : 0.42));
    if (!open) {
      p.rect(pane + 3, base - 21, 28, 10, 0.95);
      p.text(pane + 5, base - 18, "TO LET", 0.06);
      p.rect(pane + 16, base - 23, 1, 2, 0.8);
    }
  } else {
    const lit = level > 1 || dark > 0.4;
    if (lit) p.rect(pane, base - 26, 34, 21, 0.38);
    const put = (q) => GOODS[id](q, pane + 2, base - 5, level > 1);
    put(p);
    if (lit)
      glow.push((q) => {
        const v = level > 1 ? 0.62 : 0.4;
        q.rect(pane, base - 26, 34, 21, (c, r) => v * (0.72 + 0.5 * (1 - (r - base + 26) / 21)));
        put(q);
        q.rect(door + 2, base - 27, 8, 13, v);
        q.glow(pane + 17, base + 5, 30, 0.34 * (level > 1 ? 1 : 0.5) * (0.35 + dark), base + 24);
      });
    if (level > 1) {
      p.rect(pane - 2, base - 5, 38, 4, 0.24);
      for (let i = 0; i < 9; i += 1) {
        p.disc(pane + 1 + i * 4, base - 6, 1.4, i & 1 ? 0.95 : 0.6);
      }
    }
  }
  p.rect(x, base - 2, 64, 2, wall * 0.42);
  p.rect(x - 1, base, 66, 4, (c, r) => p.level[r * p.width + c] * (0.62 + (r - base) * 0.09));
  // Whose it is: the awning, in their cloth.
  if (open) {
    const a = pane - 5;
    const drop = shut ? 5 : 11;
    const hang = (q, v) => {
      for (let r = 0; r < drop; r += 1) {
        const out = shut ? 0 : r * 0.32;
        q.rect(a - out, base - 40 + r, 44 + out * 2, 1, (c) => cloth(owner, c - a + 40, r) * v);
      }
      if (!shut) for (let i = 0; i < 12; i += 1) q.rect(a - 4 + i * 4.4, base - 29, 3, 2, cloth(owner, i * 4, 8) * v);
    };
    hang(p, 0.96);
    if (dark > 0.2) glow.push((q) => hang(q, mix(0.96, 0.68, dark)));
    p.rect(a - 1, base - 41, 46, 1, 0.04);
    if (!shut) p.rect(a - 1, base - 27, 46, 2, 0.06);
  }
  if (open && !shut) {
    p.rect(door, base - 30, 12, 30, 0.07);
    p.rect(doorSide > 0 ? door + 11 : door - 1, base - 30, 3, 30, 0.42);
    const name = PLACES.find((one) => one.id === id).keeper;
    const stand = (q, v) => athlete(q, door + 6, base + 1, 27, tint(coat(name), v), tint(FACES[name], v), { view: "front", arms: "hips" });
    stand(p, 1);
    if (dark > 0.25)
      glow.push((q) => {
        q.rect(door, base - 30, 12, 29, 0.36);
        stand(q, mix(1, 0.8, dark));
      });
  }
  if (level > 0 && !shut) {
    const at = doorSide > 0 ? x + 5 : x + 58;
    OUTSIDE[id](p, at, base + 9, doorSide > 0 ? 1 : -1);
    if (dark > 0.4 && level > 1) glow.push((q) => q.glow(at, base + 2, 14, 0.22));
  }
  // Known for miles: flags along the roof, a lamp each side, and somebody's lit the fire.
  if (level > 2 && !shut) {
    for (let i = 0; i <= 8; i += 1) {
      const k = x + 2 + i * 7.4,
        s = top + 4 + Math.sin((i / 8) * Math.PI) * 5;
      p.shape(
        [
          [k, s],
          [k + 6, s],
          [k + 3, s + 7],
        ],
        i & 1 ? 0.98 : 0.1,
      );
    }
    for (const k of [x + 1, x + 62]) {
      p.rect(k - 1, base - 39, 3, 5, 0.95);
      glow.push((q) => {
        q.rect(k - 1, base - 39, 3, 5, 1);
        q.glow(k, base - 36, 15, 0.4);
      });
    }
  }
}
/** One shop by itself, as it is or as it'd be: for the page about it. */
export const FRONTED = [78, 124];
export function shopAt(id, { owner, level }) {
  const [w, h] = FRONTED, p = new Light(w, h), glow = [], base = h - 12;
  p.rect(0, 0, w, h, (x, y) => (y < base ? 0.8 + 0.16 * (y / base) : (y - base) % 8 === 7 ? 0.5 : 0.62));
  front(p, id, PLACES.find((one) => one.id === id).short, w / 2, base, { owner, level, shut: false }, 0.3, glow);
  glow.forEach((put) => put(p));
  return p;
}
function yard(p, x, base, dark, glow) {
  p.rect(x, base - 46, 64, 46, (c, r) => 0.2 + speck(c >> 2, r) * 0.03);
  p.rect(x, base - 58, 64, 14, (c) => ((c - x) % 5 === 0 ? 0.2 : 0.44));
  p.rect(x + 4, base - 58, 56, 13, 0.92);
  write(p, x + 19, base - 55, "YARD", 0.04, 1, 2);
  for (const k of [0, 60]) p.rect(x + k, base - 62, 4, 62, 0.5);
  for (const k of [12, 19]) limb(p, x + k, base - 1, x + k + 9, base - 42, 1.6, 0.82);
  for (let i = 1; i < 7; i += 1) p.rect(x + 13 + i * 1.3, base - 2 - i * 6, 7, 1.4, 0.82);
  for (let i = 0; i < 4; i += 1) p.rect(x + 31 - i, base - 6 - i * 4, 27, 3, 0.62 + i * 0.08);
  for (const [k, t] of [
    [33, 0.95],
    [41, 0.3],
    [49, 0.6],
  ]) {
    p.rect(x + k, base - 29, 7, 8, 0.5);
    p.rect(x + k, base - 30, 7, 2, t);
    p.rect(x + k + 5, base - 29, 1, 4, t);
  }
  if (dark > 0.4) glow.push((q) => q.glow(x + 34, base - 40, 34, 0.4));
}
function green(p, x, base, dark, glow) {
  p.rect(x, base - 52, 64, 52, (c, r) => {
    const e = (r - base + 52) / 52;
    return (e < 0.24 ? 0.16 : 0.34 + speck(c, r) * 0.1) * (1 - Math.abs(c - x - 32) * 0.002);
  });
  p.rect(x + 13, base - 48, 5, 40, 0.16);
  for (const [a, b, r, t] of [
    [15, 66, 13, 0.28],
    [6, 56, 10, 0.24],
    [25, 57, 10, 0.32],
    [16, 75, 9, 0.38],
  ])
    p.disc(x + a, base - b, r, 0.9 * t);
  for (let i = 0; i < 60; i += 1) p.rect(x - 2 + speck(i, 1) * 36, base - 84 + speck(i, 2) * 38, 2, 1, 0.5 * speck(i, 5) + 0.1);
  // The stall: a table, a cloth, an urn and a cake.
  p.rect(x + 32, base - 34, 30, 2, 0.9);
  for (let i = 0; i < 8; i += 1)
    p.shape(
      [
        [x + 32 + i * 3.8, base - 32],
        [x + 35.8 + i * 3.8, base - 32],
        [x + 34 + i * 3.8, base - 28],
      ],
      i & 1 ? 0.2 : 0.95,
    );
  for (const k of [33, 60]) p.rect(x + k, base - 34, 1.4, 34, 0.75);
  p.rect(x + 34, base - 13, 26, 11, (c) => ((c >> 1) % 4 === 0 ? 0.6 : 0.88));
  p.rect(x + 37, base - 21, 6, 8, 0.62);
  p.rect(x + 38, base - 23, 4, 2, 0.8);
  p.rect(x + 48, base - 17, 9, 4, 0.98);
  p.rect(x + 51, base - 19, 3, 2, 0.5);
  if (dark > 0.4) glow.push((q) => q.glow(x + 46, base - 24, 26, 0.45));
}
function tower(p, x, base, hourAt, dark, glow) {
  p.rect(x - 13, base - 106, 26, 106, (c, r) => (((r - base) % 9 === 0 || (c + (Math.floor((r - base) / 9) & 1) * 6) % 12 === 0 ? 0.46 : 0.6) + (speck(c, r) - 0.5) * 0.04) * (c > x + 6 ? 0.74 : 1));
  p.rect(x - 16, base - 8, 32, 8, 0.5);
  p.rect(x - 15, base - 109, 30, 4, 0.76);
  p.rect(x - 15, base - 143, 30, 3, 0.76);
  p.rect(x - 14, base - 140, 28, 32, 0.52);
  p.shape(
    [
      [x - 17, base - 143],
      [x, base - 166],
      [x + 17, base - 143],
    ],
    (c, r) => (r % 4 === 0 ? 0.14 : 0.25),
  );
  p.rect(x - 0.5, base - 174, 1, 9, 0.8);
  p.rect(x - 4, base - 172, 8, 1, 0.8);
  p.rect(x - 5, base - 25, 10, 25, 0.12);
  p.rect(x - 2, base - 66, 4, 12, 0.1);
  const dial = (q) => {
    q.disc(x, base - 124, 12, 0.08);
    q.disc(x, base - 124, 10.6, 0.98);
    for (let i = 0; i < 12; i += 1) q.set(x + Math.sin((i * Math.PI) / 6) * 9, base - 124 - Math.cos((i * Math.PI) / 6) * 9, 0.1);
    const h = (hourAt / 12) * Math.PI * 2,
      m = (hourAt % 1) * Math.PI * 2;
    limb(q, x, base - 124, x + Math.sin(h) * 5.4, base - 124 - Math.cos(h) * 5.4, 2, 0.04);
    limb(q, x, base - 124, x + Math.sin(m) * 8.4, base - 124 - Math.cos(m) * 8.4, 1, 0.04);
  };
  dial(p);
  glow.push((q) => {
    dial(q);
    q.glow(x, base - 124, 30, 0.35 * dark);
  });
}
/** What the clock takes, on a board under the dial. Nothing until there are rates to pay. */
function board(p, x, rates, dark, glow) {
  if (!rates) return;
  const words = `$${rates}`;
  const wide = wideOf(words, 1) + 8;
  const left = Math.round(x - wide / 2);
  const put = (q) => {
    q.rect(left - 1, 119, wide + 2, 15, 0.04);
    q.rect(left, 120, wide, 13, 0.97);
    write(q, left + 4, 123, words, 0.04, 1);
  };
  put(p);
  if (dark > 0.4) glow.push(put);
}
function shelter(p, x, base, dark, glow) {
  p.rect(x - 21, base - 42, 42, 4, 0.3);
  p.rect(x - 22, base - 44, 44, 3, 0.8);
  p.rect(x - 18, base - 38, 36, 34, 0.24);
  p.rect(x - 16, base - 36, 15, 20, 0.42);
  p.rect(x + 1, base - 36, 15, 20, 0.42);
  for (const k of [-20, 18]) p.rect(x + k, base - 42, 2, 42, 0.6);
  p.rect(x - 15, base - 12, 30, 3, 0.72);
  for (const k of [-12, 10]) p.rect(x + k, base - 9, 2, 9, 0.5);
  p.rect(x - 1, base - 66, 2, 24, 0.7);
  p.rect(x - 9, base - 72, 18, 14, 0.95);
  p.text(x - 3, base - 70, "4", 0.04, 2);
  if (dark > 0.4)
    glow.push((q) => {
      q.glow(x, base - 26, 30, 0.45);
      q.rect(x - 9, base - 72, 18, 14, 0.9);
      q.text(x - 3, base - 70, "4", 0.04, 2);
    });
}
/** Trees, each [middle of the trunk, foot, how tall, how wide]. The wind moves them (street-life.js), so nothing else stands where their leaves are. */
export const TREES = [[4, 131, 84, 15], [270, 100, 66, 15], [303, 100, 58, 13], [660, 131, 82, 9], [671, 131, 64, 7], [1257, 131, 78, 20]];
function tree(p, [x, base, high, r]) {
  p.rect(x - 1.5, base - high + r, 3, high - r, 0.14);
  const poplar = r < 12, n = poplar ? 9 : 7;
  for (let i = 0; i < n; i += 1) {
    const [cx, cy, size] = poplar ? [x, base - high + r * 0.7 + i * (high / 12), r * (0.55 + Math.sin(((i + 0.8) / n) * Math.PI) * 0.4)] : [x + Math.cos(i * 2.4) * r * 0.52, base - high + r + Math.sin(i * 2.4) * r * 0.42, r * 0.62];
    p.disc(cx, cy, size, 0.2 + (i % 3) * 0.035);
  }
  for (let i = 0; i < r * 5; i += 1) { const a = speck(i, x) * 6.3, d = Math.sqrt(speck(i, x + 3)) * r * 0.92; p.rect(x + Math.cos(a) * d * (poplar ? 0.7 : 1), base - high + r + Math.sin(a) * d * (poplar ? 2.2 : 0.95) + (poplar ? high * 0.18 : 0), 2, 1, speck(i, 7) > 0.45 ? 0.4 : 0.13); }
}
/** How far down the sky could be seen, if nothing were in front of it. */
export const AIR = 128;
/** Everything that stands still, for one moment of the game. `day` runs 0 to 1 from nine till nine; `shut` says which shops have closed. */
export function drawTown(g, day, sky = "clear", shut = () => false) {
  const p = new Light(WIDE, HIGH);
  const dark = ease(0.42, 0.95, day),
    glow = [];
  const low = sky === "clear" ? 0 : 0.16;
  // Hills, the mast, and the sky.
  const dusk = Math.exp(-(((day - 0.66) / 0.13) ** 2)),
    dawn = Math.exp(-((day / 0.12) ** 2));
  p.rect(0, 0, WIDE, 140, (x, y) => {
    const down = Math.min(1, y / 78);
    return mix(mix(0.66, 0.97, down) - low, mix(0.03, 0.2, down), dark) + (sky === "clear" ? dusk * down ** 2 * 0.42 * (1 - Math.abs(x - 640) / 1100) + dawn * down * 0.05 : 0);
  });
  if (sky === "clear") {
    for (let i = 0; i < 260; i += 1) if (dark > 0.4) p.add(speck(i, 1) * WIDE, speck(i, 2) * 62, 0.85 * (dark - 0.3) * speck(i, 3) ** 2);
    if (dark > 0.6) {
      p.glow(196, 19, 36, 0.3 * dark);
      p.disc(196, 19, 9, 0.98);
      p.disc(192, 16, 2, 0.8);
      p.disc(199, 22, 2.4, 0.84);
    } else {
      const sx = 90 + day * 1300,
        sy = 40 - Math.sin(day * 4.2) * 28;
      p.glow(sx, sy, 52, 0.34);
      p.disc(sx, sy, 7, 1);
    }
  } else for (let y = 0; y < 60; y += 1) for (let x = 0; x < WIDE; x += 1) p.level[y * WIDE + x] -= (0.5 + 0.5 * Math.sin(x / 47 + Math.sin(y / 9) * 2)) * 0.1 * (1 - y / 60) * (1 - dark * 0.8);
  // The sky's put by, so the clouds can go over it behind everything else (street-life.js), and what's left of it is known at the end.
  const above = p.level.slice(0, AIR * WIDE);
  p.level.fill(NaN, 0, AIR * WIDE);
  const hill = (x, a) => 60 - Math.sin(x / 97 + a) * 14 - Math.sin(x / 41 + a * 2) * 6;
  const far = mix(0.64, 0.07, dark) - dusk * 0.16,
    near = mix(0.4, 0.04, dark) - dusk * 0.1;
  p.rect(0, 0, WIDE, 140, (x, y) => {
    const a = hill(x, 4) - 6,
      b = hill(x, 1) + 14;
    return y > b ? near * (y - b < 2 ? 1.25 : 1) + (speck(x >> 1, y >> 1) - 0.5) * 0.03 : y > a ? far + (y - a < 1.5 ? 0.06 : 0) - ((x + y * 2) % 23 < 1 ? 0.04 : 0) : p.level[y * WIDE + x];
  });
  for (let i = 0; i < 150; i += 1) {
    const x = speck(i, 21) * WIDE,
      y = hill(x, 1) + 15 + speck(i, 22) * 3,
      t = 5 + speck(i, 23) * 8;
    p.shape(
      [
        [x - t * 0.32, y],
        [x, y - t],
        [x + t * 0.32, y],
      ],
      near * 0.72,
    );
  } // firs along the near hill
  for (const x of [9, 24, 604, 672, 1238, 1251, 1270]) {
    const y = hill(x, 1) + 22 + speck(x, 1) * 12;
    p.rect(x - 4, y - 5, 9, 6, mix(0.72, 0.1, dark));
    p.shape(
      [
        [x - 6, y - 5],
        [x + 0.5, y - 10],
        [x + 7, y - 5],
      ],
      mix(0.22, 0.03, dark),
    );
    if (dark > 0.35)
      glow.push((q) => {
        q.rect(x - 1, y - 3, 2, 2, 0.95);
        q.glow(x, y - 2, 7, 0.25);
      });
  }
  const mast = 1216,
    foot = hill(1216, 4) - 4;
  for (const s of [-1, 1]) limb(p, mast + s * 6, foot, mast, foot - 46, 1, 0.16);
  for (let i = 1; i < 6; i += 1) p.rect(mast - 6 + i, foot - i * 8, 12 - i * 2, 1, 0.16);
  glow.push((q) => {
    q.rect(mast - 1, foot - 48, 3, 3, dark > 0.3 ? 1 : 0.2);
    q.glow(mast, foot - 47, 14, dark * 0.6);
  });
  // Paving all the way round, the road through the middle, and the road out front.
  const flag = (x, y) => (y % 8 === 0 || (x + ((y >> 3) & 1) * 9) % 18 === 0 ? 0.5 : 0.62) + (speck(x >> 4, y >> 3) - 0.5) * 0.06;
  const cobble = (x, y) => (y % 4 === 0 || (x + ((y >> 2) & 1) * 3) % 6 === 0 ? 0.2 : 0.29) + (speck(x, y) - 0.5) * 0.03;
  p.rect(0, 128, WIDE, HIGH, flag);
  p.rect(LANE, 153, WIDE - LANE * 2, 33, cobble);
  p.rect(LANE, 152, WIDE - LANE * 2, 2, 0.8);
  p.rect(0, 303, WIDE, 30, cobble);
  p.rect(0, 301, WIDE, 2, 0.82);
  for (let x = 20; x < WIDE; x += 74) p.rect(x, 317, 34, 2, 0.62);
  p.rect(LANE, 184, WIDE - LANE * 2, 98, (x, y) => (y < 187 ? 0.55 : 0.12));
  for (let x = LANE; x < WIDE - LANE; x += 9) p.disc(x + 4, 190, 6, 0.2 + speck(x, 3) * 0.08); // a hedge behind the near row
  rails(p, HIGH);
  for (const [from, to] of [[141, 187], [288, HIGH]]) boards(p, from, to);
  TREES.forEach((one) => tree(p, one));
  PLACES.forEach((place, i) => {
    const { x } = spot(i),
      base = i < FAR ? BACK : FRONT;
    if (place.shop) front(p, place.id, place.short, x, base, { ...g.shops[place.id], shut: shut(place.id) }, dark, glow);
  });
  yard(p, Math.round(spot(4).x - 32), BACK, dark, glow);
  green(p, Math.round(spot(GREEN).x - 32), FRONT, dark, glow);
  for (const [id, put] of [["office", office], ["notice", notices], ["market", market]]) put(p, Math.round(spot(whereIs(id)).x - 32), whereIs(id) < FAR ? BACK : FRONT, dark, glow);
  signalBox(p, BACK, dark, glow);
  station(p, FRONT, dark, glow);
  tower(p, 26, 222, 9 + day * 12, dark, glow);
  board(p, 26, ratesAt(g), dark, glow);
  shelter(p, WIDE - 26, 222, dark, glow);
  board(p, WIDE - 26, ratesAt(g), dark, glow);
  // Next door to each other: a string of lamps across the join.
  PLACES.forEach((place, i) => {
    const after = PLACES[i + 1];
    if (!place.shop || !after?.shop || !nextDoor(g, place.id) || g.shops[after.id].owner !== g.shops[place.id].owner || shut(place.id)) return;
    const a = spot(i),
      b = spot(i + 1),
      y = (i < FAR ? BACK : FRONT) - 60;
    for (let k = 0; k <= 6; k += 1) {
      const x = mix(a.x, b.x, 0.22 + k * 0.0935),
        s = y + Math.sin((k / 6) * Math.PI) * 5;
      p.disc(x, s, 2.1, 0.03);
      p.disc(x, s, 1.4, 1);
      glow.push((q) => {
        q.disc(x, s, 1.4, 1);
        q.glow(x, s, 9, 0.3 * (0.3 + dark));
      });
    }
  });
  for (const x of [118, 252, 386, 520, 758, 892, 1026, 1160]) {
    p.rect(x - 1, 134, 2, 31, 0.1);
    p.rect(x - 2, 160, 4, 5, 0.1);
    p.shape(
      [
        [x - 4, 126],
        [x + 4, 126],
        [x + 2.5, 134],
        [x - 2.5, 134],
      ],
      0.8,
    );
    p.rect(x - 5, 125, 10, 2, 0.08);
    p.rect(x - 2, 122, 4, 3, 0.08);
    p.rect(x - 5, 137, 10, 1, 0.1);
    glow.push((q) => {
      if (dark > 0.25) {
        q.rect(x - 3, 127, 6, 6, 1);
        q.glow(x, 130, 34, 0.4 * dark);
        q.glow(x, 168, 44, 0.3 * dark);
      }
    });
  }
  // Take the daylight off, then put on whatever shines.
  const light = mix(1, 0.33, dark) - dusk * 0.12 - (sky === "clear" ? 0 : 0.08);
  for (let i = 0; i < p.level.length; i += 1) p.level[i] *= mix(1, light, Math.max(0, Math.min(1, (i / WIDE - 24) / 30)));
  p.air = new Uint8Array(AIR * WIDE);
  for (let i = 0; i < p.air.length; i += 1)
    if (Number.isNaN(p.level[i])) {
      p.air[i] = 1;
      p.level[i] = above[i] * mix(1, light, Math.max(0, Math.min(1, (i / WIDE - 24) / 30)));
    }
  if (sky === "clear" && day < 0.62)
    for (let y = 128; y < 301; y += 1)
      for (let x = 0; x < WIDE; x += 1) {
        if (y >= 136 && y < 182 && y - 136 < 15 - day * 10 && x > LANE && x < WIDE - LANE) p.level[y * WIDE + x] *= 0.84;
      }
  glow.forEach((put) => put(p));
  const wet = sky === "rain" ? 0.36 : dark * 0.14;
  if (wet > 0.02)
    for (const [from, to, line] of [
      [155, 183, 151],
      [305, HIGH, 299],
    ])
      for (let y = from; y < to; y += 1)
        for (let x = 1; x < WIDE - 1; x += 1) {
          const up = Math.max(0, Math.round(line - (y - from) * 1.9 - 4));
          const wave = Math.round(Math.sin(y * 1.7 + x * 0.05) * 1.4);
          if (x > (from < 200 ? LANE : 0) && x < WIDE - (from < 200 ? LANE : 0))
            p.level[y * WIDE + x] += Math.max(0, p.level[up * WIDE + Math.max(0, Math.min(WIDE - 1, x + wave))] - 0.12) * wet * (1 - (y - from) / 46) * (speck(x >> 2, y) > 0.2 ? 1 : 0.55);
        }
  if (sky === "snow") {
    for (let i = 0; i < WIDE; i += 1) {
      p.rect(i, 128 + 25, 1, 2, 0.9);
      p.rect(i, 299, 1, 3 + speck(i, 4) * 2, 0.92);
    }
  }
  if (sky === "fog")
    for (let y = 0; y < HIGH; y += 1)
      for (let x = 0; x < WIDE; x += 1) {
        const k = y * WIDE + x,
          f = 0.42 + 0.16 * Math.sin(x / 70 + y / 23) + (y < 100 ? 0.14 : 0);
        p.level[k] = mix(p.level[k], mix(0.72, 0.32, dark), Math.max(0, Math.min(0.75, f)));
      }
  return p;
}

const whereIs = (id) => PLACES.findIndex((place) => place.id === id);
const GREEN = whereIs("green");
export const CAT = [318, 301];
export const WALKERS = ["Ottoline", "Finlay", "Bea", "Clement", "Dot"];
/** Where one of the people out for a walk has got to, `far` along from where they start. */
export const walkerAt = (i, far) => { const room = WIDE - 2 * LANE; return LANE + ((((speck(i, 5) * room + far * (i & 1 ? -1 : 1)) % room) + room) % room); };
/** Whoever's about, on top of a town already drawn. `people`: [{ seat, name, far, moving, turn, out }], `ways`: [{ at, label, on }]. */
export function drawPeople(p, { people, ways = [], time = 0, sky = "clear", day = 0, bus = null, calm = false, smoke = [], tags = [], painter = null, coming = null, down = false, wind = 0.4, blown = time * 36, walkers = null, puss = null }) {
  const lit = mix(1, 0.62, ease(0.42, 0.95, day));
  const all = [];
  WALKERS.forEach((name, i) => {
    const dir = i & 1 ? -1 : 1, y = 172 + (i % 3) * 4, { far, waving } = walkers?.[i] ?? { far: calm ? 0 : time * (5 + i * 1.3), waving: 0 };
    const x = walkerAt(i, far);
    all.push({ y, draw: () => waving ? person(p, x, y, 25, name, dir, 0, 0, Math.max(0.85, lit), "front", { arms: "wave", bounce: Math.sin(waving * 11) }) : person(p, x, y, 25, name, dir, calm ? 0.8 : far / 5, calm ? 0 : 0.35, 0.8 * lit) });
  });
  if (painter)
    all.push({
      y: 400,
      draw: () => {
        const { x, y } = painter;
        for (const k of [-5, 4]) limb(p, x + k, y, x + k * 0.6, y - 62, 1.4, 0.8);
        for (let i = 1; i < 9; i += 1) p.rect(x - 4, y - i * 7, 8, 1, 0.8);
        person(p, x, y - 24, 32, "Jack", 1, 0, 0, 1, "back");
        limb(p, x + 3, y - 44, x + 9, y - 54 + Math.sin(painter.age * 12) * 3, 2, 0.5);
        p.rect(x + 7, y - 58 + Math.sin(painter.age * 12) * 3, 5, 4, 0.98);
      },
    });
  if (bus !== null) all.push({ y: 179, draw: () => drawBus(p, bus, 181) });
  // Whoever's out sits the rest of it out on the green, with the flask.
  const gone = people.filter((who) => who.out);
  gone.forEach((who, i) => {
    const x = spot(GREEN).x - 24 + i * 15;
    all.push({ y: FRONT + 3, draw: () => person(p, x, FRONT + 3, 31, who.name, i & 1 ? -1 : 1, 0, 0, Math.max(0.8, lit), "front") });
  });
  const here = {};
  people = people.filter((who) => !who.out);
  people.forEach((who) => {
    const k = Math.round(who.far * 100);
    (here[k] ??= []).push(who.seat);
  });
  people.forEach((who) => {
    const at = along(who.far);
    const same = here[Math.round(who.far * 100)];
    const n = same.indexOf(who.seat);
    const lane = at.x < LANE || at.x > WIDE - LANE;
    const x = at.x + (same.length < 2 ? 0 : lane ? ((n & 1) * 2 - 1) * 10 : (n - (same.length - 1) / 2) * 15),
      y = at.y + (lane ? (n >> 1) * 40 - (same.length > 2 ? 2 : 0) : n & 1 ? 2 : 0);
    all.push({
      y: y + (who.turn ? 0.5 : 0),
      draw: () => {
        person(p, x, y, 33, who.name, at.dir || 1, who.far * 9, who.moving ? 0.5 : 0, Math.max(0.85, lit), who.moving ? "side" : "front");
        const f = Math.round(y - 47 - (who.turn && !calm ? Math.abs(Math.sin(time * 3)) * 2 : 0)),
          l = Math.round(x - 7);
        p.rect(l - 1, f - 1, 16, 12, 0.02);
        p.rect(l, f, 14, 10, (c, r) => cloth(who.seat, c - l, r - f, 3));
        if (who.turn)
          p.shape(
            [
              [x - 4, f + 11],
              [x + 4, f + 11],
              [x, f + 15],
            ],
            1,
          );
      },
    });
  });
  all.sort((a, b) => a.y - b.y).forEach((one) => one.draw());
  // The train goes over the people who aren't waiting for it, and under the footbridge.
  if (coming !== null) {
    const [bx, by, bw, bh] = BRIDGE;
    const keep = Array.from({ length: bh }, (_, r) => p.level.slice((by + r) * WIDE + bx, (by + r) * WIDE + bx + bw));
    train(p, coming, ease(0.42, 0.95, day));
    keep.forEach((row, r) => row.forEach((v, c) => {
      const under = Math.abs(bx + c - LINE) < 40 && !(by + r > FRONT - 88 && by + r < FRONT - 55);
      if (!under) p.level[(by + r) * WIDE + bx + c] = v;
    }));
  }
  gates(p, down || coming !== null, ease(0.42, 0.95, day));
  cat(p, CAT[0], CAT[1] - (puss?.up ?? 0), 1, { time, turn: puss?.turn ?? (Math.sin(time / 5) > 0 ? 1 : -1), blink: puss?.blink });
  if (!calm)
    for (const { x, y } of smoke)
      for (let i = 0; i < 5; i += 1) {
        const t = (time * 0.35 + i / 5) % 1;
        p.glow(x + t * t * wind * 34 + Math.sin(time + i) * 1.5, y - t * 26, 3 + t * 5, 0.5 * (1 - t));
      }
  if (sky === "rain") {
    for (let i = 0; i < 230; i += 1) {
      const fall = calm ? 0 : time * (230 + speck(i, 4) * 60);
      const y = (speck(i, 1) * HIGH + fall) % HIGH,
        x = (((speck(i, 2) * WIDE + blown * 1.4 + y * wind * 0.3) % WIDE) + WIDE) % WIDE;
      for (let k = 0; k < 6; k += 1) p.add(x + k * wind * 0.4, y + k, 0.22);
    }
    // Where it lands on the road.
    const beat = Math.floor(time * 7);
    for (let i = 0; i < 46; i += 1) { const x = speck(i, beat) * WIDE, y = i & 1 ? 156 + speck(i, beat + 1) * 26 : 306 + speck(i, beat + 1) * 20; p.add(x - 1, y - 1, 0.2); p.add(x + 1, y - 1, 0.2); p.add(x, y, 0.34); }
  }
  if (sky === "snow")
    for (let i = 0; i < 220; i += 1) {
      const fall = calm ? 0 : time * (18 + speck(i, 4) * 14);
      p.rect((((speck(i, 2) * WIDE + Math.sin(fall / 13 + i) * 6 + blown * 0.6) % WIDE) + WIDE) % WIDE, (speck(i, 1) * HIGH + fall) % HIGH, i % 3 ? 1 : 2, i % 3 ? 1 : 2, 0.98);
    }
  if (ways.length) {
    const boxes = ways.map(({ at }) => spot(at).box),
      on = people.find((who) => who.turn);
    const me = on && along(on.far);
    for (let y = 0, i = 0; y < HIGH; y += 1)
      for (let x = 0; x < WIDE; x += 1, i += 1) if (!boxes.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h) && !(me && Math.abs(x - me.x) < 13 && y > me.y - 50 && y < me.y + 4)) p.level[i] *= 0.5;
  }
  tags.forEach(({ x, y, words, age }) => {
    const w = wideOf(words, 2) + 8,
      l = Math.round(x - w / 2),
      t = Math.round(y - (calm ? 8 : Math.min(1, age * 1.6) * 16));
    p.rect(l - 1, t - 1, w + 2, 22, 0.02);
    p.rect(l, t, w, 20, 0.98);
    write(p, l + 4, t + 3, words, 0.02, 2);
  });
  ways.forEach(({ at, label, on }) => frame(p, spot(at).box, on ? 1 : 0.8, on, label));
}
function frame(p, [x, y, w, h], tone, thick, label) {
  const t = thick ? 3 : 1;
  for (const [a, b, c, d] of [
    [x, y, w, t],
    [x, y + h - t, w, t],
    [x, y, t, h],
    [x + w - t, y, t, h],
  ]) {
    p.rect(a - 1, b - 1, c + 2, d + 2, 0.02);
  }
  for (const [a, b, c, d] of [
    [x, y, w, t],
    [x, y + h - t, w, t],
    [x, y, t, h],
    [x + w - t, y, t, h],
  ])
    p.rect(a, b, c, d, tone);
  if (label) {
    const wide = label.length * 12 + 8;
    const l = Math.round(x + w / 2 - wide / 2);
    p.rect(l - 1, y - 8, wide + 2, 22, 0.02);
    p.rect(l, y - 7, wide, 20, tone);
    write(p, l + (wide - wideOf(label, 2)) / 2, y - 4, label, 0.02, 2);
  }
}
function person(p, x, y, h, name, side, run, speed, lit, view = "side", pose = {}) {
  const kit = coat(name),
    look = FACES[name] ?? LOOKS.Finlay;
  const dim = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" && !["tall", "wide"].includes(k) ? v * lit : v]));
  for (let i = -7; i < 8; i += 1) p.add(x + i, y, -0.12);
  athlete(p, x, y, h, dim(kit), dim(look), { view, side, run, speed, ...pose });
}
export function drawBus(p, x, y) {
  p.rect(x - 34, y - 32, 68, 27, 0.72);
  p.rect(x - 34, y - 34, 68, 3, 0.9);
  p.rect(x - 34, y - 14, 68, 3, 0.12);
  for (let i = 0; i < 5; i += 1) p.rect(x - 30 + i * 12, y - 28, 10, 11, 0.98);
  p.rect(x + 30, y - 28, 4, 13, 0.98);
  p.rect(x - 8, y - 12, 16, 7, 0.2);
  p.text(x - 2, y - 11, "4", 0.95);
  for (const k of [-20, 20]) {
    p.disc(x + k, y - 4, 5, 0.05);
    p.disc(x + k, y - 4, 2, 0.6);
  }
  p.glow(x + 38, y - 9, 20, 0.5);
}
/** Where the smoke comes from. */
export const chimneys = (g) =>
  PLACES.flatMap((place, i) => {
    if (!place.shop || g.shops[place.id].level < 3) return [];
    const [, , high, roof, up, side] = FRONTS[place.id];
    if (roof === "flat" || roof === "round") return [];
    return [{ x: spot(i).x - 32 + (side > 0 ? 13 : 50), y: (i < FAR ? BACK : FRONT) - high - up - 6 }];
  });

/** The whole town at once, small: a square for every place, in the cloth of whoever has it, and everybody on it. */
export const MAP = [380, 46];
const CELL = 20;
/** A sign for each place that isn't a shop, about a dozen across. */
const SIGNS = {
  yard: (p, x, y) => { for (const k of [-3, 3]) limb(p, x + k, y + 6, x + k, y - 6, 1.4, 0.98); for (let i = -4; i < 6; i += 3) p.rect(x - 3, y + i, 7, 1, 0.98); },
  crossing: (p, x, y) => { limb(p, x - 5, y - 5, x + 5, y + 5, 2.4, 0.98); limb(p, x + 5, y - 5, x - 5, y + 5, 2.4, 0.98); },
  office: (p, x, y) => { p.disc(x - 3, y, 3.4, 0.98); p.disc(x - 3, y, 1.2, 0.2); p.rect(x, y - 0.5, 7, 2, 0.98); p.rect(x + 4, y + 1, 2, 3, 0.98); },
  notice: (p, x, y) => { p.rect(x - 4, y - 6, 9, 12, 0.98); for (let i = 0; i < 4; i += 1) p.rect(x - 2, y - 3 + i * 2, 5 - (i & 1) * 2, 1, 0.15); },
  market: (p, x, y) => { p.rect(x - 6, y - 5, 13, 5, (c) => ((c - x + 60) % 4 < 2 ? 0.98 : 0.1)); p.rect(x - 6, y + 4, 13, 2, 0.98); for (const k of [-6, 6]) p.rect(x + k, y, 1, 5, 0.98); },
  station: (p, x, y) => { p.rect(x - 4, y - 6, 9, 9, 0.98); p.rect(x - 3, y - 4, 7, 3, 0.1); for (const k of [-2, 2]) { p.set(x + k, y + 1, 0); limb(p, x + k, y + 3, x + k * 2.4, y + 6, 1, 0.98); } },
  green: (p, x, y) => { p.disc(x, y - 2, 4.6, 0.98); p.rect(x - 1, y + 2, 2, 5, 0.98); },
};
export const mapBox = (at) => {
  if (at === 0) return [1, 3, 18, 40];
  if (at === FAR) return [361, 3, 18, 40];
  return [(at < FAR ? at : ROUND - at) * CELL + 1, at < FAR ? 3 : 25, 18, 18];
};
export function drawMap(p, { g, far, ways = [], hot = null, turn, view, time = 0 }) {
  p.rect(0, 0, ...MAP, 0.1);
  p.rect(MAP[0] / 2 - 1, 0, 2, MAP[1], (c, r) => (r % 4 < 2 ? 0.7 : 0.2));
  PLACES.forEach((place, at) => {
    const [x, y, w, h] = mapBox(at);
    const { owner, level } = g?.shops[place.id] ?? {};
    if (!place.shop) {
      p.rect(x, y, w, h, 0.42);
      SIGNS[place.id]?.(p, x + 9, y + 9);
    }
    else if (owner === null || owner === undefined) { p.rect(x, y, w, h, 0.34); p.rect(x + 1, y + 1, w - 2, h - 2, 0.16); }
    else {
      p.rect(x, y, w, h, (c, r) => cloth(owner, c - x, r - y, 3) * 0.86);
      for (let i = 0; i < level; i += 1) { p.rect(x + 1 + i * 6, y + h - 5, 5, 4, 0.02); p.rect(x + 2 + i * 6, y + h - 4, 3, 2, 1); }
    }
    if (place.id === "clock" || place.id === "bus") { p.disc(x + 9, y + 10, 6, 0.95); if (place.id === "clock") { p.rect(x + 9, y + 6, 1, 5, 0); p.rect(x + 9, y + 10, 4, 1, 0); } else p.text(x + 8, y + 8, "4", 0); }
  });
  for (const way of ways) {
    const [x, y, w, h] = mapBox(way.to), on = hot === way.to;
    for (const [a, b, c, d] of [[x - 1, y - 1, w + 2, 2], [x - 1, y + h - 1, w + 2, 2], [x - 1, y - 1, 2, h + 2], [x + w - 1, y - 1, 2, h + 2]]) p.rect(a, b, c, d, 1);
    p.rect(x + 2, y + 3, w - 4, 12, on ? 1 : 0.02);
    write(p, x + (w - wideOf(String(way.steps), 1)) / 2, y + 5, String(way.steps), on ? 0.02 : 1);
  }
  far.forEach((where, i) => {
    if (!Number.isFinite(where) || !isIn(g.seats[i])) return;
    const [x, y, w, h] = mapBox(Math.round(where) % ROUND);
    const [a, b] = [x + w / 2 + (far.length > 1 ? (i % 2) * 8 - 4 : 0), y + h - 6 - (i >> 1) * 8 - (i === turn ? Math.abs(Math.sin(time * 3)) * 2 : 0)];
    p.disc(a, b, i === turn ? 4.4 : 3.4, 0.01); p.disc(a, b, i === turn ? 3 : 2.2, i === turn ? 1 : 0.7);
  });
  if (view) for (const [a, w] of [[0, view[0] * MAP[0]], [(view[0] + view[1]) * MAP[0], MAP[0]]]) p.rect(a, 0, w, MAP[1], (c, r) => p.level[r * MAP[0] + c] * 0.62);
}
