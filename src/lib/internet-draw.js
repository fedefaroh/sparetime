// The picture at the head of each site, in the light of the hour, and the map in the directory. Drawn pixels, as wide as the screen
// they're on. No React.
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { drawValley } from "./valley-view.js";

const INK = 13;
const isDark = (part) => part === "night" || part === "evening";

function mast(p, x, foot, tall, wide, gray) {
  for (const side of [-1, 1]) { p.line(x, foot - tall, x + side * wide, foot, gray); p.line(x + 1, foot - tall, x + 1 + side * wide, foot, gray); }
  for (let y = 7; y < tall - 3; y += 8) { const a = (y / tall) * wide, b = (Math.min(tall, y + 8) / tall) * wide; p.line(x - a, foot - tall + y, x + b, foot - tall + y + 8, gray); p.line(x + a, foot - tall + y, x - b, foot - tall + y + 8, gray); p.rect(x - a, foot - tall + y, a * 2 + 1, 1, gray); }
  p.rect(x, foot - tall - 7, 2, 8, gray);
}

/** How long ago something was touched, in moments; and whether it has been turned over from how it was. */
const since = (touched, id, n) => (touched?.[id] ? n - touched[id].n : Infinity);
const turned = (touched, id) => Boolean((touched?.[id]?.count ?? 0) % 2);

// ---- Where things stand, so they can be drawn and touched in the same place ----
const hillOf = (w, h) => { const at = w * 0.7, land = (x) => h * (0.98 - 0.4 * Math.exp(-(((x - at) / (w * 0.24)) ** 2))), x = Math.round(at + Math.min(26, w * 0.09)); return { at, land, mast: { x, foot: Math.round(land(x)) + 2, tall: Math.round(h * 0.5) }, hut: { x: Math.round(at - 38), y: Math.round(land(at - 20)) - 12 } }; };
const windowsOf = (w) => { const count = Math.max(3, Math.floor(w / 52)), step = w / count; return Array.from({ length: count }, (_, i) => Math.round(i * step + (step - 38) / 2)); };
const FOR_SALE = [["tall", 30, "The tall clock"], ["round", 34, "The round clock"], ["cage", 36, "The birdcage"], ["books", 44, "The clock on the books"], ["umbrella", 22, "The umbrella"], ["globe", 40, "The globe"], ["typewriter", 48, "The typewriter"], ["wall", 30, "The clock on the wall"], ["lamp", 34, "The lamp"]];
function shelfOf(w) {
  const room = w - 12, shown = []; let used = 0;
  for (const item of FOR_SALE) if (used + item[1] <= room - 6) { shown.push(item); used += item[1]; }
  const gap = Math.max(0, (room - used) / shown.length); let x = 12;
  return shown.map(([id, wide, name]) => { const box = { id, name, x: Math.round(x), w: wide }; x = Math.round(x) + wide + gap; return box; });
}
/** What can be touched in a site's picture: { id, name, x, y, w, h }. */
export function thingsIn(site, w, h) {
  if (site === "alder") { const { mast: m, hut } = hillOf(w, h); return [{ id: "station", name: "The station’s lights", x: hut.x - 4, y: hut.y - 10, w: 44, h: 32 }, { id: "mast", name: "The mast", x: m.x - 11, y: Math.max(0, m.foot - m.tall - 8), w: 24, h: m.tall + 8 }]; }
  if (site === "tern") return windowsOf(w).slice(0, -1).map((x, i) => ({ id: `window${i}`, name: `Window ${i + 1}`, x, y: 8, w: 38, h: h - 28 }));
  if (site === "wren") return shelfOf(w).map((box) => ({ ...box, x: box.x - 2, y: 15, h: h - 28 }));
  return [];
}

const SCENES = {
  /** The hill, the mast with its light, and the station with somebody in. */
  alder(p, w, h, { part, touched }, n) {
    const dark = isDark(part), random = seeded(31), { at, land, mast: { x, foot }, hut } = hillOf(w, h), lights = dark !== turned(touched, "station");
    drawValley(p, Math.round(w * 1.7), h, part); // wider than the picture, so the mast in it is out of sight: this is that mast, close to
    const gray = { morning: 0.2, day: 0.3, evening: 0.08, night: 0.05 }[part];
    for (let a = 0; a < w; a += 1) for (let y = Math.round(land(a)); y < h; y += 1) p.shade(a, y, y < land(a) + 2 ? gray + 0.2 : gray + ((a * 7 + y * 13) % 11 === 0 ? 0.1 : 0));
    const metal = dark ? 163 : INK;
    mast(p, x, foot, Math.round(h * 0.5), 9, metal);
    // Touched, it sends: three rings, going out over the valley.
    const sent = since(touched, "mast", n), top = foot - Math.round(h * 0.5) - 7;
    if (sent < 16) for (let k = 0; k < 3; k += 1) { const r = (sent - k * 2.4) * 9; if (r > 4 && r < 96) for (let i = 0; i < 400; i += 1) { const [a, b] = [Math.round(x + Math.cos(i / 63.7) * r), Math.round(top + Math.sin(i / 63.7) * r)]; if (b < land(a) && i % 5 < 3) p.set(a, b, dark ? 220 : 30); } }
    if (n % 6 < 3 || sent < 16) { p.rect(x - 1, foot - Math.round(h * 0.5) - 9, 4, 4, 247); }
    p.rect(hut.x - 1, hut.y - 1, 42, 17, INK); p.rect(hut.x, hut.y + 3, 40, 12, dark ? 70 : 220); p.rect(hut.x - 3, hut.y - 2, 46, 5, INK); p.rect(hut.x - 2, hut.y - 1, 44, 2, dark ? 104 : 122);
    for (let i = 0; i < 4; i += 1) p.rect(hut.x + 4 + i * 8, hut.y + 6, 5, 5, lights ? 247 : dark ? 30 : 60); p.rect(hut.x + 35, hut.y + 6, 4, 9, INK);
    p.line(hut.x + 40, hut.y + 1, x - 2, foot - 12, metal);
    for (let i = 0; i < w / 26; i += 1) { const a = random() * w, tall = 5 + random() * 9, b = land(a) + 3 + random() * 6; if (Math.abs(a - at) < 62) continue; for (let j = 0; j < tall; j += 1) for (let c = -Math.round(j * 0.32); c <= j * 0.32; c += 1) p.set(a + c, b - tall + j, INK); }
  },
  /** The reading room from across the street. The corner lamp is always on. */
  tern(p, w, h, { part, open, touched }, n) {
    const dark = isDark(part), stone = dark ? 60 : 146, places = windowsOf(w), count = places.length, step = w / count, low = h - 13;
    for (let y = 0; y < low; y += 1) for (let x = 0; x < w; x += 1) p.set(x, y, y % 7 === 0 || (x + (Math.floor(y / 7) % 2) * 9) % 18 === 0 ? stone - 20 : stone + ((x >> 3) * 7 + (y >> 3) * 5) % 9);
    p.rect(0, 0, w, 5, stone + 30); p.rect(0, 5, w, 1, INK); p.rect(0, low - 5, w, 5, stone + 24); p.rect(0, low - 6, w, 1, INK);
    p.rect(0, low, w, 13, dark ? 30 : 104); p.rect(0, low, w, 1, INK); for (let x = 6; x < w; x += 27) p.rect(x, low + 1, 1, 6, dark ? 13 : 70); p.rect(0, low + 7, w, 1, INK);
    const walker = open && n % 90 < 60 ? step * 0.4 + ((n % 90) / 60) * (w - step * 1.6) : null;
    for (let i = 0; i < count; i += 1) {
      const last = i === count - 1, lit = last || open !== turned(touched, `window${i}`), a = places[i], top = 10, deep = low - 7 - top;
      const inside = (x, y) => y >= 14 || Math.hypot(x - 18.5, y - 14) < (x < 0 ? 0 : 18.8);
      for (let y = -2; y < deep; y += 1) for (let x = -2; x < 40; x += 1) if (y >= 14 || Math.hypot(x - 18.5, y - 14) < 21) p.set(a + x, top + y, y >= 14 && (x < -1 || x > 38) ? stone + 34 : INK);
      const put = (x, y, wide, tall, gray) => { for (let j = y; j < y + tall; j += 1) for (let b = x; b < x + wide; b += 1) if (b >= 0 && b < 38 && j < deep && inside(b, j)) p.set(a + b, top + j, gray); };
      put(0, 0, 38, deep, lit ? 204 : dark ? 30 : 70);
      if (lit) {
        const random = seeded(i * 7 + 3);
        for (let y = 22; y < deep; y += 13) { put(1, y, 36, 1, INK); for (let b = 2; b < 36; ) { const wide = 1 + ((random() * 3) | 0), tall = 6 + ((random() * 5) | 0); if (random() > 0.12) put(b, y - tall, wide, tall, [30, 84, 122, 52][(random() * 4) | 0]); b += wide + (random() > 0.6 ? 1 : 0); } }
        if (walker !== null) { const x = Math.round(walker - a); put(x, 21, 6, 6, INK); put(x - 2, 27, 10, deep, INK); }
      } else put(0, 0, 38, 3, dark ? 13 : 104);
      if (last) { const y = deep - 21; for (let j = 0; j < 7; j += 1) put(24 - j, y + j, 4 + j * 2, 1, 247); put(25, y + 7, 2, 11, INK); put(18, y + 18, 16, 3, INK); }
      put(18, 0, 2, deep, INK); put(0, 14, 38, 2, INK);
    }
  },
  /** The shop window: clocks that don't agree, a birdcage, an umbrella, a globe. */
  wren(p, w, h, { part, open, touched, time }, n) {
    const dark = isDark(part), back = open ? 204 : dark ? 30 : 84, thing = open ? INK : dark ? 84 : INK, pale = open ? 247 : dark ? 52 : 146, floor = h - 13;
    p.rect(0, 0, w, h, back); for (let x = 5; x < w; x += 13) p.rect(x, 15, 1, floor - 15, back - 14);
    p.rect(0, floor, w, 13, dark ? 44 : 104); p.rect(0, floor, w, 1, INK); p.rect(0, floor + 1, w, 2, dark ? 84 : 186); p.rect(0, floor + 3, w, 1, INK);
    const y = (up) => floor - up; let x = 0;
    // None of them agree. One that's touched is put right.
    const hands = time ? [((time.getHours() % 12) + time.getMinutes() / 60) * 0.5236, time.getMinutes() * 0.10472] : [0, 0];
    const clock = (id, cx, cy, r, turn, pace) => { p.disc(cx, cy, r, thing); p.disc(cx, cy, r - 2, pale); for (let i = 0; i < 12; i += 3) p.set(cx + Math.round(Math.sin(i * 0.5236) * (r - 4)), cy + Math.round(Math.cos(i * 0.5236) * (r - 4)), thing); const right = turned(touched, id), long = right ? hands[1] : turn + n * pace, short = right ? hands[0] : turn * 2; p.line(cx, cy, cx + Math.sin(long) * (r - 4), cy - Math.cos(long) * (r - 4), thing); p.line(cx, cy, cx + Math.sin(short) * (r - 7), cy - Math.cos(short) * (r - 7), thing); };
    const THINGS = {
      tall: () => { p.rect(x + 2, y(48), 22, 48, thing); p.rect(x + 4, y(28), 18, 24, pale); clock("tall", x + 13, y(38), 9, 0.7, 0.01); const swing = Math.round(Math.sin(n * 0.8) * 4); p.line(x + 13, y(28), x + 13 + swing, y(13), thing); p.disc(x + 13 + swing, y(11), 3, thing); },
      round: () => { clock("round", x + 14, y(15), 14, 2.2, 0.03); p.rect(x + 3, y(2), 5, 2, thing); p.rect(x + 20, y(2), 5, 2, thing); },
      cage: () => { p.rect(x + 13, 14, 1, y(46) - 14, thing); for (let j = 0; j < 30; j += 1) for (let i = 0; i < 27; i += 1) { const dome = Math.hypot(i - 13, j - 13); if (j < 13 ? Math.abs(dome - 13) < 0.7 || (i % 4 === 1 && dome < 13) : i % 4 === 1 || j === 29 || j === 14 || i === 0 || i === 26) p.set(x + i, y(46) + j, thing); } p.line(x + 26, y(26), x + 32, y(22), thing); p.rect(x + 8, y(25), 11, 1, thing); if (turned(touched, "cage")) { const hop = since(touched, "cage", n) < 1 ? 3 : Math.sin(n * 0.7) > 0.96 ? 1 : 0; ["..###.", ".#####", "#####.", "..#..."].forEach((row, j) => [...row].forEach((c, i) => c === "#" && p.set(x + 10 + i, y(29) + j - hop, open ? INK : 146))); } },
      books: () => { for (const [dx, wide, tall, gray] of [[0, 40, 5, 52], [3, 34, 4, 122], [1, 37, 6, 30], [6, 27, 5, 163]].map((v, i) => [...v.slice(0, 3), open ? v[3] : thing, i])) { const base = { 5: 0, 4: 5, 6: 9 }[tall] ?? 0, up = dx === 6 ? 15 : base; p.rect(x + dx, y(up + tall), wide, tall, INK); p.rect(x + dx + 1, y(up + tall) + 1, wide - 2, tall - 2, gray); } clock("books", x + 19, y(28), 8, 5.4, 0); },
      umbrella: () => { if (turned(touched, "umbrella")) { for (let j = 0; j < 14; j += 1) { const r = Math.round(Math.sqrt(1 - ((13 - j) / 14) ** 2) * 17); p.rect(x + 9 - r, y(42) + j, r * 2 + 1, 1, thing); if (j > 3) for (const k of [-0.5, 0, 0.5]) p.set(x + 9 + Math.round(r * k), y(42) + j, pale); } p.rect(x + 9, y(46), 1, 43, thing); p.rect(x + 9, y(3), 6, 2, thing); p.rect(x + 14, y(6), 2, 4, thing); return; } p.line(x + 9, y(46), x + 9, y(1), thing); for (let j = 0; j < 30; j += 1) p.rect(x + 9 - Math.round(1 + j * 0.13), y(42) + j, Math.round(1 + j * 0.13) * 2 + 1, 1, j % 2 || !open ? thing : 52); p.rect(x + 9, y(3), 6, 2, thing); p.rect(x + 14, y(6), 2, 4, thing); },
      globe: () => { const spun = Math.min(14, since(touched, "globe", n)), turn = n * 0.4 + (touched?.globe ? touched.globe.count * 40 - (14 - spun) ** 2 * 0.2 : 0); p.disc(x + 17, y(25), 16, thing); p.disc(x + 17, y(25), 14, pale); for (let j = -14; j <= 14; j += 1) for (let i = -14; i <= 14; i += 1) if (i * i + j * j < 180 && Math.sin((i + turn) / 3.6) + Math.cos(j / 3.1 + 1) > 0.75) p.set(x + 17 + i, y(25) + j, open ? 122 : thing); p.rect(x + 16, y(9), 3, 7, thing); p.rect(x + 8, y(2), 19, 2, thing); },
      typewriter: () => { const typed = Math.min(4, touched?.typewriter?.count ?? 0), last = Math.min(1, since(touched, "typewriter", n) / 4); p.rect(x, y(17), 40, 17, thing); p.rect(x + 8, y(38), 24, 22, thing); p.rect(x + 9, y(37), 22, 20, pale); for (let j = 0; j <= typed; j += 1) p.rect(x + 12, y(34) + j * 4 - (typed > 3 ? 1 : 0), Math.round((16 - (j % 2) * 5) * (j === typed && typed ? last : 1)), 1, thing); p.rect(x - 1, y(20), 42, 3, thing); for (let i = 0; i < 18; i += 1) p.rect(x + 4 + (i % 9) * 4 - (i > 8 ? 1 : 0), y(12) + (i > 8 ? 5 : 0), 2, 2, pale); },
      wall: () => clock("wall", x + 12, y(34), 12, 4.1, 0.08),
      lamp: () => { const on = turned(touched, "lamp"); if (on) for (let j = -26; j < 30; j += 1) for (let i = -30; i < 31; i += 1) { const far = Math.hypot(i, j * 1.1), [a, b] = [x + 13 + i, y(32) + j]; if (far < 29 && b > 14 && b < floor && a >= 0 && a < w && (far < 19 || (i + j) % 2 === 0)) p.set(a, b, open ? 232 : 122); } p.rect(x + 4, y(4), 18, 4, thing); p.rect(x + 12, y(30), 2, 27, thing); for (let j = 0; j < 13; j += 1) p.rect(x + 9 - Math.round(j * 0.7), y(42) + j, 8 + Math.round(j * 1.4), 1, on || open ? 247 : pale); p.rect(x, y(29), 26, 1, thing); if (on) p.rect(x + 7, y(29), 12, 1, 247); },
    };
    for (const box of shelfOf(w)) { x = box.x; THINGS[box.id](); }
    for (let i = 0; i * 14 < w; i += 1) for (let j = 0; j < 14; j += 1) for (let a = 0; a < 14; a += 1) if (j < 10 || Math.abs(a - 6.5) < 6.8 - (j - 10) * 1.6) p.set(i * 14 + a, j, i % 2 ? (dark ? 146 : 232) : dark ? 30 : 60);
    p.rect(0, 0, w, 1, INK); if (!open) for (let j = 15; j < floor; j += 1) for (let i = (j * 2) % 46; i < w; i += 46) p.set(i, j, back + 34); // the light on the glass
  },
  /** The valley from above: the hill, the lane, the street, and the river between. */
  directory(p, w, h, { part, hot, found = [] }, n) {
    const land = 52, lift = 70, random = seeded(12), river = (x) => h * (0.5 + 0.1 * Math.sin((x / w) * 7 + 0.6)) + (x / w) * h * 0.2, spots = spotsOn(w, h);
    p.rect(0, 0, w, h, land);
    for (let j = 0; j < 4; j += 1) for (let i = 0; i < 9; i += 1) { const [x, y, a, b] = [i * (w / 9), j * (h / 4), w / 9 - 2, h / 4 - 2]; const kind = (random() * 5) | 0; for (let v = 0; v < b; v += 1) for (let u = 0; u < a; u += 1) if (kind === 1 ? v % 4 === 0 : kind === 2 ? u % 5 === 0 : kind === 3 ? (u + v) % 9 === 0 : false) p.set(x + u, y + v, lift - 6); }
    for (let x = 0; x < w; x += 1) { const y = Math.round(river(x)); p.rect(x, y - 5, 1, 11, 30); p.set(x, y - 6, 104); p.set(x, y + 6, 104); if ((x + n) % 23 < 7) p.set(x, y - 1, 104); if ((x + n + 11) % 29 < 5) p.set(x, y + 3, 84); }
    const hill = spots.alder; for (const [a, b] of [[0.16, 0.42], [0.115, 0.3], [0.07, 0.18]]) for (let i = 0; i < 500; i += 1) p.set(hill.x + Math.cos(i / 79.6) * w * a, hill.y + 4 + Math.sin(i / 79.6) * h * b, 122);
    const way = [];
    const road = (list) => list.slice(1).forEach(([x, y], i) => { const [a, b] = list[i], long = Math.hypot(x - a, y - b); for (let q = 0; q < long; q += 1) { const [u, v] = [Math.round(a + ((x - a) * q) / long), Math.round(b + ((y - b) * q) / long)]; p.rect(u - 1, v - 1, 3, 3, 146); way.push([u, v]); } });
    const cross = Math.round(w * 0.33), over = river(cross), { alder, tern, wren } = spots;
    road([[wren.x, wren.y + 11], [cross - 14, wren.y + 11], [cross, over + 9], [cross, over - 9], [cross + 12, tern.y + 13], [tern.x, tern.y + 13], [tern.x + w * 0.12, tern.y + 13], [alder.x - w * 0.12, alder.y + 16], [alder.x, alder.y + 12]]);
    p.rect(cross - 4, over - 8, 9, 17, INK); p.rect(cross - 3, over - 8, 7, 17, 204); for (let j = -6; j < 8; j += 3) p.rect(cross - 3, over + j, 7, 1, 122);
    const clear = (x, y) => found.every((id) => { const f = foundOn(w, h)[id]; return Math.abs(x - f.x) > 34 || Math.abs(y - f.y) > 14; }) && Math.abs(y - river(x)) > 11 && Object.values(spots).every((s) => Math.abs(x - s.x) > 34 || y < s.y - 26 || y > s.y + 34) && x > 4 && x < w - 5 && y > 5 && y < h - 5;
    for (let i = 0; i < (w * h) / 190; i += 1) { const x = Math.round(random() * w), y = Math.round(random() * h), house = random() > 0.8; if (!clear(x, y)) continue; if (house) { p.rect(x - 4, y - 2, 9, 6, INK); p.rect(x - 3, y - 1, 7, 4, 122); p.rect(x - 3, y - 1, 7, 1, 186); } else { p.disc(x, y, 2, 30); p.disc(x - 1, y - 1, 1, 104); } }
    // The number four bus, there and back, with a wait at each end.
    const trip = way.length + 60, at = Math.floor(n * 2.2) % (trip * 2), leg = Math.min(way.length - 1, Math.max(0, (at < trip ? at : trip * 2 - at) - 30)), [bx, by] = way[leg];
    p.rect(bx - 6, by - 5, 13, 8, INK); p.rect(bx - 5, by - 4, 11, 6, 247); for (let i = 0; i < 3; i += 1) p.rect(bx - 4 + i * 4, by - 3, 2, 2, INK); p.rect(bx - 4, by + 2, 2, 2, INK); p.rect(bx + 3, by + 2, 2, 2, INK);
    // Places somebody has found for themselves have a lamp in the window.
    for (const id of found) { const { x, y } = foundOn(w, h)[id]; p.rect(x - 6, y - 15, 13, 10, INK); p.rect(x - 5, y - 14, 11, 8, 104); p.line(x - 7, y - 15, x, y - 20, INK); p.line(x, y - 20, x + 7, y - 15, INK); p.rect(x - 4, y - 17, 9, 2, 104); p.rect(x - 2, y - 12, 5, 5, n % 40 < 38 ? 247 : 163); }
    mast(p, alder.x, alder.y + 11, 24, 6, 247); if (n % 6 < 3) p.rect(alder.x - 1, alder.y - 22, 4, 4, 247);
    p.rect(tern.x - 23, tern.y - 11, 47, 22, INK); p.rect(tern.x - 22, tern.y - 10, 45, 20, 220); p.rect(tern.x - 22, tern.y - 10, 45, 4, 146); for (let i = 0; i < 6; i += 1) p.rect(tern.x - 18 + i * 7, tern.y - 3, 4, 10, isDark(part) && i !== 5 ? 84 : INK);
    p.rect(wren.x - 17, wren.y - 11, 34, 22, INK); p.rect(wren.x - 16, wren.y - 10, 32, 20, 204); for (let i = 0; i < 8; i += 1) p.rect(wren.x - 16 + i * 4, wren.y - 10, 4, 6, i % 2 ? 247 : 60); p.rect(wren.x - 12, wren.y - 1, 14, 8, INK); p.rect(wren.x + 6, wren.y - 1, 6, 11, INK);
    // What's being pointed at has its corners marked.
    const mark = { ...spots, ...foundOn(w, h) }[hot];
    if (mark) { const small = !spots[hot], [a, b] = small ? [12, 9] : [hot === "tern" ? 28 : 22, hot === "alder" ? 24 : 16], [cx, cy] = [mark.x, mark.y - (small ? 12 : hot === "alder" ? 5 : 0)]; for (const i of [-1, 1]) for (const j of [-1, 1]) { p.rect(i < 0 ? cx - a : cx + a - 6, cy + j * b, 7, 2, 247); p.rect(cx + i * a, j < 0 ? cy - b : cy + b - 5, 2, 7, 247); } }
  },
};
/** Where each site stands on the map. */
export const spotsOn = (w, h) => Object.fromEntries([["alder", 0.84, 0.36], ["tern", 0.52, 0.22], ["wren", 0.17, 0.68]].map(([id, x, y]) => [id, { x: Math.round(w * x), y: Math.round(h * y) }]));

/** And the ones the directory leaves out, once they've been found. */
export const foundOn = (w, h) => Object.fromEntries([["night", w < 260 ? 0.75 : 0.7, 0.84], ["third-channel", w < 260 ? 0.44 : 0.46, 0.84], ["back-room", 0.17, 0.33]].map(([id, x, y]) => [id, { x: Math.round(w * x), y: Math.round(h * y) }]));
/** The hours somebody is in. The station and the directory always have someone. */
export const OPEN = { tern: { from: 17, to: 2 }, wren: { from: 10, to: 18 } };

export const ABOUT_PICTURE = {
  alder: "A radio mast on a hill, with a small station beside it and the town below.",
  tern: "The reading room from the street. Tall windows full of books, and a lamp in the corner one.",
  wren: "A shop window with clocks, a birdcage, an umbrella, a globe and a typewriter.",
  directory: "A map of the valley. The shop, the reading room and the station, with a road between them and a river.",
};
/**
 * One site's picture, `w` by `h`. `part` is the hour's light, `open` whether anybody's in, `touched` what's been touched there
 * ({ count, n }, by its id in thingsIn), `hot` and `found` the map's, and `n` counts moments. */
export function drawSite(id, w, h, moment, n = 0) {
  const p = new PixelBuffer(w, h);
  SCENES[id](p, w, h, moment, n);
  return p;
}
