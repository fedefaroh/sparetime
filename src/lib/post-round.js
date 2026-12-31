// The round, by morning: the lane with the night's houses along it, and Ines Holm on her bicycle, who stops at each one whose
// letter is being told about. Whoever lives there comes to the door. No React.
import { drawHome, heightOf, homeOf } from "./lamp-homes.js";
import { drawTree } from "./lamp-lane.js";
import { Light } from "./night-drive-light.js";
import { holeOf } from "./night-post-people.js";
import { seeded } from "./pixel-buffer.js";

const FLOORS = 6;
/** Where each letter's house stands along the lane: { id, at, floor }. The hotel is one building, however many letters it gets. */
export function stopsOf(ids) {
  const homes = []; for (const id of ids) { const key = id.startsWith("hotel") ? "hotel" : id; if (!homes.includes(key)) homes.push(key); }
  return { homes, stops: ids.map((id) => ({ id, home: homes.indexOf(id.startsWith("hotel") ? "hotel" : id), floor: id.startsWith("hotel") ? Number(id.at(-1)) : 0 })) };
}

/** Her bicycle, `s` as high as she is on it. */
function drawInes(p, x, foot, s, left, turn, moving, letters) {
  const d = left ? -1 : 1, u = s / 18, X = (a) => x + a * u * d, Y = (b) => foot - b * u, line = (a, b, c, e, v = 0.04, thick = 1) => { for (let i = 0; i < Math.max(1, Math.round(thick * u)); i += 1) p.line(Math.round(X(a)), Math.round(Y(b)) + i, Math.round(X(c)), Math.round(Y(e)) + i, v); }, box = (a, b, w, h, v) => p.rect(Math.min(X(a), X(a + w)), Y(b + h), Math.max(1, w * u), Math.max(1, h * u), v);
  for (const a of [-5.4, 5.4]) { const r = 3.6 * u; for (let i = 0; i < 48; i += 1) { const t = (i / 48) * Math.PI * 2; p.set(Math.round(X(a) + Math.cos(t) * r), Math.round(Y(3.7) + Math.sin(t) * r), 0.03); if (u > 2) p.set(Math.round(X(a) + Math.cos(t) * (r - 1)), Math.round(Y(3.7) + Math.sin(t) * (r - 1)), 0.12); } for (let i = 0; i < 4; i += 1) { const t = turn + (i * Math.PI) / 4; p.line(Math.round(X(a) - Math.cos(t) * r), Math.round(Y(3.7) - Math.sin(t) * r), Math.round(X(a) + Math.cos(t) * r), Math.round(Y(3.7) + Math.sin(t) * r), 0.3); } }
  line(-5.4, 3.7, -0.6, 3.6); line(-0.6, 3.6, -2, 8); line(-5.4, 3.7, -2, 8); line(-2, 7.6, 3.8, 8); line(-0.6, 3.6, 3.8, 8); line(5.4, 3.7, 3.6, 10); line(3.6, 10, 2.4, 10.4); box(-3.4, 8, 2.8, 0.7, 0.03);
  box(4.4, 7.4, 4, 2.8, 0.5); box(4.4, 9.8, 4, 0.6, 0.12); for (let i = 0; i < Math.min(4, letters); i += 1) box(4.7 + i * 0.9, 10.2, 0.7, 1.5 + (i % 2) * 0.6, 0.97);
  const foots = [turn, turn + Math.PI].map((t) => [-0.6 + Math.cos(t) * 1.7, 3.6 + Math.sin(-t) * 1.7]), stand = moving ? foots : [[-0.4, 0.2], [0.8, 2]]; for (const [a, b] of stand) { line(-1.8, 9, (a - 0.6) / 2 + 0.9, (b + 9) / 2 + 0.4, 0.05, 1.5); line((a - 0.6) / 2 + 0.9, (b + 9) / 2 + 0.4, a, b, 0.05, 1.3); }
  p.shape([[X(-3.6), Y(8.6)], [X(-0.4), Y(8.4)], [X(1.6), Y(14.6)], [X(-1), Y(15)]], 0.06); line(0.8, 13.6, 2.8, 10.6, 0.06, 1.3); p.disc(Math.round(X(1)), Math.round(Y(16.3)), Math.max(1, 1.7 * u), 0.05); if (u > 1.4) box(1, 15.4, 1.5, 1.8, 0.88); box(-1, 17.2, 4, 1, 0.03); box(2, 17, 1.8, 0.5, 0.03); box(-1.6, 12, 2, 0.6, 0.6);
}

/** A skirt for a Miss or a Mrs, a cap or neither for a Mr, and any of the three for everyone else. */
const kindOf = (id) => { const { who } = holeOf(id); return /^(Miss|Mrs)\b/.test(who) ? 1 : /^Mr\b/.test(who) ? (who.length % 2) * 2 : who.length % 3; };
/** Whoever lives there, by daylight: `tall` high, facing left, in a cap, a skirt or neither, waving or holding the letter. */
function drawFolk(p, x, foot, tall, kind, wave) {
  const u = tall / 16, box = (a, b, w, h, v) => p.rect(Math.round(x + a * u), Math.round(foot - (b + h) * u), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(h * u)), v), coat = [0.4, 0.62, 0.26][kind];
  if (kind === 1) { p.shape([[x - 3.7 * u, foot - u], [x + 3.7 * u, foot - u], [x + 1.9 * u, foot - 9.4 * u], [x - 1.9 * u, foot - 9.4 * u]], 0.05); p.shape([[x - 3 * u, foot - 1.6 * u], [x + 3 * u, foot - 1.6 * u], [x + 1.4 * u, foot - 9 * u], [x - 1.4 * u, foot - 9 * u]], coat); box(-1.6, 0, 1.2, 1.2, 0.05); box(0.4, 0, 1.2, 1.2, 0.05); }
  else { box(-2.1, 0, 1.8, 4.2, 0.08); box(0.4, 0, 1.8, 4.2, 0.08); }
  box(-2.7, kind === 1 ? 6 : 3.4, 5.4, kind === 1 ? 4.8 : 7.4, 0.05); box(-2.1, kind === 1 ? 6 : 4, 4.2, kind === 1 ? 4.2 : 6.2, coat);
  box(-2.1, 10.6, 4.2, 4.2, 0.05); box(-1.7, 11, 2.9, 2.9, 0.88); box(-1.1, 12.3, 0.6, 0.7, 0.05);
  if (kind === 0) { box(-3, 14, 5.4, 1.2, 0.05); box(-1.8, 14.8, 3.8, 1, 0.05); } else if (kind === 1) { box(0.6, 11.4, 2, 3.2, 0.72); box(-2.1, 14, 4.2, 1.1, 0.72); }
  if (wave === null) { box(-4.4, 6.4, 3, 1.5, 0.05); box(-7.2, 5.8, 4.4, 3.4, 0.05); box(-6.8, 6.2, 3.6, 2.6, 0.99); }
  else { const tip = 5 + wave * 1.6; for (let i = 0; i < Math.max(2, 1.2 * u); i += 1) p.line(Math.round(x + 1.8 * u) + i, Math.round(foot - 9 * u), Math.round(x + tip * u) + i, Math.round(foot - 14.6 * u), 0.05); box(tip - 0.4, 14.4, 1.8, 1.8, 0.88); }
}

/** The lane as a moving picture. `ids` are the houses in the order their letters are told, and `go(i)` sends her to one; with null she's setting out. */
export function createRound(plan, { ids, snow = false, at = null }) {
  const { w, h } = plan.scene, { homes, stops } = stopsOf(ids), foot = h - Math.round(h * 0.15), k = Math.min((foot - 6) / Math.max(38, ...homes.map((id) => (id === "hotel" ? 46 : heightOf(id) + 3))), 5, w / 50), gap = Math.round(Math.max(64 * k, Math.min(w * 0.6, 84 * k))), first = Math.round(w * 0.62), s = Math.min(foot * 0.27, 12.5 * k);
  const far = new Light(w * 2, h), p = new Light(w, h), random = seeded(ids.length * 7 + 3), xOf = (i) => first + i * gap, long = xOf(homes.length - 1) + first;
  // The sky and the hills, which hardly move as she goes.
  far.rect(0, 0, w * 2, h, (_, y) => 0.5 + (y / foot) * 0.46); const sun = { x: w * 0.3, y: foot * 0.62 }; far.glow(sun.x, sun.y, h * 0.7, 0.3); far.disc(sun.x, sun.y, Math.max(6, h * 0.055), 0.999);
  const ridge = (up, high, rough, gray, turn) => { for (let x = 0; x < w * 2; x += 1) { const y = Math.round(foot - foot * up - Math.sin(x / (70 * rough) + turn) * high - Math.sin(x / (29 * rough) + turn * 2) * high * 0.4); far.rect(x, y, 1, foot - y, (_, b) => gray + ((b - y) / foot) * 0.1); } }; ridge(0.24, foot * 0.05, 1.5, 0.72, 1); ridge(0.13, foot * 0.04, 1, 0.58, 3.1);
  const trees = Array.from({ length: homes.length * 2 + 2 }, (_, i) => ({ x: Math.round(first - gap * 0.5 + i * gap * 0.5 + (random() - 0.5) * gap * 0.12), tall: Math.round((17 + random() * 9) * k), skip: i % 2 === 1 })).filter(({ skip }) => !skip);
  const flakes = snow ? Array.from({ length: Math.round((w * h) / 260) }, () => [random() * w, random() * h, 6 + random() * 9, random() * 6]) : [], floorTall = Math.min((foot - 6) / (FLOORS * 23 + 12), k * 0.8);
  const doorOf = (i) => { const id = homes[i]; if (id === "hotel") return xOf(i); const { door, wide: across } = homeOf(id); return xOf(i) + ((door ?? 20) - across / 2) * k; }, standOf = (i) => (i === null ? Math.max(s * 0.8, first - gap * 0.62) : doorOf(stops[i].home) - 7 * k - s * 0.85);
  const who = { x: standOf(at), left: false, turn: 0, moving: false }; let aim = at, last = 0, came = -9, view = null;
  const drawHotel = (x, floor, time) => { let y = foot; for (let n = 1; n <= FLOORS; n += 1) { const { tall, roof } = homeOf(`hotel-${n}`), up = (tall + (roof === "mansard" ? 14.6 : 2.4)) * floorTall; for (const side of [-1, 0, 1]) drawHome(p, `hotel-${n}`, x + side * 40 * floorTall, y, floorTall, { day: true, near: 0.85, plain: side !== 0 || n > 2, far: floorTall < 0.8, on: n === floor, time }); y -= up; } };
  return {
    who, long, homes: homes.map((id, i) => ({ id, x: xOf(i) })),
    go(i) { aim = i; },
    /** Draws it at `time`, in seconds, and returns whether she's on her way. */
    paint(target, time, quiet) {
      const pass = Math.min(0.4, Math.max(0, time - last)), to = standOf(aim), away = to - who.x; last = time;
      if (quiet || Math.abs(away) < 0.6) { if (who.moving || quiet) came = quiet ? -9 : time; who.x = to; who.moving = false; who.left = false; }
      else { const pace = Math.max(26 * k, Math.min(Math.abs(away) * 2.6, w * 1.5)), go = Math.sign(away) * Math.min(Math.abs(away), pace * pass); who.x += go; who.left = away < 0; who.turn += go / (3.6 * (s / 18)); who.moving = true; }
      const middle = Math.max(0, Math.min(Math.max(0, long - w), who.x + (aim === null ? s * 0.8 - w * 0.4 : 15 * k - w * 0.5))); view = view === null || quiet ? middle : view + (middle - view) * Math.min(1, pass * 6); const off = Math.round(view), slow = Math.round(off * 0.14);
      for (let y = 0; y < h; y += 1) p.level.set(far.level.subarray(y * w * 2 + slow, y * w * 2 + slow + w), y * w);
      for (const { x, tall } of trees) if (x - off > -tall && x - off < w + tall) drawTree(p, x - off, foot, tall, 0.34);
      p.rect(0, foot, w, h - foot, (x, y) => { const a = x + off, b = y - foot; if (snow) return b === 0 ? 0.99 : b > (h - foot) * 0.42 && b < (h - foot) * 0.8 ? 0.8 : 0.95 - ((a * 7 + y * 13) % 29 === 0 ? 0.1 : 0); return b === 0 ? 0.3 : b < (h - foot) * 0.3 ? 0.42 + ((a * 7 + y * 13 + ((a * y) % 11)) % 17 === 0 ? 0.14 : 0) : b < (h - foot) * 0.84 ? 0.76 - ((a * 5 + y * 11) % 31 === 0 ? 0.12 : 0) : 0.36; });
      homes.forEach((id, i) => { const x = xOf(i) - off; if (x < -40 * k || x > w + 44 * k) return; const here = aim !== null && stops[aim].home === i; if (id === "hotel") { drawHotel(x, here ? stops[aim].floor : 0, quiet ? 0 : time); return; } drawHome(p, id, x, foot, k, { day: true, near: 0.85, on: here ? 1 : 0, time: quiet ? 0 : time }); if (snow) { const { wide: across, tall } = homeOf(id); for (let a = -across * 0.4 * k; a < across * 0.4 * k; a += 1) if (Math.sin(a * 0.7 + i) > -0.6) { let y = Math.round(foot - (tall + 30) * k); while (y < foot && y < h && (y < 0 || p.level[y * w + Math.round(x + a)] > 0.44)) y += 1; if (y > 0 && y < foot - tall * k * 0.6) p.rect(Math.round(x + a), y - 1, 1, 2, 0.98); } } });
      if (aim !== null && !who.moving) { const { id, home } = stops[aim], out = quiet ? 1 : Math.min(1, (time - came) * 2.4), x = doorOf(home) - off - (3 + out * 3) * k, wave = time - came < 2.6 && !quiet ? Math.sin(time * 9) : null; if (out > 0.3) drawFolk(p, x, foot + 1, s * 0.9, kindOf(id), wave); }
      drawInes(p, who.x - off, foot + Math.round((h - foot) * 0.22), s, who.left, who.turn, who.moving, aim === null ? 4 : Math.max(0, ids.length - 1 - aim));
      for (const [x, y, v, turn] of flakes) p.set((x + Math.sin((quiet ? 0 : time) * 0.8 + turn) * 5 + w) % w, (y + (quiet ? 0 : time) * v) % h, 0.999);
      p.onto(target); return who.moving || (!quiet && time - came < 2.6);
    },
  };
}
