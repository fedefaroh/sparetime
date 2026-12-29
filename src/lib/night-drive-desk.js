// Your times, as a room: a desk of three planks, and a logbook lying on it. No React.
import { HEAD, PLINTH, glow } from "./joinery.js";
import { LAMP, finished, keyhole } from "./night-drive-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { lay, tint } from "./wood.js";

/** One page: paper, darker where it goes down into the binding, with the edges of the others under it. */
function page(p, b, gutter) {
  for (let y = 0; y < b.h; y += 1) for (let x = 0; x < b.w; x += 1) {
    const d = gutter === "left" ? x : gutter === "right" ? b.w - 1 - x : gutter === "top" ? y : b.h - 1 - y;
    p.shade(b.x + x, b.y + y, 0.9 - 0.42 * Math.exp(-d / 5) - 0.1 * Math.exp(-d / 26) + (gutter === "left" || gutter === "right" ? 0.03 : 0));
  }
}
/** Your times: the logbook lying open on the desk. */
export function createDesk(plan) {
  const { w, h, book, pages, as, go, all } = plan, p = new PixelBuffer(w, h);
  // the desk: three broad planks, with the lamp over the book
  const planks = Math.max(2, Math.round((h - HEAD) / 110)), each = (h - HEAD) / planks;
  for (let i = 0; i < planks; i += 1) { const y = HEAD + Math.round(i * each), t = Math.round(each) + 1; lay(p, 0, y, w, t, LAMP.wood - 34 + (i % 2) * 6, 211 + i * 7, { knots: 1 + (i % 2) }); tint(p, 0, y, w, 1, 18); tint(p, 0, y + t - 2, w, 1, -40); }
  tint(p, 0, HEAD, w, 3, -46); tint(p, 0, HEAD + 3, w, 3, -22);
  glow(p, { x: 0, y: HEAD + 6, w, h: h - HEAD - PLINTH - 6 }, w * 0.5, HEAD + h * 0.36, 60, Math.max(w, h) * 0.5);
  // where a mug has stood
  const ring = { x: Math.min(w - 20, book.x + book.w - 16), y: h - PLINTH - 14 }; for (let a = 0; a < 6.28; a += 0.03) if (Math.sin(a * 2.3 + 1) > -0.7) { const [x, y] = [Math.round(ring.x + Math.cos(a) * 14), Math.round(ring.y + Math.sin(a) * 11)]; if (y < h - PLINTH) tint(p, x, y, 1, 1, -22); }
  const b = book; tint(p, b.x + 5, b.y + b.h, b.w, 5, -48); tint(p, b.x + b.w, b.y + 6, 5, b.h - 6, -48);
  p.rect(b.x, b.y, b.w, b.h, 13); p.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 40); tint(p, b.x + 1, b.y + 1, b.w - 2, 1, 50); // its cloth cover
  const inner = { x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 8 };
  for (let k = 0; k < 3; k += 1) p.rect(inner.x + k, inner.y + k, inner.w - k * 2, inner.h - k * 2, k % 2 ? 122 : 204); // the edges of the pages under these
  for (const one of pages) page(p, one, one.gutter);
  if (as === "open") { const x = pages[1].x - 1; p.rect(x, inner.y, 1, inner.h, 30); const long = 15; for (let y = 0; y < long; y += 1) for (let i = 0; i < 8; i += 1) { const edge = i === 0 || i === 7, cut = Math.abs(i - 3.5) < y - long + 5; if (!cut) p.set(x + 12 + i, b.y + b.h + y, edge || y === 0 || Math.abs(i - 3.5) < y - long + 6 ? 13 : i < 3 ? 122 : 84); } }
  if (as === "pad") { const y = pages[1].y - 5; p.rect(b.x + 4, y, b.w - 8, 5, 52); for (let x = b.x + 12; x < b.x + b.w - 12; x += 12) { p.rect(x - 1, y - 5, 5, 15, 13); p.rect(x, y - 4, 3, 13, 163); p.rect(x, y - 4, 1, 13, 232); } }
  if (plan.pencil) { const { x, y, long } = plan.pencil; tint(p, x + 3, y + 5, long, 2, -40); p.rect(x, y - 1, long - 8, 6, 13); p.rect(x, y, long - 8, 4, 104); p.rect(x, y, long - 8, 1, 204); p.rect(x, y + 3, long - 8, 1, 52); p.rect(x, y, 5, 4, 204); p.rect(x + 5, y - 1, 3, 6, 163); for (let i = 0; i < 9; i += 1) { const t = Math.max(1, 6 - Math.round(i * 0.7)); p.rect(x + long - 8 + i, y - 1 + ((6 - t) >> 1), 1, t, i > 6 ? 13 : 220); } }
  for (const k of [go, all]) if (k) keyhole(p, k);
  return finished(p, plan);
}

