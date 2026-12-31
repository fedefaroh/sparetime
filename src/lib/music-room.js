// Music Box's place: the box itself, open, close to. There's a little theatre in the lid, and in front of it are the works, the
// crank and a tray of strips; or the paper laid out to be punched. Here is where everything goes and what never moves. The
// theatre is in music-stage.js, and the works, the crank and the strips in music-works.js. No React.
import { opaque, shader } from "./joinery.js";
import { HEAD, along, lintel, shapeOf } from "./making-room.js";
import { TEETH } from "./music-box.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { hollowed } from "./sill-room.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13, LEAST = { wide: 316, low: 180, narrow: 284 };
export const PLACES = 8; // on one tray
/** Rows of places in `box`, each a thing's own hollow with a strip of paler wood under it for its name. */
function placesIn(box, rows, tag) {
  const tall = Math.floor((box.h - (rows.length - 1) * 2) / rows.length);
  return rows.flatMap((many, row) => along(many, box.x, box.w).map(({ x, w }) => { const cell = { x: x + 1, y: box.y + row * (tall + 2), w: w - 2, h: tall }; return { ...cell, art: { ...cell, h: tall - tag }, tag: { ...cell, y: cell.y + tall - tag, h: tag } }; }));
}

/** The box, open: the stage in the lid, the works under it with the crank, and the tray of strips. */
function planBox(w, h, shape, short) {
  const wide = shape === "wide", low = shape === "low", room = h - HEAD, pad = wide ? 9 : 5, key = 22, bottom = h - 4;
  let scene, deck, crank, says, keys, tabs, tray, rows = [4, 4], tag = 17;
  if (wide) {
    const cell = h > 370 ? 66 : 56, size = h > 370 ? 76 : 66, keysW = Math.round(Math.min(236, w * 0.37)), y = bottom - cell - 28 - size - 4; rows = [8]; tag = 20;
    tray = { x: pad, y: bottom - cell, w: w - pad * 2, h: cell }; tabs = { x: pad, y: tray.y - 27, w: Math.min(300, w * 0.5), h: 24 }; crank = { x: w - pad - keysW - size - 10, y, w: size, h: size }; deck = { x: pad + 1, y: y + 3, w: crank.x - pad - 9, h: size - 6 }; keys = { x: w - pad - keysW, y: y + size - 26, w: keysW, h: 24 }; says = { x: keys.x + 2, y, w: keysW - 2, h: size - 30 }; scene = { x: 0, y: HEAD, w, h: y - HEAD - 5 };
  } else if (low) {
    const left = Math.round(w * 0.56), size = 54, x = left + pad, inner = w - x - pad, cell = Math.floor((room - key * 2 - 40) / 2); crank = { x: left - size - 2, y: bottom - size, w: size, h: size }; deck = { x: pad, y: bottom - size + 3, w: crank.x - pad - 5, h: size - 6 }; scene = { x: 0, y: HEAD, w: left, h: crank.y - HEAD - 4 };
    says = { x: x + 1, y: HEAD + 2, w: inner - 1, h: 26 }; keys = { x, y: says.y + says.h + 1, w: inner, h: key }; tray = { x, y: bottom - cell * 2 - 2, w: inner, h: cell * 2 + 2 }; tabs = { x, y: tray.y - key - 4, w: inner, h: key };
  } else {
    const cell = short ? 36 : Math.min(56, Math.round(h * 0.108)), size = short ? 48 : Math.min(74, Math.round(h * 0.15)), said = short ? 21 : 30; tray = { x: pad, y: bottom - cell * 2 - 2, w: w - pad * 2, h: cell * 2 + 2 }; tabs = { x: pad, y: tray.y - key - 4, w: w - pad * 2, h: key }; keys = { x: pad, y: tabs.y - key - (short ? 3 : 7), w: w - pad * 2, h: key }; says = { x: pad + 1, y: keys.y - said - 1, w: w - pad * 2 - 1, h: said };
    const y = says.y - size - 2; crank = { x: w - pad - size, y, w: size, h: size }; deck = { x: pad + 1, y: y + 3, w: crank.x - pad - 6, h: size - 6 }; scene = { x: 0, y: HEAD, w, h: y - HEAD - 4 };
  }
  return { scene, deck, crank, says, keys, tabs, tray: { box: tray, cells: placesIn(tray, rows, tag) } };
}

/** The works: the comb, the paper, the crank, and what's said and pressed. The teeth are as tall as there's room for. A `short` phone gives the lid's place to the paper and the crank. */
function planWorks(w, h, shape, short) {
  const wide = shape === "wide", low = shape === "low", room = h - HEAD, pad = wide ? 9 : 5, side = low ? Math.min(172, Math.max(138, Math.round(w * 0.38))) : 0, key = wide ? 24 : 22, foot = wide ? 92 : low ? 0 : short ? key * 3 + 48 : key * 3 + 64, bar = low ? 14 : 18, rest = 13;
  const least = low ? 0 : wide ? 34 : short ? 0 : 42, row = Math.max(7, Math.min(wide ? 12 : short ? 10 : 14, Math.floor((room - foot - least - bar - rest) / TEETH))), tall = bar + rest + row * TEETH, sceneH = low || short ? 0 : room - foot - tall, scene = sceneH >= 28 ? { x: 0, y: HEAD, w, h: sceneH } : null;
  const works = { x: low ? 0 : pad, y: HEAD + (low ? 0 : sceneH), w: low ? w - side : w - pad * 2, h: low ? room : tall }, comb = wide ? 32 : 23, roller = wide ? 12 : 7, top = works.y + (low ? Math.max(2, Math.floor((room - tall) / 2)) : 3);
  const run = { x: works.x + 3 + comb, y: top, w: works.w - comb - roller - 7, h: bar + row * TEETH + 7 }, teeth = { x: works.x + 3, y: top + bar, w: comb, h: row * TEETH };
  const x = low ? w - side + 5 : pad, y = low ? HEAD + 4 : works.y + works.h + 5, inner = low ? side - 10 : w - pad * 2; let says, crank, lines;
  if (wide) { const size = 80, keys = Math.min(330, Math.round(w * 0.5)), kx = w - pad - size - 10 - keys; crank = { x: w - pad - size, y, w: size, h: size }; says = { x: x + 2, y, w: kx - x - 12, h: size }; lines = [0, 1, 2].map((i) => ({ x: kx, y: y + i * (key + 4), w: keys, h: key })); }
  else { const keysH = key * 3 + 6, bottom = h - 4 - keysH, size = Math.min(bottom - y - 2, low ? 58 : 60); crank = { x: x + inner - size, y: y + Math.round((bottom - y - size) / 2) - 1, w: size, h: size }; says = { x: x + 1, y, w: inner - size - 5, h: bottom - y - 2 }; lines = [0, 1, 2].map((i) => ({ x, y: bottom + i * (key + 3), w: inner, h: key })); }
  return { scene, works, run, teeth, comb, roller, bar, row, step: 14, says, crank, lines, side };
}

export function planMusic(W, H) {
  let base = shapeOf(W, H, LEAST); const tallest = Math.ceil(H / base.scale);
  if (base.shape === "narrow" && base.w >= 320 && tallest < 250) base = { ...base, shape: "low", h: Math.max(tallest, 180) }; // a small phone on its side
  const short = base.shape === "narrow" && base.h < 340;
  return { ...base, short: short || base.shape === "low", box: planBox(base.w, base.h, base.shape, short), play: planWorks(base.w, base.h, base.shape, base.shape === "narrow" && base.h < 385) };
}
/** The picture in the lid, inside its frame. */
export const paneOf = (scene, wide) => { const edge = wide ? 8 : 5; return { x: scene.x + edge, y: scene.y + edge - 2, w: scene.w - edge * 2, h: scene.h - edge * 2 + 2 }; };

/** The plate a crank turns on, let into the wood. */
function crankPlate(p, crank) {
  const [cx, cy, r] = [crank.x + crank.w / 2, crank.y + crank.h / 2, crank.w / 2 - 1]; for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const d = Math.hypot(x, y); if (d <= r) p.set(cx + x, cy + y, d > r - 1.4 ? INK : d > r - 3 ? (x + y > 0 ? 210 : 74) : 150 + Math.round(((x - y) / r) * 16) - (Math.round(d) % 5 === 0 ? 9 : 0)); }
  for (let i = 0; i < 8; i += 1) { const e = (i / 8) * Math.PI * 2; p.disc(cx + Math.cos(e) * (r - 6), cy + Math.sin(e) * (r - 6), i % 2 ? 0.6 : 1, 60); }
}
/** The box, in the light of the hour, open (`at` "box") or with the paper out to be punched ("play"). */
export function drawMusicRoom(plan, part, at) {
  const hour = HOUR[part], { w, h, wide, shape } = plan, p = new PixelBuffer(w, h), shade = shader(p, w, h), low = shape === "low", { scene } = plan[at];
  p.rect(0, HEAD, w, h - HEAD, INK); lay(p, 0, HEAD, w, h - HEAD, hour.wood - 6, 1201, { knots: 4, strength: 0.85 });
  if (scene) {
    // The lid: its frame, carved at the corners, and its two hinges.
    lay(p, scene.x, scene.y, scene.w, scene.h, hour.wood + 12, 1211, { strength: 0.8 }); tint(p, scene.x, scene.y, scene.w, 1, 50);
    const pane = paneOf(scene, wide), on = scene.y + scene.h; p.rect(pane.x - 2, pane.y - 2, pane.w + 4, pane.h + 4, INK); tint(p, pane.x - 2, pane.y + pane.h + 2, pane.w + 4, 1, 60); p.rect(pane.x - 1, pane.y - 1, pane.w + 2, pane.h + 2, 140);
    if (low && at === "box") { p.rect(scene.w, HEAD, 1, h - HEAD, INK); tint(p, scene.w + 1, HEAD, 1, h - HEAD, 46); }
    p.rect(0, on - 1, scene.w, 1, INK); tint(p, 0, on, scene.w, 1, 60); shade(0, on + 1, scene.w, 2, 26); for (const x of [Math.round(scene.w * 0.16), Math.round(scene.w * 0.84)]) { const a = wide ? 13 : 7; p.rect(x - a, on - 4, a * 2, 7, INK); p.rect(x - a + 1, on - 3, a * 2 - 2, 2, 204); p.rect(x - a + 1, on, a * 2 - 2, 2, 163); for (const b of [-a + 3, a - 4]) { p.set(x + b, on - 3, 60); p.set(x + b, on + 1, 60); } }
  }
  if (at === "box") {
    const { deck, crank, tray } = plan.box, base = { x: 0, y: deck.y - 4, w, h: deck.h + 8 };
    if (!low) { for (const y of [base.y - 1, base.y + base.h]) { p.rect(0, y, w, 1, 60); tint(p, 0, y + 1, w, 1, 46); } }
    p.rect(deck.x - 2, deck.y - 2, deck.w + 4, deck.h + 4, INK); tint(p, deck.x - 2, deck.y + deck.h + 2, deck.w + 4, 1, 54); crankPlate(p, crank);
    hollowed(p, tray.box, tray.cells, hour, 1241);
  } else {
    const { works, run, teeth, roller, side, crank } = plan.play, end = run.x + run.w;
    p.rect(works.x, works.y, works.w, works.h, INK); tint(p, works.x, works.y + works.h, works.w, 1, 52);
    // The plate the comb is screwed to, the bed, and the roller the paper comes off.
    for (let y = run.y; y < run.y + run.h; y += 1) for (let x = 0; x < teeth.w; x += 1) p.set(teeth.x + x, y, 70 + ((x * 5 + y * 3) % 17 === 0 ? 10 : 0) - (x > teeth.w - 3 ? 30 : 0));
    p.rect(run.x, run.y, run.w, run.h, 26); for (let y = run.y; y < run.y + run.h; y += 1) for (let x = 0; x < roller; x += 1) { const u = x / (roller - 1); p.set(end + 1 + x, y, Math.round(60 + 170 * Math.exp(-(((u - 0.35) / 0.24) ** 2)) - (y % 9 === 0 ? 22 : 0))); }
    for (const y of [run.y - 1, run.y + run.h]) p.rect(end + 1, y, roller, 1, INK);
    if (low) { p.rect(w - side, HEAD, 1, h - HEAD, INK); tint(p, w - side + 1, HEAD, 1, h - HEAD, 46); }
    crankPlate(p, crank); for (const line of plan.play.lines) tint(p, line.x, line.y + line.h, line.w, 2, -40);
  }
  if (!low) tint(p, 0, h - 2, w, 2, -46);
  const { back, title } = lintel(p, plan, hour, ["Music Box"]), base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); } };
}
