// Windowsill's place: the kitchen window, close to. The pots stand on the sill in front of the valley, and the tools on the shelf
// under it, in the light of the visitor's own hour. Here is where everything goes, and what stays put; what moves is in
// sill-window.js, the plants in sill-plants.js, and the book in sill-book.js. No React.
import { opaque, shader } from "./joinery.js";
import { HEAD, along, lintel, shapeOf } from "./making-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13;
export const TOOLS = ["water", "pick", "turn", "give", "dig", "seeds", "book"];
export const PACKETS = 8;
const LEAST = { wide: 316, low: 180, narrow: 284 };

/** One plan for the sill whatever is being done at it, so nothing jumps: the window, the five places, and the shelf below. */
export function planSill(W, H) {
  let base = shapeOf(W, H, LEAST); const tallest = Math.ceil(H / base.scale);
  if (base.shape === "narrow" && base.w >= 320 && tallest < 250) base = { ...base, shape: "low", h: Math.max(tallest, 180) }; // a small phone on its side
  const { w, h, shape } = base, wide = shape === "wide", low = shape === "low", short = shape === "narrow" && h < 340;
  const side = low ? Math.min(156, Math.max(142, Math.round(w * 0.35))) : 0, footTall = wide ? 98 : low ? 0 : short ? 156 : 182;
  const scene = { x: 0, y: HEAD, w: w - side, h: h - HEAD - footTall }, foot = low ? { x: scene.w, y: HEAD, w: side, h: h - HEAD } : { x: 0, y: h - footTall, w, h: footTall };
  const front = wide ? 21 : 18, deep = wide ? 20 : low ? 9 : 14, sill = { y: scene.y + scene.h - front - deep, deep, front }; // the board: its top, seen from a little above, and its edge
  const rim = wide ? 8 : 2, cells = along(5, rim, scene.w - rim * 2), stand = sill.y + Math.round(deep * 0.62) - scene.y, k = Math.min((stand - 5) / 104, cells[0].w / (wide ? 41 : 30), 2.6);
  const pots = cells.map(({ x, w: across }) => ({ x, y: scene.y, w: across, h: scene.h, cx: x + across / 2, plate: { x: x + 2, y: sill.y + deep + 2, w: across - 4, h: front - 4 } }));
  // The shelf.
  const pad = wide ? 9 : 5, x = foot.x + pad, y = foot.y + pad, inner = foot.w - pad * 2, end = foot.y + foot.h - (wide ? 8 : 5); let says, tray, tools, packs, keys;
  const tag = wide ? 20 : 17, cellsOf = (box, rows) => { const tall = Math.floor((box.h - (rows.length - 1) * 2) / rows.length); return rows.flatMap((many, row) => along(many, box.x, box.w).map(({ x: a, w: b }) => { const cell = { x: a + 1, y: box.y + row * (tall + 2), w: b - 2, h: tall }; return { ...cell, art: { x: cell.x, y: cell.y, w: cell.w, h: tall - tag }, tag: { x: cell.x, y: cell.y + tall - tag, w: cell.w, h: tag } }; })); };
  if (wide) {
    const left = Math.max(196, Math.round(w * 0.33)); says = { x: x + 3, y, w: left - 14, h: end - y }; tray = { x: x + left, y, w: inner - left, h: end - y }; tools = cellsOf(tray, [7]);
    packs = cellsOf(tray, [PACKETS]); keys = { x: says.x - 1, y: end - 27, w: says.w, h: 26 };
  } else if (low) {
    tray = { x, y: end - 78, w: inner, h: 78 }; tools = cellsOf(tray, [4, 3]); says = { x: x + 2, y: y - 1, w: inner - 3, h: tray.y - y - 1 };
    keys = { x, y: end - 23, w: inner, h: 23 }; packs = cellsOf({ x, y: keys.y - 79, w: inner, h: 76 }, [4, 4]);
  } else {
    const tall = short ? 80 : 94; tray = { x, y: end - tall, w: inner, h: tall }; tools = cellsOf(tray, [4, 3]); says = { x: x + 2, y: y - 1, w: inner - 4, h: tray.y - y - 2 };
    keys = { x, y: end - 25, w: inner, h: 25 }; const packed = short ? 74 : 88; packs = cellsOf({ x, y: keys.y - packed - 3, w: inner, h: packed }, [4, 4]);
  }
  const read = wide ? { ...says, h: keys.y - says.y - 1 } : { ...says, h: packs[0].y - says.y - 1 }, homeW = Math.min(64, Math.round(tray.w * 0.27)), half = (tray.w - homeW - 6) / 2;
  const deepKey = Math.min(46, tray.h), keyY = tray.y + Math.round((tray.h - deepKey) / 2), ask = { home: wide ? { x: tray.x, y: tray.y, w: homeW, h: tray.h } : { x: tray.x + 1, y: keyY, w: homeW, h: deepKey }, yes: { x: Math.round(tray.x + homeW + 3), y: keyY, w: Math.floor(half), h: deepKey }, no: { x: Math.round(tray.x + homeW + 6 + half), y: keyY, w: Math.floor(half), h: deepKey } };
  // In the window: the lamp, the handle that lifts it, and the rail that birds land on.
  const rail = Math.round(scene.h * (wide ? 0.2 : low ? 0.17 : 0.2)), lampX = Math.round(cells[4].x + cells[4].w * (wide ? 0.8 : 0.52));
  const lamp = { x: lampX - (wide ? 24 : 15), y: scene.y, w: wide ? 48 : 30, h: wide ? 52 : 38, r: wide ? 19 : low ? 11 : 12 };
  const handle = { x: Math.round(scene.w / 2) - (wide ? 24 : 22), y: scene.y + rail - (wide ? 9 : 11), w: wide ? 48 : 44, h: wide ? 24 : 22 }, perch = { x: Math.round(cells[1].x + cells[1].w * 0.5), y: rail };
  return { ...base, book: planBook(w, h, shape), scene, foot, sill, k, stand, cells, pots, says, tray, tools, packs, read, keys, ask, rail, lamp, handle, perch };
}

/** The book, open on the boards: two pages, or on a phone held upright one, with the sprig above and the words under it. */
function planBook(w, h, shape) {
  const wide = shape === "wide", low = shape === "low", key = wide ? 30 : 24, top = HEAD + (wide ? 9 : 4), end = h - key - (wide ? 12 : 7), across = Math.min(w - (wide ? 28 : 8), wide ? 610 : 440), x = Math.round((w - across) / 2), leaf = { x, y: top, w: across, h: end - top };
  const pad = wide ? 16 : 9, keysW = Math.min(across, wide ? 380 : 330), keys = { x: Math.round((w - keysW) / 2), y: end + (wide ? 6 : 4), w: keysW, h: key };
  if (wide || low) { const half = across >> 1; return { leaf, keys, seam: x + half, sprig: { x: x + pad, y: top + pad - 3, w: half - pad * 2, h: leaf.h - pad * 2 + 6 }, words: { x: x + half + pad, y: top + pad - 3, w: half - pad * 2, h: leaf.h - pad * 2 + 6 } }; }
  const tall = Math.round((leaf.h - pad) * (leaf.h < 240 ? 0.36 : 0.46)); return { leaf, keys, seam: x + 3, sprig: { x: x + pad + 3, y: top + pad, w: across - pad * 2 - 3, h: tall - pad }, words: { x: x + pad + 3, y: top + tall + 4, w: across - pad * 2 - 3, h: leaf.h - tall - 4 - pad } };
}
const PAPER = { morning: 236, day: 244, evening: 218, night: 200 };
/** The open book: its cover, the edges of its other pages, and the paper, with the shadow of the seam. */
function openBook(p, { leaf, keys, seam }, part, w, h) {
  const { x, y, w: a, h: b } = leaf, paper = PAPER[part], one = seam < x + 9, shade = shader(p, w, h); shade(x + 3, y + b + 2, a, 4, 52); p.rect(x - 3, y - 3, a + 6, b + 6, INK); p.rect(x - 2, y - 2, a + 4, b + 4, 44);
  for (let j = 0; j < b; j += 1) for (let i = 0; i < a; i += 1) { const edge = Math.min(one ? 99 : i, a - 1 - i), away = Math.abs(x + i - seam); let v = paper; if (edge < 3) v = edge === 1 ? paper - 60 : paper - 20; else { if (away < 14) v -= Math.round((14 - away) ** 1.5 * 1.1); if ((i * 31 + j * 57) % 97 === 0) v -= 9; } p.set(x + i, y + j, Math.max(30, v)); }
  p.rect(seam, y, 1, b, 60); tint(p, keys.x, keys.y + keys.h, keys.w, 2, -40);
}

/** The hollow the tools stand in, dark at the back, with a strip of paler wood under each for its name. */
export function hollowed(p, box, cells, hour, seed) {
  p.rect(box.x - 1, box.y - 1, box.w + 2, box.h + 2, INK); tint(p, box.x - 1, box.y + box.h + 1, box.w + 2, 1, 44);
  for (const [i, { x, w, art, tag }] of cells.entries()) {
    lay(p, x - 1, art.y, w + 2, art.h, hour.wood - 62, seed + i, { upright: true, strength: 0.6 }); tint(p, x - 1, art.y, w + 2, 3, -40); tint(p, x - 1, art.y + 3, w + 2, 3, -20); if (i) p.rect(x - 1, art.y, 1, art.h, INK);
    p.rect(tag.x - 1, tag.y, tag.w + 2, tag.h, INK); lay(p, tag.x - 1, tag.y + 1, tag.w + 2, tag.h - 1, hour.lip, seed + 40 + i, { strength: 0.6 }); tint(p, tag.x - 1, tag.y + 1, tag.w + 2, 1, 44); tint(p, tag.x - 1, tag.y + tag.h - 2, tag.w + 2, 2, -40); if (i && cells[i - 1].y === cells[i].y) p.rect(tag.x - 1, tag.y, 1, tag.h, INK);
  }
}

/** The beam, and the shelf or the book, in the light of the hour. `at` is what's being done at the shelf: "tools", "seeds", "ask" or "book". */
export function drawSillRoom(plan, part, at) {
  const hour = HOUR[part], { w, h, scene, foot, shape, tools, packs, tray, keys, ask } = plan, p = new PixelBuffer(w, h), low = shape === "low";
  if (at === "book") { lay(p, 0, HEAD, w, h - HEAD, hour.back - 8, 991, { knots: 4, strength: 0.8 }); openBook(p, plan.book, part, w, h); const made = lintel(p, plan, hour, ["Windowsill"]), flat = Uint32Array.from(p.pixels, opaque); return { width: w, height: h, ...made, display: plan.display, pixels: p, steady: true, scene, frame(target) { target.set(flat); } }; }
  p.rect(0, HEAD, w, h - HEAD, INK); lay(p, foot.x, foot.y, foot.w, foot.h, hour.back - 8, 941, { knots: 3, strength: 0.8 });
  if (low) { p.rect(foot.x, foot.y, 1, foot.h, INK); tint(p, foot.x + 1, foot.y, 1, foot.h, 46); } else { p.rect(0, foot.y, w, 1, INK); shader(p, w, h)(0, foot.y + 1, w, 4, 44); tint(p, 0, h - 2, w, 2, -46); }
  if (at === "tools") hollowed(p, tray, tools, hour, 951);
  else if (at === "seeds") { hollowed(p, { x: packs[0].x - 1, y: packs[0].y, w: packs.at(-1).x + packs.at(-1).w + 2 - packs[0].x, h: packs.at(-1).y + packs.at(-1).h - packs[0].y }, packs, hour, 971); tint(p, keys.x, keys.y + keys.h, keys.w, 2, -40); }
  else { const { x, y, w: a, h: b } = ask.home; p.rect(x - 1, y - 1, a + 2, b + 2, INK); tint(p, x - 1, y + b + 1, a + 2, 1, 44); lay(p, x, y, a, b, hour.wood - 62, 955, { upright: true, strength: 0.6 }); tint(p, x, y, a, 3, -40); tint(p, x, y + 3, a, 3, -20); for (const key of [ask.yes, ask.no]) tint(p, key.x, key.y + key.h, key.w, 2, -40); }
  const { back, title } = lintel(p, plan, hour, ["Windowsill"]), base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, back, title, display: plan.display, pixels: p, steady: true, scene, frame(target) { target.set(base); } };
}
