// Where an account is made and signed into: the same wood as Settings, with the valley out of the window, their nameplate, a lamp
// and a strongbox on the ledge, and an open drawer for the form. Artwork, so it keeps its own grays in Light and Dark. No React.
import { spell } from "./home-lettering.js";
import { HEAD, PLINTH, beam, brushes, front, glow, hollow, ledge, opaque, plinth, shader, wall, windowOn } from "./joinery.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { lampOf, plate, strongbox } from "./settings-room.js";
import { HOUR, lay, peg, tint } from "./wood.js";

const NAME = [spell("Account", 3), spell("Account", 1)];
const LEDGE = 14;
/** Where everything is, in drawn pixels: beside the drawer when it's wide, and over it when it isn't. */
export function planAccount(W, H) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), h = Math.max(210, Math.ceil(H / scale)), wide = w >= 470;
  const foot = h - PLINTH;
  if (wide) {
    const pane = { w: Math.min(270, Math.round(w * 0.46)), y: HEAD + 8, h: foot - HEAD - 16 }; pane.x = w - 12 - pane.w;
    const side = pane.x - 12, board = foot - (h > 330 ? 64 : 34), glass = { x: 16, y: HEAD + 14, w: side - 32 }; glass.h = board - 58 - glass.y;
    return { kind: "wide", scale, w, h, wide, pane, glass: glass.h > 30 ? glass : null, board, side, things: [0.2, 0.5, 0.8].map((n) => Math.round(side * n)), display: { x: w - 114, y: 7, w: 108, h: 16 } };
  }
  const board = h >= 330 ? HEAD + 56 : 0;
  const pane = { x: 7, y: (board ? board + LEDGE : HEAD) + 8, w: w - 14 }; pane.h = foot - 7 - pane.y;
  return { kind: "narrow", scale, w, h, wide, pane, glass: null, board, side: w, things: [0.22, 0.52, 0.8].map((n) => Math.round(w * n)), display: w >= 290 ? { x: w - 63, y: 7, w: 57, h: 16 } : null };
}
export function createAccount(plan, part, { name = "" } = {}) {
  const { w, h, pane, glass, board, side, things } = plan, hour = HOUR[part], day = part === "day" || part === "morning", foot = h - PLINTH;
  const p = new PixelBuffer(w, h), dark = shader(p, w, board || HEAD), shade = (x, y, a, b, by) => dark(x, y, Math.min(a, side - x), b, by);
  lay(p, 0, HEAD, w, foot - HEAD, hour.wood, 51, { strength: 0.9 });
  if (board) wall(p, side, board, hour.wall + (day ? 0 : 6), [[things[1], HEAD, day ? 10 : 34, 150]]);
  const { back } = beam(p, w, hour, !plan.wide, 0, NAME);
  if (plan.display) hollow(p, plan.display.x, plan.display.y, plan.display.w, plan.display.h, 23, hour);
  let weather = null;
  if (board) {
    shade(0, HEAD, side, 3, 40); shade(0, HEAD + 3, side, 3, 18);
    if (glass) {
      weather = windowOn(p, glass, part, shade);
      const under = glass.y + glass.h;
      shade(glass.x - 2, under + 4, glass.w + 8, 3, 30); p.rect(glass.x - 5, under, glass.w + 10, 5, 13);
      lay(p, glass.x - 4, under, glass.w + 8, 4, hour.lip, 27, { strength: 0.7 }); tint(p, glass.x - 4, under, glass.w + 8, 1, 40);
    }
    const lamp = things[1], under = glass ? glass.y + glass.h + 5 : HEAD;
    glow(p, { x: 0, y: under, w: side, h: board - 2 - under }, lamp, board - 34, day ? 34 : 110, 74);
    ledge(p, side, board, hour, LEDGE);
    const set = { name, appearance: "light" };
    [plate, lampOf, strongbox].forEach((draw, i) => draw(p, things[i], board + 2, { set, shade, hour, day }));
    tint(p, 0, board + LEDGE, side, 2, -52); tint(p, 0, board + LEDGE + 2, side, 1, -20);
    const deep = foot - board - LEDGE - 12; // two shut drawers under the ledge
    if (plan.wide && deep >= 26) for (const i of [0, 1]) {
      const box = { x: 8 + i * Math.round((side - 10) / 2), y: board + LEDGE + 7, w: Math.round((side - 10) / 2) - 8, h: deep }, cx = box.x + (box.w >> 1), cy = box.y + (deep >> 1);
      front(p, box, hour.wood + 10, 91 + i * 6, 6); p.disc(cx, cy, 4, 13); p.disc(cx, cy, 3, 150); p.set(cx - 1, cy - 1, 236);
    }
  }
  if (plan.wide) { // the post between the window's side and the drawer's
    p.rect(side - 1, HEAD, 1, foot - HEAD, 13); lay(p, side, HEAD, w - side, foot - HEAD, hour.wood - 6, 57, { strength: 0.9, upright: true }); tint(p, side, HEAD, 1, foot - HEAD, 40); tint(p, side, HEAD, w - side, 3, -36);
  }
  for (const x of plan.wide ? [side + 4, w - 7] : [2, w - 5]) for (const y of [pane.y - 2, foot - 11]) peg(p, x, y);
  p.rect(pane.x - 1, pane.y - 1, pane.w + 2, pane.h + 2, 13); lay(p, pane.x, pane.y, pane.w, pane.h, hour.back - 2, 71, { knots: 2, strength: 0.75 });
  tint(p, pane.x, pane.y, pane.w, 2, -90); tint(p, pane.x, pane.y + 2, pane.w, 3, -44); tint(p, pane.x, pane.y + 5, 2, pane.h - 5, -40); tint(p, pane.x + pane.w - 1, pane.y + 5, 1, pane.h - 5, -24); tint(p, pane.x - 1, pane.y + pane.h + 1, pane.w + 3, 1, 48);
  plinth(p, w, h, hour);
  const base = Uint32Array.from(p.pixels, opaque);
  return {
    width: w, height: h, open: p.open, display: plan.display, back, steady: !weather,
    frame(target, moment, { still = false } = {}) { target.set(base); weather?.(brushes(target, w, h).put, still ? 0 : moment); },
  };
}
