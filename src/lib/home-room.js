// Home as a room: one picture, one size of pixel, in the light of the hour. The page puts its buttons and words
// where `planOf` and `spots` say. Artwork, so it keeps its own grays in Light and Dark. No React.
import { drawMug, drawPlant, drawRadio } from "./home-scene.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { LIGHT, drawValley } from "./valley-view.js";
import { HOUR, lay, peg, tint } from "./wood.js";
import { CLOSE, WORDMARK, capitals, engrave, figures } from "./home-lettering.js";

export const ROW = 54; // a shelf and the space over it
export const LIP = 13; // the shelf's front edge, where the names are
export const HEAD = 34;
const SILL = 8;
const PLINTH = 13;
/** Where the words, the picture and the key go on the "Still up?" door, in drawn pixels. */
function door(card, kind) {
  if (kind === "upright" || kind === "short") {
    const inset = kind === "short" ? 10 : 11;
    const greet = kind === "short" ? 0 : 12;
    const key = { x: card.x + inset, y: card.y + card.h - inset - (kind === "short" ? 21 : 23), w: card.w - inset * 2, h: kind === "short" ? 22 : 24 };
    const words = 26;
    const room = key.y - (card.y + inset + greet) - words - (kind === "short" ? 8 : 12);
    const w = Math.min(card.w - inset * 2, Math.floor((room * 4) / 3));
    const look = { x: Math.round(card.x + (card.w - w) / 2), y: card.y + inset + greet, w, h: Math.round(w * 0.75) };
    const free = key.y - look.y - look.h - words;
    const name = { x: key.x, y: look.y + look.h + Math.max(5, Math.round(free * 0.55)), w: key.w, h: 14 };
    return { look, key, greet: greet ? { x: key.x, y: card.y + inset - 3, w: key.w, h: 11 } : null, name, where: { x: key.x, y: name.y + 14, w: key.w, h: 10 } };
  }
  const flat = kind === "flat";
  const w = card.w < 170 ? 44 : 64;
  const inset = flat ? 12 : 7;
  const look = { x: card.x + inset, y: Math.round(card.y + (card.h - w * 0.75) / 2), w, h: Math.round(w * 0.75) };
  const from = look.x + w + (flat ? 12 : 8);
  const key = flat ? { x: card.x + card.w - 12 - 88, y: Math.round(card.y + card.h / 2 - 12), w: 88, h: 24 } : { x: from, y: card.y + card.h - 29, w: card.x + card.w - inset - from, h: 22 };
  const words = (flat ? key.x - 8 : card.x + card.w - inset) - from;
  const name = { x: from, y: flat ? Math.round(card.y + card.h / 2 - 13) : card.y + 6, w: words, h: 13 };
  return { look, key, greet: null, name, where: { x: from, y: name.y + 13, w: words, h: 10 } };
}
export const TABS = 26;
const POST = 6; // the cabinet's posts, and the window's own sides that stand on them
const BASE = 5; // the cabinet's bottom rail
const EDGE = 8; // the cabinet's outer sides

const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const STEP = 13;
const rough = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
const stepped = (x, y, value) => Math.max(13, Math.min(247, Math.floor(value / STEP + DITHER[(y & 3) * 4 + (x & 3)]) * STEP));

/**
 * Where everything is, in drawn pixels. Three columns run from the wall down through the cabinet; a narrow space
 * has one. `foot` keeps the bottom rail even on a short phone, for when it has something to say.
 */
export function planOf(cssWidth, cssHeight, apps, foot = false) {
  const small = cssWidth < 700;
  const scale = cssWidth >= 1600 && cssHeight >= 1035 ? 3 : 2;
  const w = Math.ceil(cssWidth / scale);
  const wide = w >= 470;
  const asked = Math.ceil(cssHeight / scale);
  const plinth = small && asked < 370 && !foot ? 0 : PLINTH; // a short phone needs the room
  const h = Math.max(wide ? 330 : small ? 362 : 352, asked);
  const fixed = HEAD + SILL + plinth + BASE;
  if (wide) {
    const rows = h - fixed - TABS - ROW * 3 >= 138 ? 3 : 2;
    const inner = TABS + rows * ROW;
    const sill = h - plinth - BASE - inner - SILL;
    const side = Math.round(Math.max(rows === 3 ? 116 : 100, Math.min(140, w * (rows === 3 ? 0.18 : 0.156))));
    const middle = { x: EDGE + side + POST, w: w - 2 * (EDGE + side + POST) };
    const columns = Math.max(Math.floor(middle.w / 96), Math.min(Math.floor(middle.w / 61), Math.ceil(apps / rows)));
    const top = sill + SILL;
    const card = { x: EDGE + 1, y: top + 6, w: side - 6, h: inner - 6 };
    return {
      ...door(card, rows === 3 ? "upright" : "short"),
      small, wide, scale, w, h, sill, rows, columns, inner: inner + BASE, top, plinth,
      window: { x: EDGE + side, y: HEAD + 9, w: w - 2 * (EDGE + side), h: sill - HEAD - 9 },
      left: { x: EDGE, w: side }, right: { x: w - EDGE - side, w: side },
      tabs: { x: middle.x + 3, y: top + 2, w: middle.w - 3, h: TABS - 3 },
      shelf: { x: middle.x, y: top + TABS, w: middle.w, h: rows * ROW },
      card,
      drawers: [0, 1].map((i) => { const each = Math.floor((inner - 6 - 5) / 2); return { x: w - EDGE - side + 5, y: i ? top + inner - each : top + 6, w: side - 6, h: each }; }),
    };
  }
  const gutter = small ? 5 : EDGE;
  const cardTall = 62;
  const drawer = 32;
  const body = h - fixed - cardTall - 8 - TABS - drawer;
  const rows = small ? 0 : Math.max(1, Math.floor((body * 0.62) / ROW));
  // On a phone, whole shelves and the top of the next, so it's plain there are more.
  const shelfTall = small ? (body - ROW * 3 - 8 >= Math.max(72, body * 0.38) ? ROW * 3 : ROW * 2) + 8 : rows * ROW;
  const sill = HEAD + body - shelfTall;
  const top = sill + SILL;
  const beside = small ? 53 : 100;
  const shelfY = top + cardTall + 8 + TABS;
  const each = Math.floor((w - gutter * 2 - 4) / 2);
  const card = { x: gutter + 1, y: top + 5, w: w - gutter * 2 - 2, h: cardTall };
  return {
    ...door(card, small ? "phone" : "flat"),
    small, wide, scale, w, h, sill, rows, columns: small ? 3 : 5, inner: h - plinth - top, top, plinth,
    window: small ? { x: gutter, y: HEAD + 7, w: w - beside - gutter, h: sill - HEAD - 7 } : { x: beside + EDGE, y: HEAD + 9, w: w - 2 * (beside + EDGE), h: sill - HEAD - 9 },
    left: { x: EDGE, w: beside }, right: small ? { x: w - beside, w: beside } : { x: w - beside - EDGE, w: beside },
    card,
    tabs: { x: gutter, y: top + cardTall + 7, w: w - gutter * 2, h: TABS - 2 },
    shelf: { x: gutter, y: shelfY, w: w - gutter * 2, h: shelfTall },
    drawers: [0, 1].map((i) => ({ x: gutter + i * (each + 4), y: shelfY + shelfTall + 4, w: each, h: drawer - 7 })),
  };
}

/** A hollow in the wood: dark under its upper edge, light on its lower one. */
function hollow(p, x, y, w, h, back, { light, dark }) {
  p.rect(x - 1, y - 1, w + 2, h + 2, 13);
  tint(p, x - 1, y + h + 1, w + 3, 1, 44);
  p.rect(x, y, w, h, back);
  p.rect(x, y, w, 2, 13);
  p.rect(x, y + 2, w, 2, Math.max(13, back - 34));
  p.rect(x, y + 2, 1, h - 2, dark);
}
/** A line cut round with a round chisel: shade on the near side, light on the far one. */
function groove(p, x, y, w, h) {
  tint(p, x, y, w, 1, -84); tint(p, x, y + 1, 1, h - 1, -84); tint(p, x + 1, y + 1, w - 2, 1, 40); tint(p, x + 1, y + 2, 1, h - 3, 34);
  tint(p, x + 1, y + h - 1, w - 1, 1, -84); tint(p, x + w - 1, y + 1, 1, h - 2, -84); tint(p, x, y + h, w + 1, 1, 44); tint(p, x + w, y, 1, h, 34);
}
/** A door or a drawer's front, made as they're made: two uprights, two rails pegged between them, and a panel let in. */
function front(p, { x, y, w, h }, gray, seed, frame) {
  p.rect(x - 1, y - 1, w + 2, h + 2, 13);
  lay(p, x + frame, y + frame, w - frame * 2, h - frame * 2, gray + 6, seed, { upright: h > 60, knots: h > 60 ? 1 : 0, strength: 0.8 });
  lay(p, x, y, w, frame, gray, seed + 1); lay(p, x, y + h - frame, w, frame, gray, seed + 2);
  lay(p, x, y, frame, h, gray + 4, seed + 3, { upright: true }); lay(p, x + w - frame, y, frame, h, gray - 3, seed + 4, { upright: true });
  for (const a of [x + frame - 1, x + w - frame]) for (const b of [y, y + h - frame]) tint(p, a, b, 1, frame, -44); // the joints
  groove(p, x + frame - 1, y + frame - 1, w - frame * 2 + 1, h - frame * 2 + 1);
  if (frame > 5) for (const a of [x + 2, x + w - 5]) for (const b of [y + 2, y + h - 6]) peg(p, a, b);
  tint(p, x, y, w, 1, 50); tint(p, x, y + 1, 1, h - 1, 26); tint(p, x, y + h - 1, w, 1, -58); tint(p, x + w - 1, y + 1, 1, h - 1, -40);
}
/** A place for a finger along the top of a drawer. */
function finger(p, { x, y, w }, long) {
  const from = Math.round(x + w / 2 - long / 2);
  p.rect(from, y, long, 4, 13); p.rect(from + 1, y + 4, long - 2, 1, 26); tint(p, from + 1, y + 5, long - 2, 1, 54);
}

export const DIFFERENT = 3; // rows of shelf before the boards come round again
/** Three rows of shelf, a board to each column, to repeat however many apps there are. */
export function drawRows(width, columns, part) {
  const hour = HOUR[part];
  const p = new PixelBuffer(width, ROW * DIFFERENT);
  const deep = ROW - LIP;
  for (let c = 0; c < columns; c += 1) {
    const [from, to] = [c, c + 1].map((n) => Math.round((n * width) / columns));
    // One board behind all the shelves, the way a cabinet's back is made.
    lay(p, from, 0, to - from, ROW * DIFFERENT, hour.back + Math.round((rough(c, 2) - 0.5) * 14), 70 + c * 7, { upright: true, knots: c % 3 === 1 ? 2 : 1, strength: 0.72 });
    if (c) { tint(p, from, 0, 1, ROW * DIFFERENT, -62); tint(p, from + 1, 0, 1, ROW * DIFFERENT, 22); }
  }
  for (let r = 0; r < DIFFERENT; r += 1) {
    const y = r * ROW;
    p.rect(0, y, width, 1, 13); tint(p, 0, y + 1, width, 3, -62); tint(p, 0, y + 4, width, 3, -26);
    p.rect(0, y, 1, deep, 13); tint(p, 1, y + 7, 2, deep - 7, -26); p.rect(width - 1, y, 1, deep, 13);
    lay(p, 0, y + deep - 2, width, 2, hour.light - 8, 30 + r, { strength: 0.6 }); tint(p, 0, y + deep - 1, width, 1, -20);
    lay(p, 0, y + deep, width, LIP, hour.lip, 40 + r * 5, { knots: 0, strength: 0.7 });
    tint(p, 0, y + deep, width, 1, 34); tint(p, 0, y + ROW - 2, width, 1, -44); p.rect(0, y + ROW - 1, width, 1, 13);
  }
  return p;
}

const DRAWING = ["................", "...........##...", "..........####..", "......##..####..", "......###..##...", "......####......", "......#####.....", "......######....", "......#######...", "......##........", "..############..", "...##########...", "....########....", "oooooooooooooooo", "oo..oooo..oooo..", "..oo....oo....oo"];
const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
const WEEK = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

/**
 * The room. `drawing` is their own from Pixel Draw (32 by 32, 1 for ink) or null for the one that came with the frame,
 * `noted` whether today has something written on it, and `tuner` whether the radio's controls stand beside it.
 */
export function createRoom(plan, part, { lamp: lampOn, date, drawing = null, noted = false, tuner = false }) {
  const { small, wide, w, h, sill, top, plinth, shelf, card, drawers, window: win, left, right } = plan;
  const hour = HOUR[part];
  const day = part === "day" || part === "morning";
  const p = new PixelBuffer(w, h);
  const spots = {};
  const [lx, rx] = [Math.round(left.x + left.w / 2), Math.round(right.x + right.w / 2)];
  const lamp = small ? null : { x: lx, y: sill - 56 };
  const glow = lampOn ? (day ? 0.3 : 1) : 0;

  // The wall. Daylight comes from the window, and lamplight pools where the lamp is.
  for (let y = HEAD; y < sill; y += 1) for (let x = 0; x < w; x += 1) {
    const beside = Math.max(0, 1 - Math.max(win.x - x, x - win.x - win.w, 0) / 80);
    const pool = lamp ? Math.exp(-(((x - lamp.x) / 62) ** 2) - ((y - lamp.y - 8) / 56) ** 2) * glow : glow * 0.2;
    p.set(x, y, stepped(x, y, hour.wall - (lampOn || day ? 0 : 18) + beside * (day ? 14 : 5) + pool * 100));
  }
  const shade = (x, y, a, b, by = 34) => { for (let j = Math.max(HEAD, y); j < Math.min(sill, y + b); j += 1) for (let i = Math.max(0, x); i < Math.min(w, x + a); i += 1) p.set(i, j, Math.max(13, p.pixels[j * w + i] - by)); };

  // The beam along the top, with the name cut into it.
  lay(p, 0, 0, w, HEAD, hour.wood, 11, { knots: Math.max(1, Math.round(w / 210)) });
  tint(p, 0, 0, w, 1, 48); tint(p, 0, HEAD - 5, w, 1, -76); tint(p, 0, HEAD - 4, w, 1, 46);
  tint(p, 0, HEAD - 3, w, 2, -34); p.rect(0, HEAD - 1, w, 1, 13);
  shade(0, HEAD, w, 3, 46); shade(0, HEAD + 3, w, 3, 20);
  const lettering = w < 176 ? CLOSE : WORDMARK;
  const name = { x: small ? Math.round((w - lettering.wide) / 2) : EDGE + 1, y: 5 };
  engrave(p, name.x, name.y, lettering.pixels, Math.min(247, hour.wood + 62));
  const display = small ? null : { x: w - EDGE - 1 - (wide ? right.w - 6 : 108), y: 7, w: wide ? right.w - 6 : 108, h: 16 };
  if (display) hollow(p, display.x, display.y, display.w, display.h, 23, hour);

  // The window. Its sides stand on the posts of the cabinet.
  const bar = small ? 4 : POST;
  const frame = day ? 70 : 40;
  const shine = day ? 163 : 92;
  shade(win.x + 2, win.y, win.w + 3, win.h);
  p.rect(win.x - 1, win.y - 1, win.w + 2, win.h + 1, 13);
  const out = new PixelBuffer(win.w, win.h);
  const beacon = drawValley(out, win.w, win.h, part);
  const cy = Math.round(win.h * 0.52);
  const cx = Math.round((win.w - bar) / 2);
  for (const [x, y, a, b] of [[0, 0, win.w, bar], [0, 0, bar, win.h], [win.w - bar, 0, bar, win.h], [0, cy, win.w, bar], [cx, cy, bar, win.h - cy]]) { out.rect(x, y, a, b, frame); out.outdoors(x, y, a, b, false); }
  for (const [x, y, a, b] of [[bar, bar, win.w - 2 * bar, cy - bar], [bar, cy + bar, cx - bar, win.h - cy - bar], [cx + bar, cy + bar, win.w - 2 * bar - cx, win.h - cy - bar]]) { out.rect(x, y, a, 1, 13); out.rect(x, y, 1, b, 13); out.rect(x + a - 1, y, 1, b, shine); out.rect(x, y + b, a, 1, shine); }
  out.rect(0, 0, win.w, 1, shine); out.rect(0, 0, 1, win.h, shine);
  for (let y = 0; y < win.h; y += 1) for (let x = 0; x < win.w; x += 1) { const [from, to] = [y * win.w + x, (win.y + y) * w + win.x + x]; p.pixels[to] = out.pixels[from]; p.open[to] = out.open[from]; }

  // Your own picture, in a mount and a frame. A narrow wall has the clock instead, under the calendar.
  const wall = sill - HEAD;
  const cell = (drawing ? [4, 2] : [4, 3, 2]).find((n) => n * 16 + 12 + win.y + 3 <= sill - 57) ?? 2;
  const mount = 4;
  const pic = 16 * cell + mount * 2 + 4;
  const big = !small && wall >= 168;
  const low = small && wall < 100; // a short phone: a shorter leaf, without the day of the week, so the clock has room
  const page = small ? { w: 40, h: low ? 33 : 44 } : big ? { w: 72, h: 80 } : { w: 62, h: 62 };
  const pinned = low ? HEAD + 5 : win.y;
  const under = small ? [22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12].find((r) => r * 2 + 3 <= right.w && pinned + page.h + 5 + r * 2 < sill - 2) : 0; // how large a clock fits there
  const clock = small ? (under ? { x: rx, y: pinned + page.h + (low ? 5 : 6) + under, r: under } : null) : wall >= 134 ? { x: rx, y: win.y + 17, r: 16 } : null;
  page.x = Math.round(rx - page.w / 2);
  page.y = small ? pinned : clock ? clock.y + (big ? 30 : 25) : win.y + 4;
  const hung = { x: Math.round(lx - pic / 2), y: win.y };
  if (!small && hung.y + pic < sill - 3) {
    shade(hung.x + 2, hung.y + 2, pic + 1, pic + 1);
    p.rect(hung.x, hung.y, pic, pic, 13); p.rect(hung.x + 1, hung.y + 1, pic - 2, pic - 2, 104); p.rect(hung.x + 1, hung.y + 1, pic - 2, 1, 190); p.rect(hung.x + 2, hung.y + 2, pic - 4, pic - 4, hour.paper);
    p.rect(hung.x + 2, hung.y + 2, pic - 4, 1, 150); p.rect(hung.x + 2, hung.y + 2, 1, pic - 4, 150);
    if (drawing) drawing.forEach((ink, i) => ink && p.rect(hung.x + 2 + mount + (i % 32) * (cell / 2), hung.y + 2 + mount + (i >> 5) * (cell / 2), cell / 2, cell / 2, 30));
    else DRAWING.forEach((row, j) => [...row].forEach((mark, i) => mark !== "." && p.rect(hung.x + 2 + mount + i * cell, hung.y + 2 + mount + j * cell, cell, cell, mark === "#" ? 30 : 140)));
    spots.picture = [hung.x, hung.y, pic, pic];
  }
  if (clock) {
    for (let y = -clock.r; y <= clock.r; y += 1) { const half = Math.round(Math.sqrt(clock.r ** 2 - y * y)); shade(clock.x - half + 3, clock.y + y + 3, half * 2 + 1, 1); }
    p.disc(clock.x, clock.y, clock.r, 13); p.disc(clock.x, clock.y, clock.r - 1, 104); p.disc(clock.x, clock.y, clock.r - 3, 13); p.disc(clock.x, clock.y, clock.r - 4, hour.paper);
    // Lines for the hours, longer at the quarters. The smallest face has only those four.
    for (let i = 0; i < 12; i += 1) { const a = (i * Math.PI) / 6; const long = (i % 3 ? 2 : 4) - (clock.r < 14 ? 2 : 0); for (let d = clock.r - 5; d > clock.r - 5 - long; d -= 0.5) p.set(Math.round(clock.x + Math.sin(a) * d), Math.round(clock.y - Math.cos(a) * d), i % 3 ? 84 : 13); }
    spots.clock = [clock.x - clock.r - 1, clock.y - clock.r - 1, clock.r * 2 + 3, clock.r * 2 + 3];
  }
  // The calendar: a leaf for today.
  shade(page.x + 2, page.y + 2, page.w + 1, page.h + 1);
  for (const lift of [2, 0]) { p.rect(page.x, page.y + lift, page.w, page.h, 13); p.rect(page.x + 1, page.y + 1 + lift, page.w - 2, page.h - 2, lift ? hour.paper - 70 : hour.paper); }
  const band = small ? 11 : 15;
  p.rect(page.x + 1, page.y + 1, page.w - 2, band, 40);
  for (const at of [0.25, 0.75]) { const x = Math.round(page.x + page.w * at) - 1; p.rect(x, page.y - 3, 3, 6, 13); p.rect(x + 1, page.y - 2, 1, 4, 190); }
  const [month, week] = [MONTHS[date.getMonth()], WEEK[date.getDay()]];
  const middle = page.x + page.w / 2;
  capitals(p, middle, page.y + (small ? 5 : 7), small ? month.slice(0, 3) : month, 232);
  figures(p, middle, page.y + band + (low ? 2 : small ? 5 : big ? 11 : 10), date.getDate(), 18, big ? 2 : 1);
  if (!low) capitals(p, middle, page.y + page.h - (small ? 9 : big ? 13 : 13), small ? week.slice(0, 3) : week, 74);
  if (noted) for (const [x, y, a, b] of [[-5, 0, 4, 1], [-6, 1, 6, 3], [-5, 4, 4, 1]]) p.rect(page.x + page.w + x - 2, page.y + page.h + y - 9, a, b, 30); // something is written there
  spots.calendar = [page.x, page.y - 3, page.w, page.h + 5];

  // The top of the cabinet, which is the sill as well.
  lay(p, 0, sill, w, SILL, hour.lip, 23, { strength: 0.9 });
  for (let x = 0; x < w; x += 1) { const near = lamp ? Math.exp(-(((x - lamp.x) / 60) ** 2)) * glow * 26 : 0; if (near > 6) tint(p, x, sill + 1, 1, 3, Math.round(near / 6) * 6); }
  tint(p, 0, sill, w, 1, 46); p.rect(0, sill + 4, w, 1, hour.dark); tint(p, 0, sill + 5, w, 2, -78); p.rect(0, sill + 7, w, 1, 13);
  p.outdoors(0, sill, w, h - sill, false);

  // What stands on it.
  const night = part === "night";
  const foot = (x, a) => { for (let i = 0; i < a; i += 1) { p.set(x + i, sill, 30); p.set(x + i, sill + 1, hour.dark); } };
  const radio = win.x + bar + (small ? 3 : 8);
  drawRadio(p, radio, sill, night ? 13 : 13, night ? 122 : 104, night ? 190 : 204); foot(radio + 1, 44);
  if (!day) p.line(radio + 38, sill - 27, radio + 48, sill - 42, 150);
  p.outdoors(radio - 1, sill - 27, 48, 27, false);
  for (let j = 0; j < 16; j += 1) p.outdoors(radio + 37 + Math.round(j * 0.66), sill - 27 - j, 3, 1, false);
  spots.radio = [radio - 2, sill - 28, 50, 29];
  const inner = win.x + win.w - bar;
  let steam = null;
  let clear = false; // the sill is given over to the radio
  if (tuner) {
    // Its other half: the name of the station, and the keys. The plant and the mug make way if they must.
    const x = radio + 50;
    const beside = inner - (small ? 22 : 82) - x;
    clear = beside < (small ? 1000 : 200);
    const box = { x, y: sill - 26, w: Math.min(236, clear ? inner - 3 - x : beside), h: 24 };
    p.rect(box.x, box.y, box.w, box.h, 13);
    p.rect(box.x + 1, box.y + 1, box.w - 2, box.h - 2, night ? 122 : 104);
    p.rect(box.x + 1, box.y + 1, box.w - 2, 1, 163);
    for (const at of [3, box.w - 8]) p.rect(box.x + at, sill - 2, 5, 2, 13);
    foot(box.x + 1, box.w - 2);
    p.outdoors(box.x, box.y, box.w, 26, false);
    spots.tuner = [box.x, box.y, box.w, box.h];
  }
  if (clear) {
    // Nothing else stands here.
  } else if (small) { steam = drawMug(p, inner - 18, sill, 204); foot(inner - 18, 11); p.outdoors(inner - 20, sill - 11, 18, 11, false); } else {
    drawPlant(p, inner - 40, sill, day ? 74 : 122, day ? 23 : night ? 74 : 84); foot(inner - 38, 12);
    steam = drawMug(p, inner - 74, sill, night ? 190 : 240); foot(inner - 74, 11);
    p.outdoors(inner - 76, sill - 40, 76, 40, false);
    spots.plant = [inner - 54, sill - 44, 44, 44];
  }
  if (lamp) {
    const { x, y } = lamp;
    for (let j = 0; j < 20; j += 1) { const half = 11 + (j >> 1); p.rect(x - half - 1, y + j, half * 2 + 3, 1, 13); p.rect(x - half, y + j, half * 2 + 1, 1, lampOn ? (j < 2 || j > 17 ? 196 : 240) : j < 2 || j > 17 ? 84 : 116); }
    p.rect(x - 12, y - 1, 25, 1, 13); p.rect(x - 22, y + 20, 45, 1, 13);
    p.rect(x - 2, y + 21, 5, 29, 13); p.rect(x - 1, y + 21, 3, 29, 104); p.rect(x - 1, y + 21, 1, 29, 190);
    p.rect(x - 11, sill - 6, 23, 6, 13); p.rect(x - 10, sill - 5, 21, 4, 104); p.rect(x - 10, sill - 5, 21, 1, 190); foot(x - 10, 21);
    for (let j = 0; j < 9; j += 2) p.set(x + 9, y + 21 + j, day || lampOn ? 40 : 204);
    p.rect(x + 8, y + 30, 3, 3, 13); p.set(x + 9, y + 31, 232);
    spots.lamp = [x - 23, y - 2, 47, sill - y + 2];
  }

  // The cabinet: a rail along the top and the bottom, uprights between them, and everything else let into those.
  const tall = h - plinth - top;
  lay(p, 0, top, w, tall, hour.wood, 51, { strength: 0.9 });
  if (wide) {
    lay(p, 0, top, win.x, tall, hour.wood - 4, 57, { upright: true, knots: 1 }); lay(p, win.x + win.w, top, w - win.x - win.w, tall, hour.wood - 4, 58, { upright: true, knots: 1 });
    // The posts, exactly under the sides of the window.
    for (const x of [win.x, win.x + win.w - POST]) { lay(p, x, top, POST, tall, hour.wood + 12, 60 + (x === win.x ? 0 : 1), { upright: true }); tint(p, x, top, 1, tall, 40); tint(p, x - 1, top, 1, tall, -90); tint(p, x + POST - 1, top, 1, tall, -50); peg(p, x + 1, top + 5); peg(p, x + 1, top + tall - 8); }
  }
  tint(p, 0, top, w, 2, -52); tint(p, 0, top + 2, w, 1, -20);
  hollow(p, shelf.x, shelf.y, shelf.w, shelf.h, hour.back, hour);
  const tile = drawRows(shelf.w, plan.columns, part);
  for (let y = 0; y < shelf.h; y += 1) for (let x = 0; x < shelf.w; x += 1) p.set(shelf.x + x, shelf.y + y, tile.pixels[(y % tile.height) * shelf.w + x]);

  // "Still up?": a door of the cabinet, with its picture behind an opening and one key to press.
  const edge = small ? 4 : 7;
  front(p, card, hour.wood + 10, 81, edge);
  const look = { x: plan.look.x, y: plan.look.y, w: plan.look.w, h: plan.look.h };
  tint(p, look.x - 3, look.y - 3, look.w + 6, 1, -60); tint(p, look.x - 3, look.y - 2, 1, look.h + 5, -46); // a sloped edge round the opening
  tint(p, look.x - 2, look.y - 2, look.w + 4, 1, -84); tint(p, look.x - 2, look.y - 1, 1, look.h + 3, -66);
  tint(p, look.x - 2, look.y + look.h + 1, look.w + 5, 1, 34); tint(p, look.x + look.w + 1, look.y - 1, 1, look.h + 3, 24); tint(p, look.x - 2, look.y + look.h + 2, look.w + 5, 1, 54); tint(p, look.x + look.w + 2, look.y - 2, 1, look.h + 4, 40);
  p.rect(look.x - 1, look.y - 1, look.w + 2, look.h + 2, 13);
  const { key } = plan;
  p.rect(key.x - 1, key.y - 1, key.w + 2, key.h + 2, 13); tint(p, key.x - 1, key.y + key.h + 1, key.w + 3, 1, 48); tint(p, key.x + key.w + 1, key.y, 1, key.h + 1, 30); // the slot the key sits in
  drawers.forEach((spot, i) => { front(p, spot, hour.wood + 10, 91 + i * 6, small || !wide ? 4 : 7); finger(p, spot, small ? 26 : wide ? 34 : 40); });
  if (plinth) { p.rect(0, h - plinth, w, plinth, 26); p.rect(0, h - plinth, w, 2, 13); }

  const gray = (value) => (255 << 24) | (value << 16) | (value << 8) | value;
  const still = Uint32Array.from(p.pixels, gray);
  const random = seeded(9);
  const drops = Array.from({ length: Math.round((win.w * win.h) / 330) }, () => ({ x: win.x + ((random() * win.w) | 0), y: random() * win.h, speed: 2.4 + random() * 2.2, long: 2 + ((random() * 3) | 0) }));
  const blindAt = { x: win.x + bar + 1, y: win.y + bar, w: win.w - bar * 2 - 2, most: win.h - bar - (small ? 32 : 46) };
  spots.blind = [blindAt.x, win.y, blindAt.w, 22];

  return {
    width: w, height: h, picture: p, spots, display,
    /** The key itself: a block of paler wood, thick enough to press. */
    key() { const k = new PixelBuffer(key.w, key.h); lay(k, 0, 0, key.w, key.h - 3, Math.min(238, hour.lip + 12), 131, { strength: 0.6 }); tint(k, 0, 0, key.w, 1, 40); tint(k, 0, 1, 1, key.h - 4, 24); tint(k, key.w - 1, 0, 1, key.h - 3, -40); lay(k, 0, key.h - 3, key.w, 3, hour.wood - 40, 132); tint(k, 0, key.h - 3, key.w, 1, -30); return k; },
    /**
     * Moment `n`. `blind` is how far it's down, from 0 to 1; `radio` is { on, place, level }: its place on the dial and
     * how loud it is, both from 0 to 1; `now` sets the clock. With `still` the rain hangs and the mast stays lit.
     */
    frame(target, moment, { blind = 0, radio: set = null, now = date, still: calm = false } = {}) {
      const n = calm ? 0 : moment;
      target.set(still);
      const put = (x, y, value) => { if (x >= 0 && y >= 0 && x < w && y < h) target[y * w + x] = gray(value); };
      for (const { x, y, speed, long } of drops) { const from = win.y + ((y + n * speed) % win.h | 0); for (let j = from; j < from + long && j < sill; j += 1) if (p.open[j * w + x]) put(x, j, LIGHT[part].rain); }
      if (n % 24 < 12) for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) { const [x, y] = [win.x + beacon.x + a, win.y + beacon.y + b]; if (p.open[y * w + x]) put(x, y, 247); }
      if (steam) for (let j = 0; j < 9; j += 1) if ((j + (n >> 2)) % 3) put(Math.round(steam.x + Math.sin((j + n * 0.35) * 0.8) * 1.6), steam.y - j, day ? 232 : 150);
      // The blind: its box, then the slats, gathered or let down one after another.
      const soft = day ? 0 : 40;
      const low = win.h < 130;
      const box = low ? 3 : 5;
      const fall = Math.round(blind * blindAt.most);
      const line = (y, value, from = 0, to = blindAt.w) => { for (let x = from; x < to; x += 1) put(blindAt.x + x, blindAt.y + y, value); };
      for (let y = 0; y < box; y += 1) line(y, y === 0 ? 240 - soft : y === box - 1 ? 60 : 204 - soft);
      const open = Math.floor(fall / 5);
      for (let s = 0; s < open; s += 1) { const y = box + s * 5; line(y, 232 - soft); line(y + 1, 210 - soft); line(y + 2, 150 - soft); line(y + 3, 40); }
      const stack = box + open * 5;
      const most = Math.max(1, Math.floor(blindAt.most / 5));
      const kept = Math.max(1, Math.round((1 - open / most) * (low ? 1 : win.h < 170 ? 2 : 3)));
      for (let s = 0; s < kept; s += 1) { line(stack + s * 2, 214 - soft); line(stack + s * 2 + 1, 96 - soft); }
      const hem = stack + kept * 2;
      line(hem, 232 - soft); if (!low) line(hem + 1, 180 - soft); line(hem + (low ? 1 : 2), 13);
      for (const f of [0.14, 0.5, 0.86]) for (let y = box; y < hem; y += 1) put(Math.round(blindAt.x + blindAt.w * f), blindAt.y + y, 74);
      const cord = blindAt.x + blindAt.w - 8;
      const end = Math.min(sill - 52, blindAt.y + (small ? 26 : 38) + Math.round(blind * 16));
      for (let y = blindAt.y + box; y < end; y += 1) put(cord, y, y % 2 ? 232 - soft : 60);
      for (let y = 0; y < 5; y += 1) for (let x = -1; x < 2; x += 1) put(cord + x, end + y, y === 4 || x === 1 ? 40 : 240);
      if (clock) {
        const face = clock.r - 4;
        // A hand from `back` behind the middle to `long` in front of it, `half` as thick as it is.
        const hand = (turn, back, long, half, value) => {
          const [dx, dy] = [Math.sin(turn), -Math.cos(turn)];
          for (let y = -face; y <= face; y += 1) for (let x = -face; x <= face; x += 1) {
            const along = Math.max(-back, Math.min(long, x * dx + y * dy));
            if (Math.hypot(x - dx * along, y - dy * along) <= half) put(clock.x + x, clock.y + y, value);
          }
        };
        const minutes = now.getHours() * 60 + now.getMinutes();
        hand((minutes / 720) * Math.PI * 2, 0, face * 0.48, 1.1, 13);
        hand((minutes / 60) * Math.PI * 2, 0, face * 0.78, 0.75, 13);
        // The second hand jumps, goes a hair too far, and settles. With reduced motion the clock has only the other two.
        if (!calm) hand(((now.getSeconds() + (now.getMilliseconds() < 130 ? 0.5 : 0)) / 30) * Math.PI, face * 0.25, face - 2, 0.55, 112);
        put(clock.x, clock.y, 190);
      }
      // The radio: its dial, the needle at the station, and the sound of it moving in the speaker.
      const on = Boolean(set?.on);
      const needle = 1 + Math.round((set?.place ?? 0) * 11);
      for (let j = 0; j < 5; j += 1) for (let i = 0; i < 14; i += 1) put(radio + 27 + i, sill - 21 + j, i === needle ? (on ? 13 : 23) : on ? (j === 4 && i % 3 === 1 ? 122 : 247) : 74);
      if (on) {
        const reach = 0.45 + (set.level ?? 0) * 0.5;
        for (let j = 0; j < 16; j += 2) for (let i = (j & 2) / 2; i < 18; i += 2) put(radio + 4 + i, sill - 22 + j, Math.sin(n * 0.55 - Math.hypot(i - 8.5, j - 7.5) * 0.8) * 0.5 + 0.5 > 1 - reach ? 247 : 30);
      }
    },
  };
}
