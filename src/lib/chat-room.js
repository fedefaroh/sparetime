// Sparetime Chat's place: they're across a table from you, and what's said comes out on a roll of paper let into the wood
// beside them. Here is where everything goes and what never moves. They are in chat-person.js and where they sit in
// chat-places.js. No React.
import { hollow, opaque, shader } from "./joinery.js";
import { HEAD, along, lintel, shapeOf } from "./making-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { hollowed } from "./sill-room.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13, LEAST = { wide: 300, low: 160, narrow: 200 };
/** What can be changed about them, and what each is called. */
export const KINDS = [["who", "Them"], ["hair", "Hair"], ["face", "Face"], ["wear", "Clothes"], ["hat", "Hats"], ["glasses", "Glasses"], ["place", "Place"], ["manner", "Manner"], ["names", "Names"]];

export function planChat(W, H) {
  let base = shapeOf(W, H, LEAST); const tallest = Math.ceil(H / base.scale);
  if (base.shape === "narrow" && base.w >= 320 && tallest < 250) base = { ...base, shape: "low", h: Math.max(tallest, 160) }; // a small phone on its side
  const { w, h, shape } = base, wide = shape === "wide", low = shape === "low", side = wide || low, typing = shape === "narrow" && h < 262, short = shape === "narrow" && h < 365, pad = wide ? 9 : 5, thumb = Math.ceil(48 / base.scale), key = Math.max(wide ? 25 : 24, thumb), foot = h - (wide ? 7 : 4), room = foot - HEAD;
  const left = side ? Math.round(w * (wide ? 0.57 : 0.48)) : w, sceneH = side ? h - HEAD - key - (wide ? 16 : 11) : typing ? Math.max(40, Math.round(room * 0.3)) : Math.round(room * (short ? 0.34 : 0.38));
  const scene = { x: 0, y: HEAD, w: left, h: sceneH }, x = side ? left + pad : pad, inner = w - x - pad, top = side ? HEAD + (wide ? 7 : 4) : scene.y + scene.h + 5;
  const keys = side ? { x: pad, y: foot - key, w: left - pad * 2, h: key } : { x: pad, y: top, w: inner, h: key }, from = side ? top : typing ? top : top + key + 6, type = wide ? 29 : Math.max(24, thumb), said = wide ? 27 : 0;
  const says = wide ? { x: x + 1, y: from, w: inner - 1, h: 24 } : null, entry = { x, y: foot - type, w: inner, h: type }, roll = { x, y: from + said, w: inner, h: foot - type - 6 - from - said };
  // Making them: what to change (in three rows, or two where there's less room), a line of words, and a tray.
  const across = wide ? 3 : 5, kinds = (wide ? [0, 1, 2] : [0, 1]).map((i) => ({ x, y: from + i * (key + (wide ? 3 : 2)), w: inner, h: key, from: i * across, to: (i + 1) * across })), under = kinds.at(-1).y + key, words = wide ? 44 : low || short ? 15 : 30, tray = { x, y: under + words + 2, w: inner, h: foot - under - words - 2 }, tag = wide ? 20 : low || short ? 14 : 16;
  const trayOf = (across, rows, most) => { // each tray is made for as many things as it holds
    const tall = Math.max(tag + 8, Math.min(most, Math.floor((tray.h - 2 * (rows - 1)) / rows))), cells = Array.from({ length: rows }, (_, r) => r).flatMap((r) => along(across, tray.x, tray.w).map((at) => { const cell = { x: at.x + 1, y: tray.y + r * (tall + 2), w: at.w - 2, h: tall }; return { ...cell, art: { ...cell, h: tall - tag }, tag: { ...cell, y: cell.y + tall - tag, h: tag } }; }));
    return { box: { ...tray, h: tall * rows + 2 * (rows - 1) }, cells };
  };
  const trays = { eight: trayOf(4, 2, wide ? 112 : 70), four: trayOf(2, 2, 112), five: trayOf(5, 1, wide ? 92 : 66) };
  const tabs = { x, y: from, w: inner, h: key }, page = { x, y: from + key + 6, w: inner, h: foot - from - key - 6 };
  return { ...base, short, typing, scene, keys, says, entry, roll, sheet: { x, y: from, w: inner, h: foot - from }, make: { kinds, words: { x: x + 1, y: under + 1, w: inner - 2, h: words }, rest: { x: x + 1, y: (typing ? from : under) + 1, w: inner - 2, h: foot - (typing ? from : under) - 1 }, trays }, tabs, page };
}
/** The picture they're in, inside its frame. */
export const paneOf = ({ scene, wide }) => { const edge = wide ? 7 : 4; return { x: scene.x + edge, y: scene.y + edge - 1, w: scene.w - edge * 2, h: scene.h - edge * 2 + 1 }; };

/** Where the paper comes from: a roller at the top of a hollow, and a slot at the foot of it. */
function paperRoll(p, { x, y, w, h }, hour, shade) {
  hollow(p, x, y, w, h, 26, hour); p.rect(x + 5, y + 6, w - 10, h - 6, hour.paper); for (let j = 0; j < 8; j += 1) p.rect(x + 2, y + 1 + j, w - 4, 1, [52, 122, 204, 232, 204, 163, 84, 30][j]); for (const a of [x + 1, x + w - 4]) { p.rect(a, y, 3, 10, INK); p.rect(a + 1, y + 2, 1, 5, 163); }
  shade(x + 5, y + 9, w - 10, 3, 52); p.rect(x, y + h - 2, w, 2, INK);
}

/** The room in the light of the hour. `at` is "talk", "book" or "do", or while you make them the tray that's out ("eight", "four", "five" or "names", which has none). */
export function drawChatRoom(plan, part, at) {
  const hour = HOUR[part], { w, h, shape, scene } = plan, p = new PixelBuffer(w, h), shade = shader(p, w, h), side = shape !== "narrow", pane = paneOf(plan);
  p.rect(0, HEAD, w, h - HEAD, INK); lay(p, 0, HEAD, w, h - HEAD, hour.wood - 4, 1301, { knots: 4, strength: 0.85 });
  lay(p, scene.x, scene.y, scene.w, scene.h, hour.wood + 12, 1311, { strength: 0.8 }); tint(p, scene.x, scene.y, scene.w, 1, 50); p.rect(pane.x - 2, pane.y - 2, pane.w + 4, pane.h + 4, INK); tint(p, pane.x - 2, pane.y + pane.h + 2, pane.w + 4, 1, 60); p.rect(pane.x - 1, pane.y - 1, pane.w + 2, pane.h + 2, 140);
  p.rect(0, scene.y + scene.h, scene.w, 1, INK); tint(p, 0, scene.y + scene.h + 1, scene.w, 1, 56); if (side) { p.rect(scene.w, HEAD, 1, h - HEAD, INK); tint(p, scene.w + 1, HEAD, 1, h - HEAD, 46); shade(scene.w + 2, HEAD, 3, h - HEAD, 24); }
  if (at === "talk") { paperRoll(p, plan.roll, hour, shade); const { x, y, w: a, h: b } = plan.entry; hollow(p, x, y, a, b, 26, hour); }
  else if (plan.make.trays[at]) hollowed(p, plan.make.trays[at].box, plan.make.trays[at].cells, hour, 1331);
  else if (at !== "names") paperRoll(p, at === "do" ? plan.sheet : plan.page, hour, shade);
  if (!side) tint(p, 0, h - 2, w, 2, -46);
  const { back, title } = lintel(p, plan, hour, ["Sparetime Chat", "Chat"]), base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); } };
}
/** One turn of the paper's edges: a hole down each side. */
export function drawHoles(wide, part) { const p = new PixelBuffer(wide, 9), { paper } = HOUR[part]; p.rect(0, 0, wide, 9, paper); for (const x of [2, wide - 5]) { p.rect(x, 3, 3, 3, 52); p.rect(x, 6, 3, 1, 247); } for (const x of [7, wide - 8]) for (const y of [1, 4, 7]) p.set(x, y, paper - 44); return p; }
