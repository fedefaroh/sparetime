// Inside: every shop's own room, with whoever keeps it behind the counter. It fills up as the shop's done up.
import { Light } from "./night-drive-light.js";
import { athlete } from "./sports-ground-athletes.js";
import { limb, speck, mix } from "./sports-ground-people.js";
import { cat } from "./sports-ground-oval.js";
import { FACES, GOODS, coat, cloth } from "./high-street-draw.js";
import { ROAD_BEFORE, ROAD_OWN, ROAD_PAPER, ROAD_PLACES } from "./high-street-road.js";
import { wideOf, write } from "./high-street-letters.js";
import { PLACE_WORDS } from "./high-street-words.js";
import { PLACES } from "./high-street-rules.js";
export const ROOM = [224, 126];
const COUNTER = 92;
/** What's on the walls: [tone, paper]. */
const PAPER = {
  ...ROAD_PAPER,
  barber: [0.6, "tile"],
  honey: [0.44, "board"],
  iron: [0.26, "board"],
  bakery: [0.62, "tile"],
  post: [0.36, "panel"],
  radio: [0.4, "stripe"],
  cheese: [0.6, "tile"],
  hats: [0.5, "flower"],
  finch: [0.36, "flower"],
  books: [0.28, "panel"],
  chemist: [0.58, "panel"],
  clocks: [0.38, "stripe"],
  tea: [0.56, "flower"],
  regal: [0.22, "stripe"],
};
const wallAt = (kind, x, y) =>
  kind === "tile"
    ? x % 12 === 0 || y % 9 === 0
      ? 0.8
      : 1
    : kind === "board"
      ? x % 14 === 0
        ? 0.55
        : 0.94 + speck(x >> 2, y >> 4) * 0.12
      : kind === "panel"
        ? y > 60
          ? x % 26 < 2 || y < 62
            ? 0.7
            : 0.86
          : 1
        : kind === "stripe"
          ? x % 12 < 6
            ? 1
            : 0.84
          : ((x % 16) - 8) ** 2 + (((y + ((x >> 4) & 1) * 8) % 16) - 8) ** 2 < 6
            ? 1.35
            : 1;
/** Something of their own that stands on the counter or hangs above it. */
const OWN = {
  ...ROAD_OWN,
  barber: (p) => {
    p.rect(20, 22, 40, 46, 0.12);
    p.rect(22, 24, 36, 42, (x, y) => 0.72 + ((x + y) % 24 < 3 ? 0.24 : 0));
    for (let i = 0; i < 4; i += 1) p.rect(24 + i * 9, 74, 4, 10, 0.4 + i * 0.18);
    p.rect(18, 84, 46, 3, 0.8);
  },
  honey: (p) => {
    p.shape(
      [
        [20, 92],
        [24, 58],
        [34, 48],
        [46, 48],
        [56, 58],
        [60, 92],
      ],
      (x, y) => (y % 7 < 1 ? 0.4 : 0.72),
    );
    p.disc(40, 82, 4, 0.05);
    for (const [x, y] of [
      [62, 40],
      [70, 52],
      [18, 44],
    ]) {
      p.rect(x, y, 3, 2, 0.95);
      p.rect(x + 1, y - 1, 1, 1, 0.05);
    }
  },
  iron: (p) => {
    p.shape(
      [
        [18, 74],
        [62, 74],
        [52, 82],
        [30, 82],
      ],
      0.5,
    );
    p.rect(34, 82, 14, 10, 0.4);
    p.rect(18, 74, 44, 2, 0.8);
    limb(p, 50, 71, 66, 60, 3, 0.55);
    p.rect(44, 66, 10, 7, 0.85);
  },
  bakery: (p) => {
    p.rect(14, 40, 52, 52, 0.34);
    p.rect(18, 52, 44, 24, 0.06);
    p.rect(20, 54, 40, 20, (x, y) => 0.3 + 0.6 * ((y - 54) / 20));
    for (let i = 0; i < 3; i += 1) p.disc(28 + i * 12, 71, 4.4, 0.5);
    p.rect(14, 46, 52, 2, 0.6);
  },
  post: (p) => {
    p.rect(14, 24, 54, 60, 0.18);
    for (let r = 0; r < 4; r += 1)
      for (let c = 0; c < 4; c += 1) {
        p.rect(17 + c * 13, 27 + r * 14, 11, 12, 0.07);
        if (speck(r, c) > 0.3) p.rect(18 + c * 13, 32 + r * 14, 9, 6, 0.8);
      }
  },
  radio: (p) => {
    p.rect(16, 50, 48, 42, 0.5);
    p.rect(16, 50, 48, 3, 0.8);
    p.rect(20, 57, 24, 26, (x, y) => (y % 4 < 2 ? 0.1 : 0.32));
    p.rect(48, 57, 12, 7, 0.98);
    p.disc(54, 74, 5, 0.12);
    p.disc(54, 74, 2, 0.8);
    limb(p, 58, 50, 72, 22, 1.4, 0.7);
  },
  cheese: (p) => {
    for (const [x, y, r] of [
      [30, 82, 13],
      [52, 84, 10],
    ]) {
      p.rect(x - r, y - 6, r * 2, 14, 0.7);
      for (let k = -r; k < r; k += 1) p.rect(x + k, y - 6 - Math.sqrt(r * r - k * k) * 0.3, 1, Math.sqrt(r * r - k * k) * 0.6, 0.94);
    }
    p.rect(24, 58, 20, 12, 0.82);
    p.disc(34, 58, 5, 0.6);
  },
  hats: (p) => {
    for (const [x, y, t] of [
      [26, 92, 0.96],
      [56, 92, 0.16],
    ]) {
      p.rect(x - 1, y - 22, 2, 22, 0.6);
      p.rect(x - 13, y - 25, 26, 3, t);
      p.rect(x - 7, y - 36, 14, 11, t);
      p.rect(x - 7, y - 28, 14, 3, 1 - t * 0.8);
    }
    limb(p, 34, 57, 44, 44, 1.6, 0.8);
  },
  finch: (p) => {
    p.rect(20, 86, 16, 6, 0.6);
    p.rect(26, 60, 3, 26, 0.7);
    p.shape(
      [
        [16, 62],
        [22, 46],
        [34, 46],
        [40, 62],
      ],
      0.9,
    );
    p.rect(46, 70, 20, 22, 0.42);
    p.disc(56, 80, 6, 0.95);
    p.rect(55, 76, 1, 5, 0.04);
  },
  books: (p) => {
    for (let r = 0; r < 4; r += 1) {
      p.rect(12, 38 + r * 18, 58, 2, 0.5);
      for (let i = 0; i < 19; i += 1) {
        const t = 9 + speck(i, r + 30) * 6;
        p.rect(13 + i * 3, 38 + r * 18 - t, 2, t, 0.25 + speck(i, r + 40) * 0.65);
      }
    }
    for (const x of [60, 68]) limb(p, x, 92, x - 10, 20, 1.5, 0.8);
    for (let i = 0; i < 8; i += 1) p.rect(52 + i, 84 - i * 8, 9, 1.4, 0.8);
  },
  chemist: (p) => {
    for (let i = 0; i < 3; i += 1) {
      p.disc(24 + i * 17, 80, 7.5, 0.4 + i * 0.24);
      p.rect(22 + i * 17, 64, 4, 10, 0.8);
      p.disc(24 + i * 17, 62, 3, 0.95);
    }
    p.rect(36, 26, 8, 24, 0.97);
    p.rect(28, 34, 24, 8, 0.97);
  },
  clocks: (p) => {
    for (const [x, y, r] of [
      [26, 34, 11],
      [54, 30, 8],
      [48, 56, 10],
      [22, 62, 7],
    ]) {
      p.disc(x, y, r + 1.4, 0.1);
      p.disc(x, y, r, 0.96);
      p.rect(x, y - r * 0.7, 1, r * 0.7, 0.03);
      p.rect(x, y, r * 0.5, 1, 0.03);
    }
  },
  tea: (p) => {
    p.disc(34, 78, 14, 0.94);
    p.rect(20, 88, 28, 4, 0.94);
    p.rect(29, 62, 10, 3, 0.8);
    p.disc(34, 60, 2, 0.6);
    limb(p, 46, 80, 58, 68, 4, 0.94);
    p.rect(60, 82, 12, 10, 0.9);
    p.rect(58, 91, 16, 1, 0.6);
    for (let i = 0; i < 6; i += 1) p.rect(24 + i * 4, 77, 2, 2, 0.4);
  },
  regal: (p) => {
    p.rect(10, 20, 62, 44, 0.05);
    p.rect(13, 23, 56, 38, 0.92);
    p.disc(34, 44, 10, 0.4);
    p.rect(26, 54, 18, 7, 0.4);
    p.rect(52, 32, 10, 2, 0.4);
    for (let r = 0; r < 2; r += 1) for (let i = 0; i < 5; i += 1) p.disc(14 + i * 13 + r * 6, 78 + r * 9, 5, 0.1 + r * 0.06);
  },
};
function person(p, { name, x, foot, h }, { gaze = 0, blink = false, talk = 0, ...pose } = {}) {
  athlete(p, x, foot, h, coat(name), { ...FACES[name], tall: 1, gaze, blink, talk }, { view: "front", arms: "hold", ...pose });
}
/** Whoever keeps it, standing there. With `keep`, they're left out, and what's behind them and in front of them is kept apart, so that they can move. */
function keeper(p, name, x, foot, h, keep) {
  if (!keep) { person(p, { name, x, foot, h }); return; }
  keep.back = p.level.slice();
  keep.who = { name, x, foot, h };
  p.level.fill(NaN);
}
/** A place with somebody in it who can move: `draw` is drawRoom or drawPlace, with what they take. */
export function liveRoom(draw, ...of) {
  const keep = { back: null, who: null }, front = draw(...of, keep);
  return { ...keep, front };
}
/** That place, on `p`, with whoever keeps it as they are just now: `pose` has gaze -1 to 1, blink, talk 0 to 1, arms, bounce and sway. */
export function poseRoom(p, { back, who, front }, pose = {}) {
  if (!who) { p.level.set(front.level); return; }
  p.level.set(back);
  person(p, who, pose);
  for (let i = 0; i < p.level.length; i += 1) if (!Number.isNaN(front.level[i])) p.level[i] = front.level[i];
}
/** A card on a nail: what it's to let for, on the wall of an empty shop. */
function card(p, price) {
  const [x, y, w, h] = [12, 22, 58, 38];
  limb(p, x + w / 2, y - 9, x + 6, y, 1, 0.8); limb(p, x + w / 2, y - 9, x + w - 7, y, 1, 0.8); p.disc(x + w / 2, y - 10, 1.4, 0.98);
  p.rect(x + 2, y + 2, w, h, 0.05); p.rect(x, y, w, h, 0.96); p.rect(x + 2, y + 2, w - 4, 1, 0.3); p.rect(x + 2, y + h - 3, w - 4, 1, 0.3);
  write(p, x + (w - wideOf("TO LET")) / 2, y + 6, "TO LET", 0.06); write(p, x + (w - wideOf(`$${price}`, 2)) / 2, y + 17, `$${price}`, 0.06, 2);
}
/** Where there's something to press besides whoever keeps it: the till, and the lamp over the counter. */
export const TILL = [164, 62, 32, 32], LAMP = [64, 0, 25, 26];
/** `owner` null is a shop to let. `price` is what it's to let for, or what it charges, `dim` with the lamp out, and `till` with the drawer open. */
export function drawRoom(id, { owner, level, price = null, dim = false, till = false }, day = 0, keep = null) {
  const [W, H] = ROOM;
  const p = new Light(W, H);
  const who = PLACES.find((one) => one.id === id).keeper;
  const dark = Math.max(0, Math.min(1, (day - 0.45) / 0.4));
  const open = owner !== null;
  const [tone, paper] = PAPER[id];
  const warm = (x, y) => (open ? 0.5 + 0.13 * level + 0.42 * Math.exp(-(((x - 124) / 88) ** 2) - ((y - 40) / 66) ** 2) : 0.6 + 0.5 * Math.exp(-(((x - 150) / 70) ** 2) - ((y - 60) / 60) ** 2)) - dark * (open ? 0.04 : 0.16);
  p.rect(0, 0, W, H, (x, y) => tone * wallAt(paper, x, y) * warm(x, y) + (speck(x, y) - 0.5) * 0.02);
  p.rect(0, 0, W, 5, 0.08);
  p.rect(0, 5, W, 2, 0.5);
  // The window onto the street.
  p.rect(182, 18, 38, 56, 0.1);
  p.rect(185, 21, 32, 50, (x, y) => mix(0.98 - (y > 52 ? 0.3 : 0), y > 52 ? 0.05 : 0.14, dark));
  p.rect(200, 21, 2, 50, 0.1);
  p.rect(185, 44, 32, 2, 0.1);
  p.rect(180, 74, 42, 3, 0.6);
  if (dark < 0.7)
    for (let y = 78; y < H; y += 1)
      for (let x = 90; x < W; x += 1) {
        const s = x + (y - 78) * 1.5;
        if (s > 186 && s < 222) p.level[y * W + x] += 0.12 * (1 - dark);
      }
  if (open) {
    // Shelves behind, with more on them every time.
    for (const [r, y] of [34, 58].entries()) {
      p.rect(82, y, 92, 3, 0.62);
      p.rect(82, y + 3, 92, 1, 0.08);
      if (level >= r) for (let i = 0; i < 3; i += 1) if (level > 0 || i !== 1) GOODS[id](p, 82 + i * 31, y, level > 1);
    }
    OWN[id](p);
    if (level > 0) {
      p.rect(76, 0, 1, 12, 0.6);
      p.shape(
        [
          [69, 19],
          [73, 11],
          [80, 11],
          [84, 19],
        ],
        0.75,
      );
      p.disc(76.5, 20, 2.6, 1);
      if (dim) p.disc(76.5, 20, 2.6, 0.3); else p.glow(76, 22, 52, 0.24 + level * 0.05);
    }
    keeper(p, who, 126, 172, 138, keep);
  } else {
    // dust sheets, a crate, and the shopkeeper waiting
    for (const [x, w, h] of [
      [14, 40, 34],
      [60, 26, 22],
    ])
      p.shape(
        [
          [x, COUNTER + 18],
          [x + 4, COUNTER + 18 - h],
          [x + w - 5, COUNTER + 16 - h],
          [x + w, COUNTER + 18],
        ],
        (c, r) => ((c * 3 + r) % 17 < 3 ? 0.44 : 0.64),
      );
    for (const y of [34, 58]) p.rect(92, y, 80, 3, 0.3);
    p.glow(130, 58, 74, 0.2);
    if (price !== null) card(p, price);
    keeper(p, who, 126, 176, 140, keep);
  }
  if (level > 2)
    for (let i = 0; i < 15; i += 1) {
      const x = 2 + i * 15,
        y = 9 + Math.sin((i / 14) * Math.PI) * 6;
      p.shape(
        [
          [x, y],
          [x + 11, y],
          [x + 5.5, y + 10],
        ],
        i & 1 ? 0.97 : 0.12,
      );
    }
  // The counter, and whose shop it is.
  if (open) {
    p.rect(0, COUNTER, W, 5, (x) => 0.7 + 0.2 * Math.exp(-(((x - 124) / 70) ** 2)));
    p.rect(0, COUNTER + 5, W, 2, 0.06);
    p.rect(0, COUNTER + 7, W, H, (x, y) => (x % 32 < 1 ? 0.1 : 0.22) + (speck(x >> 3, y) - 0.5) * 0.03);
    p.rect(0, COUNTER + 10, W, 16, (x, y) => cloth(owner, x, y - COUNTER - 10, 8) * 0.92);
    p.rect(0, COUNTER + 9, W, 1, 0.04);
    p.rect(0, COUNTER + 26, W, 1, 0.04);
    p.rect(168, COUNTER - 17, 24, 17, 0.3);
    p.rect(168, COUNTER - 17, 24, 2, 0.7);
    p.shape(
      [
        [170, COUNTER - 17],
        [174, COUNTER - 26],
        [186, COUNTER - 26],
        [190, COUNTER - 17],
      ],
      0.42,
    );
    p.rect(175, COUNTER - 24, 10, 5, 0.96);
    if (till) { p.rect(160, COUNTER - 6, 40, 7, 0.86); p.rect(161, COUNTER - 5, 38, 4, 0.08); for (let i = 0; i < 6; i += 1) p.disc(164 + i * 6, COUNTER - 4, 1.8, 0.95); }
    if (price !== null) { const words = `$${price} A CALL`, wide = wideOf(words) + 10, x = Math.round(112 - wide / 2); p.rect(x - 1, COUNTER + 11, wide + 2, 14, 0.03); p.rect(x, COUNTER + 12, wide, 12, 0.97); write(p, x + 5, COUNTER + 15, words, 0.05); }
    for (let i = 0; i < 6; i += 1) p.rect(171 + (i % 3) * 6, COUNTER - 13 + Math.floor(i / 3) * 5, 3, 3, 0.85);
  } else {
    p.rect(0, COUNTER + 18, W, H, (x, y) => ((x + (y - COUNTER) * 0.6) % 20 < 1 ? 0.08 : 0.2));
  }
  if (id === "bakery" && open) cat(p, 204, COUNTER, 1.5, {});
  return p;
}
/** The places that aren't shops, and have somebody at them. */
export function drawPlace(id, day = 0, keep = null) {
  const [W, H] = ROOM;
  const p = new Light(W, H);
  const dark = Math.max(0, Math.min(1, (day - 0.45) / 0.4)),
    air = mix(0.86, 0.14, dark);
  if (ROAD_PLACES[id]) {
    ROAD_PLACES[id](p, W, H, air);
    keeper(p, PLACE_WORDS[id][0], 124, 172, 138, keep);
    ROAD_BEFORE[id]?.(p, W, H, COUNTER);
  }
  if (id === "yard") {
    p.rect(0, 0, W, H, (x, y) => (x % 18 === 0 ? 0.1 : 0.3 + speck(x >> 3, y >> 5) * 0.06) * (0.7 + 0.5 * Math.exp(-(((x - 124) / 80) ** 2))));
    for (let i = 0; i < 6; i += 1) p.rect(8 + i * 3, 96 - i * 9, 74 - i * 4, 7, 0.5 + (i & 1) * 0.16);
    for (const x of [180, 206]) limb(p, x, H, x - 12, 6, 3, 0.8);
    for (let i = 0; i < 8; i += 1) p.rect(170 + i * 1.4, 110 - i * 14, 25, 3, 0.8);
    p.glow(124, 20, 80, 0.2);
    keeper(p, "Jack", 124, 172, 138, keep);
    for (const [x, t] of [
      [20, 0.96],
      [48, 0.2],
      [76, 0.7],
    ]) {
      p.rect(x, 104, 20, 22, 0.55);
      p.rect(x - 1, 102, 22, 4, t);
      p.rect(x + 13, 104, 3, 11, t);
    }
  }
  if (id === "green") {
    p.rect(0, 0, W, H, (x, y) => (y < 52 ? air : 0.4 + speck(x, y) * 0.14));
    for (const [x, y, r] of [
      [18, 30, 26],
      [46, 22, 20],
      [206, 34, 24],
    ])
      p.disc(x, y, r, mix(0.3, 0.08, dark));
    for (let i = 0; i < 13; i += 1)
      p.shape(
        [
          [i * 18, 10],
          [i * 18 + 14, 10],
          [i * 18 + 7, 22],
        ],
        i & 1 ? 0.98 : 0.12,
      );
    p.rect(0, 9, W, 1, 0.7);
    keeper(p, "Peg", 124, 172, 138, keep);
    p.rect(0, COUNTER, W, H, (x) => (x % 16 < 8 ? 0.95 : 0.7));
    p.rect(0, COUNTER, W, 2, 1);
    for (let i = 0; i < 5; i += 1) {
      p.rect(12 + i * 15, COUNTER - 13, 11, 13, 0.5 + (i % 3) * 0.14);
      p.rect(12 + i * 15, COUNTER - 15, 11, 3, 0.95);
    }
    p.rect(166, COUNTER - 15, 40, 15, 0.92);
    p.rect(166, COUNTER - 9, 40, 2, 0.5);
    p.disc(186, COUNTER - 17, 3, 0.3);
    p.rect(160, COUNTER - 1, 52, 2, 0.6);
  }
  if (id === "bus") {
    p.rect(0, 0, W, H, 0.5);
    p.rect(0, 0, W, 14, 0.8);
    for (let i = 0; i < 4; i += 1) {
      p.rect(6 + i * 56, 22, 46, 40, 0.1);
      p.rect(8 + i * 56, 24, 42, 36, (x, y) => (y > 48 ? 0.3 - dark * 0.2 : air));
    }
    p.rect(0, 68, W, 3, 0.9);
    p.rect(0, 86, W, H, 0.24);
    for (const x of [20, 74, 178]) {
      p.rect(x - 14, 80, 40, 46, 0.36);
      p.rect(x - 14, 80, 40, 3, 0.7);
    }
    p.rect(152, 0, 3, H, 0.92);
    p.rect(0, 16, W, 2, 0.9);
    p.glow(120, 8, 90, 0.22);
    keeper(p, "Abel", 122, 174, 140, keep);
    p.rect(116, 104, 18, 13, 0.14);
    p.rect(118, 106, 14, 5, 0.9);
  }
  return p;
}
