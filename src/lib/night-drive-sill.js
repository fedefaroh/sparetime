// Getting ready to drive, as a room: a window on tonight's road, the things on its sill that say how tonight is set, and one
// open drawer. No React.
import { HEAD, glow, opening, shader, wall } from "./joinery.js";
import { carOf } from "./night-drive.js";
import { Light } from "./night-drive-light.js";
import { drawSide } from "./night-drive-parked.js";
import { findRoad, outlineOf } from "./night-drive-roads.js";
import { BAND, LAMP, drawer, edge, finished, keyhole, standing } from "./night-drive-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { lay, tint } from "./wood.js";

// Each thing: (picture, its middle, the shelf's top, how tonight is set, how much room it has).
const THINGS = {
  car(p, x, floor, s, room) { // a model of the one you're taking
    const w = Math.max(34, Math.min(62, room - 6)), h = Math.round(w * 0.56), l = new Light(w, h), half = Math.round(w * 0.46), a = x - (w >> 1); drawSide(l, carOf(s.car)); const under = l.level; // the backdrop is one flat light, so what isn't it is the car
    standing(p, x - half, half * 2, floor); p.rect(x - half - 1, floor - 7, half * 2 + 2, 5, 13); lay(p, x - half, floor - 6, half * 2, 3, LAMP.wood - 26, 141); tint(p, x - half, floor - 6, half * 2, 1, 44);
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const v = under[j * w + i]; if (Math.abs(v - 0.52) < 1e-4 || Math.abs(v - 0.3) < 1e-4) continue; const y = floor - 7 - (h - 4) + j; if (y < floor - 6) p.shade(a + i, y, Math.min(0.99, v * 1.25 + 0.06)); }
  },
  garage(p, x, floor, s, room) { // the Garage itself, its door up, the light on and somebody's car in it
    const w = Math.min(50, room - 6), a = x - (w >> 1), t = floor - 36; standing(p, a, w, floor);
    p.rect(a - 1, t + 5, w + 2, 31, 13); for (let j = 0; j < 28; j += 1) for (let i = 0; i < w; i += 1) p.set(a + i, t + 6 + j, j % 4 === 3 || (i + (j >> 2) % 2 * 4) % 8 === 7 ? 104 : 143);
    p.rect(a - 3, t, w + 6, 7, 13); p.rect(a - 2, t + 1, w + 4, 4, 68); p.rect(a - 2, t + 1, w + 4, 1, 184);
    const d = a + 5, e = w - 10; p.rect(d - 1, t + 11, e + 2, 23, 13); p.rect(d, t + 12, e, 4, 184); p.rect(d, t + 13, e, 1, 104); p.rect(d, t + 15, e, 1, 104); p.rect(d, t + 17, e, 17, 232); p.rect(d, t + 31, e, 3, 184);
    const c = x - 9; p.rect(c + 3, t + 20, 12, 5, 13); p.rect(c + 4, t + 21, 10, 3, 84); p.rect(c, t + 24, 18, 8, 13); p.rect(c + 1, t + 25, 16, 5, 68); p.rect(c + 2, t + 26, 3, 3, 250); p.rect(c + 13, t + 26, 3, 3, 250); p.rect(c + 6, t + 27, 6, 1, 13); p.rect(c + 1, t + 31, 3, 3, 13); p.rect(c + 14, t + 31, 3, 3, 13);
    p.rect(x - 2, t + 7, 5, 3, 13); p.rect(x - 1, t + 8, 3, 2, 250);
  },
  road(p, x, floor, s, room) { // a map, folded in four, with the road on it
    const w = Math.min(34, room - 4), h = w + 2, fold = w / 4, [a, b] = [x - (w >> 1), floor - 2 - h]; standing(p, a, w, floor);
    p.rect(a - 1, b - 1, w + 2, h + 1, 13); for (let i = 0; i < 4; i += 1) p.rect(a + Math.round(i * fold), b, Math.round((i + 1) * fold) - Math.round(i * fold), h, i % 2 ? 204 : 232); p.rect(a, b + (h >> 1), w, 1, 163);
    const pts = outlineOf(findRoad(s.road), w - 8); pts.forEach(([c, d], i) => { const [e, f] = pts[(i + 1) % pts.length]; p.line(a + 4 + c, b + 5 + d, a + 4 + e, b + 5 + f, 30); }); const [c, d] = pts[0]; p.disc(a + 4 + c, b + 5 + d, 2, 13); p.set(a + 4 + c, b + 5 + d, 247);
  },
  sky(p, x, floor, s, room) { // a weather glass: the hand says what's coming, the little window what time it is
    const big = Math.min(18, (room >> 1) - 1), y = floor - 5 - big; standing(p, x - 11, 23, floor); p.rect(x - 12, floor - 7, 25, 5, 13); lay(p, x - 11, floor - 6, 23, 4, LAMP.wood - 26, 171); tint(p, x - 11, floor - 6, 23, 1, 46);
    p.disc(x, y, big, 13); p.disc(x, y, big - 2, 122); p.disc(x, y, big - 4, 13); p.disc(x, y, big - 5, 232); for (let k = 0; k < 5; k += 1) { const t = (-0.8 + k * 0.4) * 1.9; for (let q = big - 8; q < big - 5; q += 1) p.set(Math.round(x + Math.sin(t) * q), Math.round(y - Math.cos(t) * q), 30); }
    const t = (-0.8 + ["storm", "rain", "fog", "snow", "clear"].indexOf(s.weather) * 0.4) * 1.9; p.line(x, y, Math.round(x + Math.sin(t) * (big - 8)), Math.round(y - Math.cos(t) * (big - 8)), 13); p.line(x + 1, y, Math.round(x + 1 + Math.sin(t) * (big - 9)), Math.round(y - Math.cos(t) * (big - 9)), 84); p.disc(x, y, 1, 13);
    p.rect(x - 5, y + 4, 11, 7, 13); const light = { dusk: 122, night: 30, late: 13, dawn: 163 }[s.time]; p.rect(x - 4, y + 5, 9, 5, light); if (s.time === "night") p.disc(x + 1, y + 7, 1, 247); if (s.time === "late") { p.set(x - 2, y + 6, 247); p.set(x + 2, y + 8, 247); } if (s.time === "dusk" || s.time === "dawn") p.rect(x - 1, y + 7, 3, 3, 247);
   
  },
  traffic(p, x, floor, s, room) { // a road cone, and as many toy cars as there'll be
    const many = { none: 0, some: 1, busy: 3 }[s.traffic], close = room < 38, c = x + (many ? 8 : 0); standing(p, x - (close ? 13 : 18), close ? 26 : 36, floor);
    if (!close || !many) { for (let j = 0; j < 30; j += 1) { const a = 1 + Math.round(j * 0.24); p.rect(c - a - 1, floor - 35 + j, a * 2 + 3, 1, 13); for (let i = -a; i <= a; i += 1) p.set(c + i, floor - 35 + j, (j > 8 && j < 14) || (j > 19 && j < 25) ? (i > a - 2 ? 163 : 247) : i < -a + 2 ? 122 : i > a - 2 ? 52 : 84); } p.rect(c - 12, floor - 6, 25, 4, 13); p.rect(c - 11, floor - 5, 23, 2, 84); p.rect(c - 11, floor - 5, 23, 1, 163); }
    for (let k = 0; k < many; k += 1) { const a = x - (close ? 8 : 21) + (k === 2 ? 1 : 0), b = floor - 9 - k * 9; p.rect(a, b, 17, 5, 13); p.rect(a + 3, b - 3, 10, 4, 13); p.rect(a + 1, b + 1, 15, 3, [204, 104, 163][k]); p.rect(a + 5, b - 2, 3, 2, 232); p.rect(a + 9, b - 2, 3, 2, 232); p.rect(a + 2, b + 4, 4, 3, 13); p.rect(a + 11, b + 4, 4, 3, 13); p.set(a + 3, b + 5, 163); p.set(a + 12, b + 5, 163); }
  },
  nights(p, x, floor, s, room) { // a box of prints, one for every night you kept
    const w = Math.min(36, room - 4), a = x - (w >> 1); standing(p, a, w, floor);
    [[3, 32, 204], [8, 28, 163], [13, 34, 232], [18, 30, 204]].filter(([o]) => o + 17 < w).forEach(([o, h, g], i) => { p.rect(a + o - 1, floor - h - 1, 18, 20, 13); p.rect(a + o, floor - h, 16, 18, g); p.rect(a + o + 2, floor - h + 2, 12, 9, 30); p.rect(a + o + 2, floor - h + 7, 12, 4, 84); p.rect(a + o + 6 + (i % 3), floor - h + 3, 2, 2, 247); });
    p.rect(a - 1, floor - 19, w + 2, 17, 13); lay(p, a, floor - 18, w, 16, LAMP.wood - 14, 181, { strength: 0.8 }); tint(p, a, floor - 18, w, 1, 56); tint(p, a, floor - 4, w, 1, -40); p.rect(x - 6, floor - 14, 12, 6, 13); p.rect(x - 5, floor - 13, 10, 4, 232); p.rect(x - 3, floor - 11, 6, 1, 84);
  },
  drivers: (...all) => THINGS.job(...all),
  job(p, x, floor) { // the slip for the job, on its board
    const a = x - 13, b = floor - 40; standing(p, a, 26, floor); p.rect(a - 1, b - 1, 28, 39, 13); lay(p, a, b, 26, 38, LAMP.wood - 30, 151, { upright: true }); tint(p, a, b, 26, 1, 50); p.rect(a + 3, b + 6, 20, 29, 232); p.rect(a + 7, b + 2, 12, 6, 13); p.rect(a + 8, b + 3, 10, 3, 163); p.rect(a + 5, b + 11, 13, 2, 30); for (let k = 0; k < 5; k += 1) p.rect(a + 5, b + 16 + k * 4, [15, 12, 14, 9, 11][k], 1, 122);
  },
  times(p, x, floor) { // the logbook, standing with its ribbon out
    const a = x - 14, b = floor - 37; standing(p, a, 29, floor); p.rect(a - 1, b - 1, 30, 36, 13); p.rect(a, b, 6, 34, 30); p.rect(a + 6, b, 18, 34, 52); p.rect(a + 6, b, 18, 1, 122); p.rect(a + 24, b + 2, 4, 30, 232); for (let k = 0; k < 4; k += 2) p.rect(a + 24 + k, b + 2, 1, 30, 163);
    p.rect(a + 9, b + 7, 12, 9, 13); p.rect(a + 10, b + 8, 10, 7, 232); p.rect(a + 12, b + 10, 6, 1, 52); p.rect(a + 12, b + 12, 4, 1, 52); p.rect(a + 15, floor - 4, 4, 5, 13); p.rect(a + 16, floor - 4, 2, 4, 163);
  },
};
function flask(p, x, floor) { // something hot for the road
  standing(p, x - 12, 26, floor); const top = floor - 36;
  p.rect(x - 11, top - 1, 13, 35, 13); for (let i = 0; i < 11; i += 1) p.rect(x - 10 + i, top + 9, 1, 24, i < 2 ? 122 : i < 4 ? 163 : i > 8 ? 40 : 84); p.rect(x - 10, top + 9, 11, 1, 13); p.rect(x - 9, top, 9, 8, 204); p.rect(x - 9, top, 2, 8, 247); p.rect(x - 2, top, 2, 8, 122); p.rect(x - 10, top + 22, 11, 2, 204);
  p.rect(x + 4, floor - 13, 11, 11, 13); p.rect(x + 5, floor - 12, 9, 9, 204); p.rect(x + 5, floor - 12, 2, 9, 247); p.rect(x + 5, floor - 12, 9, 1, 40); p.rect(x + 14, floor - 10, 4, 6, 13); p.rect(x + 14, floor - 9, 2, 4, 84);
}
/** The wall with a window in it, the shelf that's its sill, and the wood beside it where the drawer and the keys are. Every room with a picture to look at is built like this. */
export function windowWall(p, plan) {
  const { w, h, view, shelf, pane } = plan, end = shelf.y + BAND;
  wall(p, w, h, LAMP.wall, [[shelf.x + shelf.w * 0.5, shelf.y - 30, 26, shelf.w * 0.4]]); const shade = shader(p, w, h);
  // the frame round the window is the same wood as the beam, with its sill the shelf the things stand on
  const f = 6, o = { x: view.x - f, y: view.y - f, w: view.w + f * 2, h: view.h + f * 2 };
  shade(o.x + 3, o.y, o.w + 3, o.h + 3, 24); p.rect(o.x - 1, o.y - 1, o.w + 2, o.h + 2, 13);
  lay(p, o.x, o.y, o.w, f, LAMP.wood + 4, 201); lay(p, o.x, o.y + o.h - f, o.w, f, LAMP.wood + 10, 202); lay(p, o.x, o.y + f, f, o.h - f * 2, LAMP.wood, 203, { upright: true }); lay(p, o.x + o.w - f, o.y + f, f, o.h - f * 2, LAMP.wood - 6, 204, { upright: true });
  tint(p, o.x, o.y, o.w, 1, 48); tint(p, o.x, o.y, 1, o.h, 24); tint(p, o.x, o.y + o.h - 1, o.w, 1, -50); opening(p, view);
  if (!plan.wide) { lay(p, 0, end, w, h - end, LAMP.wood, 51, { strength: 0.9 }); tint(p, 0, end, w, 2, -52); }
  else { lay(p, pane.x - 9, HEAD, w - pane.x + 9, h - HEAD, LAMP.wood, 51, { strength: 0.9, upright: true }); tint(p, pane.x - 9, HEAD, 1, h, 30); p.rect(pane.x - 10, HEAD, 1, h, 13); }
  shade(0, HEAD, w, 3, 40); shade(0, HEAD + 3, w, 3, 18);
  glow(p, { x: shelf.x, y: o.y + o.h + 1, w: shelf.w, h: shelf.y - o.y - o.h - 3 }, shelf.x + shelf.w / 2, shelf.y - 14, 60, shelf.w * 0.36);
  edge(p, shelf.x, shelf.y, shelf.w, BAND, 24);
}
/** Getting ready. `set` is what stands on the sill: { car, road, time, weather, traffic }. */
export function createSill(plan, set) {
  const { w, h, shelf, pane, go, things } = plan, p = new PixelBuffer(w, h);
  windowWall(p, plan);
  things.forEach(({ id, cx, w: slot }) => THINGS[id](p, cx, shelf.y, set, slot)); if (things.length === 2 && plan.wide) flask(p, shelf.x + (shelf.w >> 1), shelf.y);
  drawer(p, pane); keyhole(p, go); 
  return finished(p, plan);
}

