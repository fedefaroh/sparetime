// Where each of Radio's stations comes from, seen through the window behind the set. Each place is drawn once, still, and
// gives back what moves in it. `f` is how much of the window stands clear of the set, so what matters is kept above it. No React.
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { Light } from "./night-drive-light.js";

const TAU = Math.PI * 2;
export const mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
/** The same uneven number for the same n, from 0 to 1. */
export const odd = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
export const roll = (x, seed) => Math.sin(x * 0.021 + seed) * 0.6 + Math.sin(x * 0.047 + seed * 2.3) * 0.3 + Math.sin(x * 0.013 + seed * 5.1) * 0.4;
export const sky = (l, top, foot, to) => l.rect(0, 0, l.width, l.height, (x, y) => mix(top, foot, y / to));
export const land = (l, base, high, seed, tone, fade = 0) => { for (let x = 0; x < l.width; x += 1) { const y = Math.round(base - roll(x, seed) * high); l.rect(x, y, 1, l.height - y, (a, b) => tone - Math.min(fade, (b - y) * 0.004)); } };
export const stars = (l, count, foot, seed) => { const r = seeded(seed); for (let i = 0; i < count; i += 1) l.set(r() * l.width, r() * foot, 0.45 + r() * 0.5); };
export const moon = (l, x, y, r, sunk = 0) => { l.glow(x, y, r * 6, 0.3); l.disc(x, y, r, 0.97); if (sunk) l.disc(x + sunk, y - sunk * 0.5, r - 1, 0.16); else { l.disc(x - r * 0.3, y - r * 0.2, r * 0.2, 0.84); l.disc(x + r * 0.35, y + r * 0.3, r * 0.26, 0.86); } };
/** Someone, standing, with their feet at y. */
export const someone = (l, x, y, tall, tone) => { const k = tall / 26; l.disc(x, y - tall + 3 * k, 3 * k, tone); for (let j = 0; j < 12 * k; j += 1) l.rect(x - (3 + Math.min(2, j / 4)) * k, y - tall + 7 * k + j, (7 + Math.min(4, j / 2)) * k, 1, tone); l.rect(x - 3 * k, y - 8 * k, 3 * k, 8 * k, tone); l.rect(x + k, y - 8 * k, 3 * k, 8 * k, tone); };
export const pine = (l, x, y, tall, tone) => { for (let j = 0; j < tall; j += 1) { const half = ((j % Math.max(4, tall / 5)) * 0.35 + j * 0.24); l.rect(Math.round(x - half), Math.round(y - tall + j), Math.max(1, Math.round(half * 2)), 1, tone); } };

const PLACES = {
  // A wet street from upstairs, with other people's windows lit.
  "rain-window"(l, w, h, f) {
    const street = Math.round(f * 0.84), r = seeded(4), lit = [];
    sky(l, 0.12, 0.3, street);
    for (const [low, high, tone, chance] of [[0.3, 0.55, 0.2, 0.2], [0.12, 0.5, 0.11, 0.34]]) for (let x = -6; x < w;) {
      const wide = 24 + Math.round(r() * 26), top = Math.round(f * (low + r() * (high - low)));
      l.rect(x, top, wide, street - top, tone); l.rect(x, top, wide, 1, tone + 0.1); l.rect(x + 1, top, 1, street - top, tone + 0.05);
      if (r() > 0.5) l.rect(x + 5, top - 7, 5, 7, tone);
      for (let b = top + 5; b < street - 6; b += 9) for (let a = x + 4; a < x + wide - 5; a += 7) { const on = r() < chance; l.rect(a, b, 4, 5, on ? 0.66 + r() * 0.3 : tone + 0.04); if (on) { lit.push([a, b]); l.glow(a + 2, b + 2, 9, 0.1); } }
      x += wide + (r() > 0.7 ? 5 : 0);
    }
    l.rect(0, street, w, h - street, (x, y) => 0.12 + (y - street) * 0.0006);
    const lamps = []; for (let x = 30; x < w; x += 118) lamps.push(x);
    for (const x of lamps) { const y = street - Math.min(34, f * 0.36); l.rect(x, y, 1, street - y + 3, 0.03); l.rect(x - 4, y - 2, 9, 2, 0.03); l.rect(x - 3, y, 7, 3, 0.98); l.glow(x, y + 3, 40, 0.4); for (let b = street + 2; b < h; b += 2) { const wob = Math.sin(b * 0.9 + x) * 2.4; l.rect(x - 3 + wob, b, 6, 1, 0.68 - (b - street) * 0.0025); } }
    for (const [x, y] of lit) if (y > f * 0.45) for (let b = 0; b < 9; b += 2) l.add(x + 1 + (b % 4 ? 1 : 0), street + 4 + (street - y) * 0.4 + b, 0.26);
    const drops = Array.from({ length: Math.round(w * h / 900) }, () => ({ x: r() * w, y: r() * h, fast: 0.25 + r() * 0.9, long: 2 + r() * 4 }));
    const fall = Array.from({ length: Math.round(w / 4) }, () => ({ x: r() * w, y: r() * h, fast: 7 + r() * 4 }));
    return (put, t) => {
      for (const { x, y, fast } of fall) { const b = (y + t * fast) % h; for (let j = 0; j < 4; j += 1) put(x - j * 0.3, b + j, 104); }
      const at = (t * 3.4) % (w * 2.4) - 30; for (const [a, b, gray] of [[0, 0, 247], [1, 0, 247], [0, 1, 232], [5, 0, 247], [6, 0, 247], [5, 1, 232]]) put(at + a, street + 5 + b, gray); for (let j = 0; j < 12; j += 2) { put(at + 1, street + 9 + j, 150); put(at + 6, street + 9 + j, 150); } for (let i = 1; i < 26; i += 1) if (i % 2) put(at + 6 + i, street + 6 + (i % 3), 122);
      for (const { x, y, fast, long } of drops) { const b = (y + t * fast) % (h + 10), a = x + Math.sin(b * 0.12 + x) * 1.6; for (let j = 0; j < long; j += 1) put(a, b - j, j ? 163 : 232); put(a + 1, b, 60); }
    };
  },
  // The end of a warm afternoon over rows of vines.
  "late-sun"(l, w, h, f) {
    const sun = { x: w * 0.68, y: f * 0.5, r: Math.max(10, f * 0.16) }, field = Math.round(f * 0.76);
    l.rect(0, 0, w, h, (x, y) => mix(0.62, 0.9, y / field) + 0.22 * Math.max(0, 1 - Math.hypot(x - sun.x, y - sun.y) / (f * 1.5)));
    for (const [y, x, long] of [[0.16, 0.2, 90], [0.24, 0.42, 130], [0.33, 0.82, 80], [0.12, 0.7, 60]]) for (let i = 0; i < long; i += 1) { const t = Math.sin((i / long) * Math.PI); l.rect(w * x - long / 2 + i, f * y - t * 2.4, 1, 1 + t * 3, 0.97); }
    l.disc(sun.x, sun.y, sun.r + 4, 0.93); l.disc(sun.x, sun.y, sun.r, 1);
    land(l, f * 0.66, f * 0.08, 1, 0.6); land(l, f * 0.73, f * 0.06, 4, 0.46);
    for (let i = 0; i < w / 15; i += 1) { const x = odd(i) * w, y = f * 0.73 - roll(x, 4) * f * 0.06, tall = 8 + odd(i + 40) * f * 0.12; if (Math.abs(x - sun.x) > sun.r) for (let j = 0; j < tall; j += 1) l.rect(x - Math.min(2, j / 4), y - tall + j + 2, 1 + Math.min(4, j / 2), 1, 0.3); }
    const house = Math.round(w * 0.24), roof = Math.round(f * 0.73 - roll(house, 4) * f * 0.06) - 11; l.rect(house, roof, 22, 14, 0.74); for (let j = 0; j < 6; j += 1) l.rect(house - 2 + j, roof - j, 26 - j * 2, 1, 0.24); l.rect(house + 5, roof + 5, 3, 4, 0.2); l.rect(house + 14, roof + 5, 3, 4, 0.2);
    for (let y = field; y < h; y += 1) for (let x = 0; x < w; x += 1) { const deep = (y - field + 5) / f, lane = ((x - sun.x) / (deep * 90 + 5)); const ridge = Math.abs(lane - Math.round(lane)); l.set(x, y, ridge < 0.24 ? 0.2 + deep * 0.03 + odd(x * 3.1 + y * 7.7) * 0.12 : 0.56 + 0.2 * Math.max(0, 1 - Math.abs(x - sun.x) / 150)); }
    const birds = Array.from({ length: 5 }, (_, i) => ({ x: i * 11 + odd(i) * 8, y: f * 0.2 + Math.abs(i - 2) * 4 }));
    const seeds = Array.from({ length: Math.round(w / 14) }, (_, i) => ({ x: odd(i + 7) * w, y: odd(i + 70) * f, go: 0.2 + odd(i + 9) * 0.4 }));
    return (put, t) => {
      for (const [i, { x, y }] of birds.entries()) { const a = (w * 0.3 + x + t * 0.55) % (w + 90) - 40, flap = [0, 1, 2, 1][Math.floor(t / 2 + i) % 4]; put(a, y, 40); put(a - 1, y - flap + 1, 40); put(a - 2, y - flap, 40); put(a + 1, y - flap + 1, 40); put(a + 2, y - flap, 40); }
      for (const { x, y, go } of seeds) put((x + t * go) % w, y + Math.sin(t * 0.05 + x) * 5, 247);
    };
  },
  // The bar across the alley, after everyone has gone but the pianist.
  "after-hours"(l, w, h, f) {
    l.rect(0, 0, w, h, (x, y) => { const row = Math.floor(y / 6), brick = (x + (row % 2) * 7) % 14; return y % 6 === 0 || brick === 0 ? 0.05 : 0.11 + odd(Math.floor((x + (row % 2) * 7) / 14) * 3.3 + row * 9.1) * 0.05; });
    const wide = Math.min(150, Math.round(w * 0.52)), x = Math.round(w * 0.54 - wide / 2), y = Math.round(f * 0.14), tall = Math.round(f * 0.72), floor = y + tall;
    l.glow(x + wide / 2, y + tall / 2, wide, 0.2);
    l.rect(x - 4, y - 4, wide + 8, tall + 8, 0.02); l.rect(x - 6, floor + 3, wide + 12, 4, 0.3); l.rect(x - 6, floor + 3, wide + 12, 1, 0.44);
    const lamp = { x: x + wide * 0.42, y: y + tall * 0.24 };
    l.rect(x, y, wide, tall, (a, b) => { const down = b - lamp.y, cone = down > 0 ? Math.max(0, 1 - Math.abs(a - lamp.x) / (6 + down * 0.95)) : 0; return 0.32 + 0.12 * ((b - y) / tall) + cone * 0.5 * (1 - down / tall / 1.7); });
    for (let i = 0; i < 9; i += 1) { const a = x + wide * 0.72 + (i % 5) * 7, b = y + tall * (i < 5 ? 0.34 : 0.54); if (a < x + wide - 5) { l.rect(a, b - 8, 3, 8, 0.1); l.rect(a + 1, b - 11, 1, 3, 0.1); l.set(a, b - 6, 0.8); } }
    for (const k of [0.34, 0.54]) l.rect(x + wide * 0.69, y + tall * k, wide * 0.31, 2, 0.12);
    l.rect(lamp.x, y, 1, tall * 0.2, 0.03); for (let j = 0; j < 5; j += 1) l.rect(lamp.x - 3 - j, lamp.y - 5 + j, 7 + j * 2, 1, 0.05); l.rect(lamp.x - 5, lamp.y, 11, 2, 1);
    // An upright piano, and whoever is still at it.
    const px = Math.round(x + wide * 0.2), py = floor, k = tall / 74; l.rect(px, py - 34 * k, 13 * k, 34 * k, 0.05); l.rect(px + 13 * k, py - 21 * k, 10 * k, 4 * k, 0.05); l.rect(px + 13 * k, py - 22 * k, 10 * k, 1, 0.95); l.rect(px + 20 * k, py - 17 * k, 2, 17 * k, 0.05); l.rect(px + 2, py - 40 * k, 5 * k, 6 * k, 0.9);
    const man = px + 36 * k; l.disc(man, py - 43 * k, 5 * k, 0.05); for (let j = 0; j < 24 * k; j += 1) l.rect(man - 5 * k + Math.min(2, j / 9), py - 37 * k + j, 11 * k, 1, 0.05); l.line(man - 3 * k, py - 32 * k, man - 13 * k, py - 23 * k, 0.05); l.line(man - 3 * k, py - 31 * k, man - 13 * k, py - 22 * k, 0.05); l.rect(man - 13 * k, py - 15 * k, 12 * k, 4 * k, 0.05); l.rect(man - 13 * k, py - 14 * k, 3 * k, 14 * k, 0.05); l.rect(man - 5 * k, py - 13 * k, 12 * k, 3 * k, 0.05); l.rect(man, py - 11 * k, 2, 11 * k, 0.05);
    l.rect(x + wide * 0.64, y, 3, tall, 0.03); l.rect(x, y + tall * 0.12, wide, 2, 0.03);
    // Its sign, on a bracket.
    const sx = x > 40 ? x - 25 : x + wide + 9, sy = Math.round(y + 2); l.rect(sx - 1, sy - 1, 14, 40, 0.02); l.rect(x > 40 ? sx + 12 : sx - 8, sy + 4, 8, 1, 0.02);
    const smoke = Array.from({ length: 14 }, (_, i) => i);
    return (put, t) => {
      const on = !(t % 97 < 3 || t % 97 === 6);
      [["L", "10 10 10 10 11"], ["A", "010 101 111 101 101"], ["T", "111 010 010 010 010"], ["E", "111 100 110 100 111"]].forEach(([, rows], n) => rows.split(" ").forEach((row, j) => [...row].forEach((mark, i) => mark === "1" && put(sx + 4 + i, sy + 3 + n * 9 + j, on ? 247 : 84))));
      if (on) for (let i = 0; i < 40; i += 3) { put(sx - 2, sy + i, 84); put(sx + 14, sy + i, 84); }
      const hand = Math.floor(t / 5) % 3; put(man - 13 * k - hand, py - 23 * k, 30); put(man - 14 * k - hand, py - 23 * k, 30);
      for (const i of smoke) { const b = (i * 5 + t * 0.6) % 60; put(lamp.x + 14 + Math.sin(b * 0.16 + t * 0.03) * (1 + b * 0.09), py - 24 * k - b * 0.8 * k, b < 30 ? 204 : 163); }
      const cat = floor + 2, tail = Math.sin(t * 0.12) * 3; for (let i = 0; i < 6; i += 1) put(x + wide * 0.86 + 7 + i * 0.4 + (tail * i) / 6, cat + 5 + i, 13);
      for (const [a, b, c, d] of [[0, -6, 8, 6], [-3, -10, 6, 5], [-3, -12, 1, 2], [1, -12, 1, 2]]) for (let j = 0; j < d; j += 1) for (let i = 0; i < c; i += 1) put(x + wide * 0.86 + a + i, cat + b + j + 1, 13);
    };
  },
  // From a seat by the window, going somewhere.
  "night-train"(l, w, h, f) {
    sky(l, 0.05, 0.26, f * 0.8); stars(l, w / 5, f * 0.5, 6); moon(l, w * 0.74, f * 0.24, Math.max(6, f * 0.075));
    const far = [], mid = []; for (let i = 0; i < 1200; i += 1) { far.push(Math.sin(i * TAU / 1200 * 3) * 0.5 + Math.sin(i * TAU / 1200 * 7 + 1) * 0.3); mid.push(Math.sin(i * TAU / 1200 * 5 + 2) * 0.5 + Math.sin(i * TAU / 1200 * 13) * 0.2); }
    const gray = [30, 13], homes = Array.from({ length: 9 }, (_, i) => ({ at: i * 133 + odd(i) * 70, up: odd(i + 5) * 5, two: odd(i + 8) > 0.5 }));
    return (put, t) => {
      for (let x = 0; x < w; x += 1) {
        const a = Math.round(f * 0.62 - far[Math.floor(x + t * 0.35) % 1200] * f * 0.09), b = Math.round(f * 0.76 - mid[Math.floor(x + t * 1.5) % 1200] * f * 0.07);
        for (let y = a; y < b; y += 1) put(x, y, y === a ? 84 : (x + y) % 2 ? 52 : 60);
        for (let y = b; y < h; y += 1) put(x, y, y === b ? 60 : y > f * 0.92 && odd(Math.floor(x / 3 + t * 5) + y * 31) > 0.86 ? 52 : gray[(x + y) & 1]);
      }
      for (const { at, up, two } of homes) { const x = ((at - t * 1.5) % 1200 + 1200) % 1200 - 20, y = f * 0.79 + up; for (const c of two ? [0, 6] : [0]) for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) put(x + c + i, y + j, 232); }
      const gap = 170, off = (t * 11) % gap, wire = f * 0.2;
      for (let n = -1; n <= w / gap + 1; n += 1) { const x = n * gap - off + gap; for (let y = wire - 6; y < h; y += 1) { put(x, y, 13); put(x + 1, y, 13); put(x + 2, y, 52); } for (let i = -7; i < 10; i += 1) { put(x + i, wire, 13); put(x + i, wire + 5, 13); } for (let i = 0; i < gap; i += 1) { const dip = Math.sin((i / gap) * Math.PI) * f * 0.09; put(x + i, wire - 2 + dip, 104); put(x + i, wire + 4 + dip, 84); } }
    };
  },
  // The harbor, with the tide a long way out.
  "low-tide"(l, w, h, f) {
    const sea = Math.round(f * 0.52), sand = Math.round(f * 0.86), lx = Math.round(w * 0.8), ly = Math.round(f * 0.2);
    sky(l, 0.34, 0.74, sea);
    for (const [y, x, long, k] of [[0.2, 0.16, 120, 5], [0.31, 0.5, 170, 4], [0.12, 0.62, 90, 4]]) for (let i = 0; i < long; i += 1) { const t = Math.sin((i / long) * Math.PI); l.rect(w * x - long / 2 + i, f * y - t * k, 1, t * k * 1.6, 0.8); }
    l.rect(0, sea, w, h - sea, (x, y) => mix(0.5, 0.36, (y - sea) / (sand - sea)) + 0.24 * Math.max(0, 1 - Math.abs(x - w * 0.42) / (14 + (y - sea) * 0.8)));
    for (let x = 0; x < w; x += 1) { const y = sand + Math.round(roll(x, 2) * 4); l.rect(x, y, 1, h - y, (a, b) => 0.78 - (b - y) * 0.0016 + (odd(a * 1.7 + b * 5.3) > 0.93 ? -0.14 : 0)); }
    // The wall, and the light at its end.
    for (let x = lx - 26; x < w; x += 1) l.rect(x, sea - 3 - (x > lx - 20 ? 2 : 0), 1, 9, 0.2); l.rect(lx - 26, sea - 5, w, 1, 0.42);
    for (let y = ly; y < sea - 4; y += 1) { const half = 4 + (y - ly) * 0.07; l.rect(lx - half, y, half * 2 + 1, 1, (a) => (Math.floor((y - ly) / 11) % 2 ? 0.24 : 0.94) - Math.max(0, a - lx) * 0.05); }
    l.rect(lx - 7, ly - 1, 15, 2, 0.06); l.rect(lx - 4, ly - 9, 9, 8, 0.98); l.rect(lx, ly - 9, 1, 8, 0.1); for (let j = 0; j < 5; j += 1) l.rect(lx - 1 - j, ly - 14 + j, 3 + j * 2, 1, 0.06);
    // A rowing boat left on the sand.
    const bx = Math.round(w * 0.14), by = sand + 1; for (let j = 0; j < 8; j += 1) l.rect(bx + j, by + j - 6, 38 - j * 2, 1, j ? 0.18 : 0.9); l.line(bx + 40, by - 2, bx + 56, by + 5, 0.3);
    return (put, t) => {
      for (let row = 0; row < 9; row += 1) { const y = sea + 5 + row * row * 0.42 + row * 1.6; if (y < sand) for (let i = 0; i < w / 26; i += 1) { const x = ((i * 31 + row * 17 + Math.sin(t * 0.045 + row) * 12) % (w + 20) + w + 20) % (w + 20) - 10; for (let k = 0; k < 5 + row; k += 1) put(x + k, y, row % 3 ? 190 : 232); } }
      const reach = Math.sin(t * 0.055) * 5 + 3; for (let x = 0; x < w; x += 1) { const y = sand + Math.round(roll(x, 2) * 4) + reach + Math.sin(x * 0.09 + t * 0.03) * 1.6; put(x, y, 247); put(x, y - 1, 232); for (let j = 2; j < 8; j += 1) if ((x + j) % 3) put(x, y - j, 122); }
      const turn = (t * 0.07) % TAU, face = Math.cos(turn), long = Math.abs(face) * w * 0.5; if (long > 12) for (let i = 8; i < long; i += 1) for (let j = -i * 0.07; j <= i * 0.07; j += 1) if ((i + Math.round(j)) % 2 === 0) put(lx + Math.sign(face) * i, ly - 5 + j, 232);
      const bob = Math.sin(t * 0.13) * 1.3, x = w * 0.5 + Math.sin(t * 0.01) * 14, y = sea + 7 + bob; for (let j = 0; j < 4; j += 1) for (let i = j; i < 19 - j; i += 1) put(x + i, y + j, 30); for (let j = 1; j < 19; j += 1) { put(x + 9, y - j, 30); for (let i = 0; i < (19 - j) * 0.45; i += 1) put(x + 11 + i, y - j, 240); for (let i = 0; i < (15 - j) * 0.3; i += 1) put(x + 7 - i, y - j, 204); }
    };
  },
  // The café on the corner, from the table by the window.
  "corner-table"(l, w, h, f) {
    const floor = Math.round(f * 0.93), bar = Math.round(f * 0.56);
    l.rect(0, 0, w, h, (x, y) => (y < bar ? 0.62 : 0.5) - (x % 16 === 0 && y > f * 0.4 ? 0.08 : 0));
    l.rect(0, Math.round(f * 0.4), w, 2, 0.36); l.rect(0, floor, w, h - floor, (x, y) => (((Math.floor(x / 12) + Math.floor((y - floor) / 7)) & 1) ? 0.36 : 0.56));
    // Its door and its front window, on the street.
    const dx = Math.round(w * 0.06), dt = Math.round(f * 0.18); l.rect(dx, dt, 34, floor - dt, 0.12); l.rect(dx + 4, dt + 4, 26, (floor - dt) * 0.62, 0.95); l.rect(dx + 28, dt + (floor - dt) * 0.7, 2, 6, 0.9); l.rect(dx + 9, dt + 12, 15, 7, 0.2); l.rect(dx + 11, dt + 14, 11, 1, 0.9); l.rect(dx + 11, dt + 16, 8, 1, 0.9);
    const gx = dx + 44, gw = Math.max(40, Math.round(w * 0.24)), gh = Math.round(f * 0.5); l.rect(gx - 3, dt - 3, gw + 6, gh + 6, 0.12); l.rect(gx, dt, gw, gh, (x, y) => 0.97 - (y - dt) / gh * 0.12); l.rect(gx, dt + gh - 5, gw, 5, 0.7); l.rect(gx + gw / 2, dt, 2, gh, 0.12);
    // The counter, with the shelves over it.
    const cx = Math.round(w * 0.6); l.rect(cx, Math.round(f * 0.14), w - cx, 2, 0.14); l.rect(cx, Math.round(f * 0.3), w - cx, 2, 0.14);
    for (let x = cx + 5; x < w - 6; x += 9) { const a = Math.round(f * 0.14), b = Math.round(f * 0.3), k = odd(x); if (k > 0.3) { l.rect(x, a - 6, 5, 6, k > 0.65 ? 0.95 : 0.22); l.rect(x + 5, a - 5, 1, 3, 0.3); } else l.rect(x + 1, a - 10, 3, 10, 0.2); l.rect(x, b - (k > 0.5 ? 5 : 8), 6, k > 0.5 ? 5 : 8, k > 0.5 ? 0.92 : 0.26); }
    l.rect(cx, bar, w - cx, floor - bar, 0.2); l.rect(cx - 3, bar - 3, w - cx + 3, 4, 0.8); for (let x = cx + 6; x < w; x += 22) l.rect(x, bar + 7, 16, floor - bar - 13, 0.28);
    l.rect(cx + 14, bar - 21, 28, 18, 0.1); l.rect(cx + 14, bar - 21, 28, 2, 0.5); l.rect(cx + 18, bar - 14, 5, 4, 0.9); l.rect(cx + 30, bar - 14, 5, 4, 0.9); l.rect(cx + 22, bar - 8, 3, 3, 0.7);
    someone(l, cx + 58, bar + 4, 40, 0.08); l.rect(cx, bar + 1, w - cx, 6, 0.2);
    for (const x of [w * 0.4, w * 0.62, w * 0.86]) { l.rect(x, 0, 1, f * 0.12, 0.1); for (let j = 0; j < 6; j += 1) l.rect(x - 2 - j, f * 0.12 + j, 5 + j * 2, 1, 0.1); l.rect(x - 6, f * 0.12 + 6, 13, 2, 1); l.glow(x, f * 0.12 + 8, 46, 0.24); }
    // Two people who come every day.
    const table = Math.round(w * 0.42), ty = floor - 13; for (const [x, tone] of [[table - 17, 0.1], [table + 17, 0.86]]) { l.disc(x, ty - 18, 4, 0.1); for (let j = 0; j < 17; j += 1) l.rect(x - 4 - Math.min(2, j / 5), ty - 13 + j, 9 + Math.min(4, j / 3), 1, tone); l.rect(x - 5, ty + 4, 11, 3, 0.12); l.rect(x - 4, ty + 7, 2, 7, 0.12); l.rect(x + 3, ty + 7, 2, 7, 0.12); } l.rect(table - 11, ty, 23, 2, 0.95); l.rect(table, ty + 2, 1, 12, 0.1); l.rect(table - 7, ty - 4, 4, 4, 1); l.rect(table + 4, ty - 4, 4, 4, 1);
    return (put, t, moment) => {
      for (const [x, y] of [[table - 5, ty - 6], [table + 6, ty - 6], [cx + 24, bar - 23]]) for (let i = 0; i < 9; i += 1) put(x + Math.sin(t * 0.14 + i * 0.7) * (0.6 + i * 0.16), y - i * 1.6, i < 5 ? 247 : 204);
      const walk = gx - 10 + ((t * 0.5) % (gw * 3.2)); if (walk > gx + 3 && walk < gx + gw - 4) { const foot = dt + gh - 3, step = Math.floor(t / 3) % 2; for (let j = 0; j < 22; j += 1) { const half = j < 5 ? 2 : j < 15 ? 3 : 1; for (let i = -half; i <= half; i += 1) if (j < 15 || (i + step) % 2 === 0) put(walk + i, foot - 22 + j, 52); } for (let i = -6; i < 7; i += 1) for (let j = 0; j < 3 - Math.abs(i) / 3; j += 1) put(walk + i, foot - 25 - j, 30); }
      if (moment && Math.floor(t / 2) % 2) { put(dx + 16, dt - 3, 247); put(dx + 18, dt - 4, 247); }
      const nod = Math.floor(t / 14) % 4 === 0 ? 1 : 0; for (let i = -3; i < 4; i += 1) put(table - 17 + i, ty - 22 + nod, 24);
    };
  },
  // The fire lit, the chair pulled up to it, and the weather kept on the other side of the glass.
  hearth(l, w, h, f) {
    const floor = Math.round(f * 0.9), k = f / 150, half = Math.round(Math.min(58 * k, w * 0.2)), fx = Math.round(w * 0.52), top = floor - Math.round(74 * k);
    l.rect(0, 0, w, h, (x, y) => (y < floor ? 0.17 + (x % 11 === 0 ? -0.05 : 0) : ((y - floor) % 9 === 0 || (x + Math.floor((y - floor) / 9) * 37) % 74 === 0 ? 0.1 : 0.24)));
    l.glow(fx, floor - 20 * k, Math.min(w * 0.6, 210 * k), 0.42);
    // The chimney, its stones, the shelf over the fire and what's kept on it.
    const cw = half + Math.round(22 * k); l.rect(fx - cw, 0, cw * 2, floor, (x, y) => { const row = Math.floor(y / 8), at = x - fx + 400 + (row % 2) * 8; return y % 8 === 0 || at % 16 === 0 ? 0.13 : 0.3 + odd(Math.floor(at / 16) * 5.3 + row * 3.1) * 0.12; });
    l.rect(fx - half, top, half * 2, floor - top, 0.04); for (let i = -half - 4; i < half + 4; i += 7) l.rect(fx + i, top - 8, 6, 8, 0.5 + odd(i) * 0.12);
    const shelf = top - Math.round(18 * k); l.rect(fx - cw - 6, shelf, cw * 2 + 12, 5, 0.1); l.rect(fx - cw - 6, shelf, cw * 2 + 12, 1, 0.7);
    l.rect(fx - 9, shelf - 17, 19, 17, 0.08); l.disc(fx, shelf - 9, 6, 0.95); l.line(fx, shelf - 9, fx, shelf - 13, 0.05); l.line(fx, shelf - 9, fx + 3, shelf - 8, 0.05);
    for (const x of [-cw + 5, cw - 9]) { l.rect(fx + x, shelf - 12, 3, 12, 0.92); l.rect(fx + x - 2, shelf - 2, 7, 2, 0.1); l.glow(fx + x + 1, shelf - 15, 16, 0.34); } for (const [i, tall] of [11, 13, 9, 12].entries()) l.rect(fx + 17 + i * 4, shelf - tall, 3, tall, i % 2 ? 0.62 : 0.16);
    // The window on the left, and a chair with somebody asleep beside it.
    const ww = Math.round(Math.min(64 * k, (fx - cw) - 16)), wx = Math.round((fx - cw - ww) / 2), wy = Math.round(f * 0.2), wh = Math.round(f * 0.38); l.rect(wx - 3, wy - 3, ww + 6, wh + 6, 0.06); l.rect(wx, wy, ww, wh, (x, y) => mix(0.2, 0.42, (y - wy) / wh)); for (let i = 0; i < 4; i += 1) pine(l, wx + ww * (0.16 + i * 0.24), wy + wh, wh * (0.4 + odd(i) * 0.3), 0.1); l.rect(wx - 5, wy + wh + 3, ww + 10, 3, 0.5);
    const ax = Math.round(fx + cw + 34 * k), arm = floor - 1; if (ax < w - 20) { l.rect(ax + 8 * k, arm - 52 * k, 14 * k, 48 * k, 0.07); l.rect(ax - 14 * k, arm - 26 * k, 36 * k, 22 * k, 0.07); l.rect(ax - 16 * k, arm - 30 * k, 26 * k, 7 * k, 0.11); l.rect(ax + 6 * k, arm - 50 * k, 2, 22 * k, 0.55); l.rect(ax - 16 * k, arm - 30 * k, 26 * k, 1, 0.55); l.rect(ax - 14 * k, arm - 4 * k, 3, 5 * k, 0.03); l.rect(ax + 19 * k, arm - 4 * k, 3, 5 * k, 0.03); }
    const dog = Math.round(fx - half - 6 * k); l.rect(fx - cw - 14, floor + 2, cw * 2 + 28, Math.max(5, 9 * k), (x, y) => ((x + y) % 8 < 2 ? 0.62 : 0.34)); for (let i = -13; i <= 13; i += 1) { const r = Math.sqrt(1 - (i / 13.5) ** 2) * 7 * k; l.rect(dog + i * k, floor + 4 - r, 2, r + 3, 0.03); l.rect(dog + i * k, floor + 5 - r, 2, r, i > 6 ? 0.86 : 0.7); } l.disc(dog + 13 * k, floor + 2 - 2 * k, 4.4 * k, 0.03); l.disc(dog + 13 * k, floor + 2 - 2 * k, 3.4 * k, 0.86); l.rect(dog + 15 * k, floor - k + 1, 5 * k, 3 * k, 0.86); l.rect(dog + 19 * k, floor - k + 1, 2, 2, 0.03); l.rect(dog + 10 * k, floor - 4 * k + 1, 3 * k, 5 * k, 0.3); l.set(dog + 14 * k, floor - k, 0.05);
    const snow = Array.from({ length: Math.round(ww * wh / 60) }, (_, i) => ({ x: odd(i) * ww, y: odd(i + 500) * wh, fast: 2 + odd(i + 900) * 3 }));
    return (put, t) => {
      const gust = Math.sin(t * 0.021) * 1.2 + 1.8, bar = Math.round(ww / 2), foot = floor - 4 * k;
      for (const { x, y, fast } of snow) { const a = Math.floor((x + t * fast * gust * 0.6) % ww), b = Math.floor((y + t * fast * 0.5) % wh); put(wx + a, wy + b, 247); put(wx + a + (a < ww - 1 ? 1 : 0), wy + b, 190); }
      for (let i = 0; i < wh; i += 1) { put(wx + bar, wy + i, 13); put(wx + bar + 1, wy + i, 13); } for (let i = 0; i < ww; i += 1) put(wx + i, wy + Math.round(wh * 0.45), 13);
      for (const [count, high, gray, thick, seed] of [[8, 46, 122, 9, 0], [7, 36, 204, 7, 20], [5, 24, 247, 5, 40]]) for (let i = 0; i < count; i += 1) {
        const u0 = (i + 0.5) / count, x = fx + (u0 - 0.5) * half * (seed ? 1.2 : 1.5), tall = (high * (0.5 + 0.5 * Math.sin(u0 * Math.PI)) + Math.sin(t * 0.55 + i * 2.1 + seed) * 6 + Math.sin(t * 0.23 + i * 4) * 5) * k;
        for (let j = 0; j < tall; j += 1) { const u = j / tall, body = thick * k * (1 - u) ** 0.7, lean = Math.sin(t * 0.3 + j * 0.13 + i) * u * 4 * k; for (let a = -body; a <= body; a += 1) put(x + a + lean, foot - 3 * k - j, gray); }
      }
      for (const [x0, y0, x1, y1] of [[-0.8, 1, 0.7, -4], [-0.7, -4, 0.8, 1]]) for (let i = 0; i <= half * 2; i += 1) for (let j = 0; j < 5 * k; j += 1) put(fx + half * (x0 + ((x1 - x0) * i) / half / 2), foot + 2 * k + (y0 + ((y1 - y0) * i) / half / 2) * k - j, j > 4 * k - 1 ? 132 : 30);
      for (let i = 0; i < 6; i += 1) { const b = (t * (0.7 + odd(i)) + i * 13) % (52 * k); put(fx + (odd(i + 3) - 0.5) * half + Math.sin(b * 0.2 + i) * 3, foot - 14 * k - b, 247); }
      const breath = Math.sin(t * 0.13) > 0 ? 1 : 0; if (breath) for (let i = -7; i < 6; i += 1) { const y = floor + 4 - Math.sqrt(1 - (i / 13.5) ** 2) * 7 * k; put(dog + i * k, y - 1, 13); put(dog + i * k, y, 190); }
    };
  },
  // A field at the end of a hot day, and nobody about.
  "long-grass"(l, w, h, f) {
    sky(l, 0.06, 0.34, f * 0.74); stars(l, w / 3, f * 0.6, 12); moon(l, w * 0.24, f * 0.26, Math.max(7, f * 0.085), Math.max(3, f * 0.035));
    for (let i = 0; i < w; i += 1) for (let j = -9; j < 9; j += 1) if (odd(i * 3 + j * 71) > 0.93) l.add(i, f * 0.44 - i * (f * 0.3 / w) + j * 1.6, 0.3); // the Milky Way, faintly
    land(l, f * 0.66, f * 0.05, 5, 0.24); land(l, f * 0.76, f * 0.03, 8, 0.16);
    const tx = Math.round(w * 0.7), ty = Math.round(f * 0.77), k = f / 150; l.rect(tx - 2 * k, ty - 26 * k, 4 * k + 1, 28 * k, 0.03); for (const [x, y, r] of [[0, -42, 17], [-14, -34, 12], [14, -36, 13], [-6, -52, 11], [8, -54, 10], [-20, -29, 8], [22, -29, 8]]) l.disc(tx + x * k, ty + y * k, r * k, 0.05); for (let i = 0; i < 40; i += 1) l.set(tx + (odd(i) - 0.7) * 44 * k, ty - (30 + odd(i + 50) * 32) * k, 0.17);
    l.rect(0, Math.round(f * 0.8), w, h, (x, y) => 0.12 + Math.min(0.06, (y - f * 0.8) * 0.0008));
    for (let i = 0; i < w / 26; i += 1) { const x = i * 26 + 4; l.rect(x, f * 0.72, 2, f * 0.12, 0.05); } l.rect(0, f * 0.745, w, 1, 0.07);
    const blades = Array.from({ length: Math.round(w * 1.1) }, (_, i) => ({ x: odd(i) * w, y: f * 0.84 + odd(i + 300) * (h - f * 0.84), tall: (12 + odd(i + 600) * 22) * Math.max(0.6, k), gray: [40, 60, 84, 104, 132][Math.floor(odd(i + 80) * 5)], seed: odd(i + 9) > 0.8 })).sort((a, b) => a.y - b.y);
    const flies = Array.from({ length: Math.round(w / 22) }, (_, i) => ({ x: odd(i + 21) * w, y: f * (0.6 + odd(i + 61) * 0.36), on: odd(i) * TAU }));
    return (put, t) => {
      for (const { x, y, tall, gray, seed } of blades) { const lean = Math.sin(t * 0.05 - x * 0.022) * 4 + Math.sin(t * 0.021 + x * 0.05) * 2.4; for (let j = 0; j < tall; j += 1) put(x + lean * (j / tall) ** 2, y - j, gray); if (seed) for (let j = 0; j < 5; j += 1) put(x + lean + (j % 2), y - tall - j + 2, gray + 40); }
      for (const [i, { x, y, on }] of flies.entries()) if (Math.sin(t * 0.09 + on) > 0.15) { const a = x + Math.sin(t * 0.031 + i) * 11, b = y + Math.cos(t * 0.043 + i * 2) * 6; for (const [c, d, gray] of [[0, 0, 247], [1, 0, 247], [0, 1, 247], [1, 1, 247], [-1, 0, 122], [2, 1, 122], [0, -1, 122], [1, 2, 122]]) put(a + c, b + d, gray); }
    };
  },
  // Morning fog. Nothing else happens.
  "even-air"(l, w, h, f) {
    sky(l, 0.86, 0.74, f);
    for (const [y, tone, seed] of [[0.5, 0.76, 2], [0.66, 0.68, 5], [0.84, 0.58, 9]]) land(l, f * y, f * 0.06, seed, tone);
    for (let i = 0; i < w / 20; i += 1) { const x = odd(i + 12) * w; pine(l, x, f * 0.67, 12 + odd(i) * f * 0.14, 0.63); } for (let i = 0; i < w / 44; i += 1) { const x = odd(i + 90) * w; pine(l, x, f * 0.87, 20 + odd(i + 6) * f * 0.2, 0.5); }
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) l.add(x, y, 0.1 * Math.sin(y * 0.09 + Math.sin(x * 0.012) * 2) + 0.05);
    const bands = [[0.5, 0.13, 0.17, 232], [0.68, 0.11, -0.11, 240], [0.88, 0.16, 0.22, 247], [0.28, 0.08, 0.08, 240]];
    return (put, t) => {
      for (const [y, thick, go, gray] of bands) for (let x = 0; x < w; x += 1) {
        const a = x + t * go, much = Math.sin(a * 0.017 + y * 9) * 0.5 + Math.sin(a * 0.041 + y * 31) * 0.25 + 0.55; if (much < 0.08) continue;
        const half = f * thick * much, mid = f * y + Math.sin(a * 0.011) * 5; for (let j = -half; j < half; j += 1) { const deep = (1 - Math.abs(j) / half) * much, b = Math.round(mid + j); if (((x * 5 + b * 3) % 8) / 8 < deep) put(x, b, gray); }
      }
    };
  },
  // The old station up on the hill, with one person in it.
  "alder-street"(l, w, h, f) {
    sky(l, 0.05, 0.3, f * 0.85); stars(l, w / 4, f * 0.55, 31); l.glow(w * 0.5, f * 0.95, w * 0.5, 0.16);
    land(l, f * 0.72, f * 0.05, 7, 0.17);
    const hill = (x) => f * 0.98 - f * 0.22 * Math.exp(-(((x - w * 0.5) / (w * 0.34)) ** 2)); for (let x = 0; x < w; x += 1) { const y = Math.round(hill(x)); l.rect(x, y, 1, h - y, (a, b) => 0.07 + (odd(a * 2.3 + b * 9.1) > 0.9 ? 0.07 : 0)); l.set(x, y, 0.26); }
    const k = Math.max(0.55, f / 175), wide = Math.round(112 * k), tall = Math.round(38 * k), x = Math.round(w * 0.47 - wide / 2), y = Math.round(hill(w * 0.5)) + 3 - tall;
    l.rect(x, y, wide, tall + 3, 0.4); for (let b = y + 4; b < y + tall; b += 4) l.rect(x, b, wide, 1, 0.34); for (let j = 0; j < 12 * k; j += 1) l.rect(x - 5 + j, y - j, wide + 10 - j * 2, 1, 0.12); l.rect(x - 5, y + 1, wide + 10, 1, 0.6);
    // Its clock, over the door.
    const cx = Math.round(x + wide / 2), cy = Math.round(y - 17 * k), r = Math.round(9 * k); l.rect(cx - r - 3, cy - r - 2, r * 2 + 7, y - cy + r + 2, 0.36); for (let j = 0; j < 8 * k; j += 1) l.rect(cx - r - 5 + j * 1.4, cy - r - 2 - j, r * 2 + 11 - j * 2.8, 1, 0.1); l.glow(cx, cy, r * 4, 0.3); l.disc(cx, cy, r, 0.05); l.disc(cx, cy, r - 1, 0.97);
    const door = Math.round(12 * k); l.rect(cx - door / 2, y + tall - 21 * k, door, 21 * k + 3, 0.06); l.rect(cx - door / 2 - 8, y + tall - 26 * k, door + 17, 2, 0.1);
    const panes = [-0.4, -0.22, 0.22, 0.4].map((at) => ({ x: Math.round(cx + wide * at - 6 * k), y: Math.round(y + 9 * k), w: Math.round(12 * k), h: Math.round(16 * k) })); for (const [i, q] of panes.entries()) { l.rect(q.x - 1, q.y - 1, q.w + 2, q.h + 2, 0.06); l.rect(q.x, q.y, q.w, q.h, i === 0 ? 0.62 : 0.15); l.rect(q.x + q.w / 2, q.y, 1, q.h, 0.06); }
    // Its mast, and the path up with two lamps.
    const mx = Math.round(x + wide + 26 * k), my = Math.round(hill(mx)), top = Math.round(f * 0.1); for (let b = top; b < my; b += 1) { const half = 1 + ((b - top) / (my - top)) * 9 * k; l.set(mx - half, b, 0.62); l.set(mx + half, b, 0.5); if ((b - top) % 9 === 0) l.rect(mx - half, b, half * 2, 1, 0.5); const z = ((b - top) % 18) / 9 - 1; l.set(mx + half * (z > 0 ? 1 - z * 2 + 0 : 1 + z * 2), b, 0.4); }
    for (const [a, b] of [[x - 24 * k, 0], [x - 58 * k, 0]]) { const q = Math.round(hill(a)) + b; l.rect(a, q - 17 * k, 1, 17 * k, 0.04); l.rect(a - 2, q - 19 * k, 5, 3, 0.96); l.glow(a, q - 17 * k, 24 * k, 0.4); }
    const seen = panes[2];
    return (put, t, moment) => {
      if (t % 26 < 13) for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) put(mx + a, top - 2 + b, 247);
      for (const [turn, long] of [[(t / 1500) * TAU + 2, r * 0.75], [(t / 18000) * TAU + 5.4, r * 0.5]]) for (let i = 0; i < long; i += 1) put(cx + Math.sin(turn) * i, cy - Math.cos(turn) * i, 13);
      if (moment) { for (let b = 0; b < seen.h; b += 1) for (let a = 0; a < seen.w; a += 1) if (a !== Math.floor(seen.w / 2)) put(seen.x + a, seen.y + b, 247); const s = seen.x + seen.w * 0.45 + Math.sin(t * 0.08); for (let b = 0; b < 9 * k; b += 1) for (let a = -(b < 4 * k ? 1.6 : 3) * k; a <= (b < 4 * k ? 1.6 : 3) * k; a += 1) put(s + a, seen.y + seen.h - 9 * k + b, 13); for (let ring = 0; ring < 3; ring += 1) { const wide2 = ((t * 1.1 + ring * 14) % 42) * k + 4; for (let u = -0.9; u <= 0.9; u += 0.07) for (const side of [-1, 1]) put(mx + side * Math.cos(u) * wide2, top - 2 + Math.sin(u) * wide2, wide2 < 24 ? 204 : 122); } }
    };
  },
};

/** A station's place, `w` by `h`, with the top `f` of it clear of the set: its still picture, and what moves in it (`move(put, t, moment)`). */
export function drawPlace(id, w, h, f) {
  const light = new Light(w, h), move = PLACES[id](light, w, h, f), picture = new PixelBuffer(w, h);
  light.level.forEach((value, i) => picture.shade(i % w, Math.floor(i / w), Math.max(0, Math.min(1, value))));
  return { picture, move };
}
export const PLACE_IDS = Object.keys(PLACES);
