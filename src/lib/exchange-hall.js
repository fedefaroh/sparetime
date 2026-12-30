// The Exchange is a trading hall: a clock on the wall for each city that trades, a board of prices that turn over, and a
// bench with a screen let into it. Everything's place is worked out here, in drawn pixels. No React.
import { spell } from "./home-lettering.js";
import { HEAD, beam, front, glow, hollow, opaque } from "./joinery.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const NAME = [spell("Exchange", 3), spell("Exchange", 1)], SLIM = spell("Exchange", 1, true);
const EDGE = 6, KEYS = 23, RAIL = 23;

/** `view` is what's being looked at: board, chart, sheet or slip. A wide hall has the board beside the others; an order slip lies where the board was, with the chart still in sight.
 * `rail` is the strip that says where you are, along the foot in a narrow hall; `tabs` is the one over the board. */
export function planHall(W, H, view = "chart") {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), h = Math.max(150, Math.ceil(H / scale));
  const wide = w >= 470, railed = wide || h >= 190, foot = h - EDGE - (railed && !wide ? RAIL + 1 : 0), top = HEAD + 1;
  const wall = wide ? (h >= 300 ? 46 : 0) : view === "board" && h >= 230 ? 58 : 0, hung = top + wall + (wall ? 1 : 0), strip = wide || view === "board", from = hung + (strip ? RAIL + 1 : 0);
  const each = (w - 10) / 4, clocks = wall ? [0, 1, 2, 3].map((i) => ({ x: Math.round(5 + i * each) + 1, y: top + 2, w: Math.round(each) - 3, h: wall - 4 })) : [];
  const board = wide ? { w: w >= 600 ? 168 : 150, y: from + 5, h: foot - from - 10 } : view === "board" ? { x: 4, w: w - 8, y: from + 4, h: foot - from - 7 } : null;
  if (wide) board.x = w - board.w - 8;
  const pad = wide ? 8 : 4, area = { x: pad, y: from + (wide ? 5 : 3), w: (wide ? board.x - 10 : w - pad) - pad, h: 0 };
  area.h = foot - area.y - (wide ? 5 : 3);
  // The bench: keys for time above the screen, the rest below it. Where there's less room the lower ones take turns.
  const mode = wide ? (area.w * scale >= 840 ? "all" : "swap") : h >= 270 ? "tabs" : "one";
  const slip = view === "slip" ? (wide ? board : { x: area.x, w: area.w, h: h >= 330 ? Math.round(area.h * 0.6) : area.h, y: 0 }) : null, over = slip && !wide ? area.h - slip.h - 6 : 0;
  if (slip && !wide) slip.y = area.y + area.h - slip.h;
  const lower = mode === "tabs" ? KEYS * 2 + 2 : KEYS, upper = mode === "one" ? 0 : KEYS + 3;
  const bench = view === "board" && !wide ? null : slip && !wide ? (over > 60 ? { mode: "slip", times: null, screen: { x: area.x + 1, y: area.y + 1, w: area.w - 2, h: over - 2 }, keys: null } : null) : {
    mode,
    times: upper ? { x: area.x, y: area.y, w: area.w, h: KEYS } : null,
    screen: { x: area.x + 1, y: area.y + upper + 1, w: area.w - 2, h: area.h - upper - lower - 5 },
    keys: { x: area.x, y: area.y + area.h - lower, w: area.w, h: lower },
  };
  const rail = railed ? { x: wide ? pad : 0, y: wide ? hung : foot + 1, w: wide ? area.w : w, h: RAIL } : null, tabs = strip ? { x: wide ? board.x : 0, y: hung, w: wide ? board.w : w, h: RAIL } : null;
  return {
    rail, tabs,
    kind: wide ? "wide" : "narrow", scale, w, h, wide, view, top, clocks, board: slip ? null : board, slip, area, bench,
    display: w >= 290 ? (wide ? { x: w - 114, y: 7, w: 108, h: 16 } : { x: w - 63, y: 7, w: 57, h: 16 }) : null,
    docks: w >= 560 ? { x: 226, y: 5, w: w - 114 - 236, h: 20 } : null,
  };
}

/** The hall itself, as one still picture. */
export function drawHall(plan, part) {
  const { w, h, wide, display, clocks, board, slip, bench, view, rail, tabs } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h);
  const from = tabs ? tabs.y + tabs.h : HEAD;
  lay(p, 0, HEAD, w, h - HEAD, hour.wood - 14, 307, { knots: Math.max(1, Math.round(w / 260)), strength: 0.75 });
  if (dark) { tint(p, 0, HEAD, w, h - HEAD, part === "night" ? -24 : -12); glow(p, { x: 0, y: from, w, h: h - from }, w * 0.4, h * 0.6, 34, w * 0.45); }
  for (let i = 0; i < 5; i += 1) tint(p, 0, from + i, w, 1, -40 + i * 8);
  for (const y of new Set([rail, tabs].filter(Boolean).map((one) => one.y))) {
    lay(p, 0, y, w, RAIL, hour.wood + 8, 211 + y, { strength: 0.9 }); p.rect(0, y - 1, w, 1, 13); tint(p, 0, y, w, 1, 50); tint(p, 0, y + RAIL - 2, w, 1, -30); p.rect(0, y + RAIL - 1, w, 1, 13);
  }
  clocks.forEach((place, i) => front(p, { x: place.x, y: place.y, w: place.w, h: place.h }, hour.back - (dark ? 14 : 4), 410 + i * 9, 3, false));
  for (const tray of [board, slip]) if (tray) hollow(p, tray.x, tray.y, tray.w, tray.h, 23, hour);
  if (bench && view !== "sheet") {
    const { screen } = bench;
    // The screen sits in a frame of its own, screwed down at the corners.
    tint(p, screen.x - 3, screen.y - 3, screen.w + 6, 1, 30); tint(p, screen.x - 3, screen.y + screen.h + 2, screen.w + 6, 1, -50);
    hollow(p, screen.x, screen.y, screen.w, screen.h, 23, hour);
  }
  lay(p, 0, h - EDGE, w, EDGE, hour.wood + 8, 97, { strength: 0.9 }); p.rect(0, h - EDGE - 1, w, 1, 13); tint(p, 0, h - EDGE, w, 1, 50); tint(p, 0, h - EDGE + 1, w, 1, 20); tint(p, 0, h - 2, w, 1, -48); p.rect(0, h - 1, w, 1, 13);
  const { back, title } = beam(p, w, hour, !wide, 0, w < 176 ? [SLIM, SLIM] : NAME);
  if (display) hollow(p, display.x, display.y, display.w, display.h, 23, hour);
  const base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, back, title, display, steady: true, open: p.open, pixels: p, frame: (target) => target.set(base) };
}

/** A clock at `minute` minutes past midnight. Its face is lit while the market is open. */
export function drawClock(r, minute, lit) {
  const size = r * 2 + 1, p = new PixelBuffer(size, size), [face, ink, soft] = lit ? [240, 13, 96] : [44, 205, 116];
  p.pixels.fill(0);
  p.disc(r, r, r, 13); p.disc(r, r, r - 1, 104); p.disc(r, r, r - 3, 13); p.disc(r, r, r - 4, face);
  for (let i = 0; i < 12; i += 1) { const a = (i * Math.PI) / 6, long = i % 3 ? 1 : 3; for (let d = r - 5; d > r - 5 - long; d -= 0.5) p.set(Math.round(r + Math.sin(a) * d), Math.round(r - Math.cos(a) * d), i % 3 ? soft : ink); }
  const hand = (turn, long, half) => { const [dx, dy] = [Math.sin(turn), -Math.cos(turn)]; for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const along = x * dx + y * dy; if (along >= -1.5 && along <= long && Math.abs(x * dy - y * dx) <= half) p.set(r + x, r + y, ink); } };
  hand(((minute / 60) % 12) * (Math.PI / 6), r * 0.44, 0.95); hand((minute % 60) * (Math.PI / 30), r - 6.5, 0.55);
  p.set(r, r, soft);
  return p;
}
