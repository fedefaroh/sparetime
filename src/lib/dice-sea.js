// The sea off the Point, drawn in pixels: a lighthouse in the middle where the 7 is, three
// buoys to each side of it, and the boats that are waiting, coming home, or gone in the fog.
import { whatHappens } from "./dice-point.js";
import { makePen } from "./lastkick-pen.js";

export const SEA = { width: 252, height: 84 };
const LANES = [4, 5, 6, 7, 8, 9, 10];
const PASSING = 1700; // ms the last throw takes to play out
const laneX = (number) => 18 + LANES.indexOf(number) * 36;
const HORIZON = 34;

function drawBoat(p, x, y, t, lit) {
  const { c } = p;
  const at = Math.round(y + Math.sin(t / 5 + x) * 1);
  p.rect(x - 9, at, 19, 1, c.on);
  p.rect(x - 8, at + 1, 17, 2, c.on);
  p.rect(x - 6, at + 3, 13, 1, c.on);
  p.rect(x - 7, at + 1, 15, 1, c.fg);
  p.rect(x + 2, at - 5, 5, 5, c.on);
  p.rect(x + 3, at - 4, 2, 2, c.fg);
  p.line(x - 3, at - 13, x - 3, at, c.on);
  p.line(x - 3, at - 12, x - 8, at - 2, c.mid);
  if (lit) p.rect(x - 4, at - 14, 3, 2, c.on);
}

function drawBuoy(p, x, y, t) {
  const { c } = p;
  const at = Math.round(y + Math.sin(t / 6 + x) * 1);
  p.line(x, at - 7, x, at, c.mid);
  p.rect(x - 1, at - 8, 3, 2, c.mid);
  p.rect(x - 3, at, 7, 2, c.mid);
}

/** `last` is the throw just made and `since` the ms since it landed, or null when there's nothing to show. */
export function drawSea(ctx, { ink, soft, faint, surface }, { out, dice, last, since }, t) {
  const p = makePen(ctx, { fg: ink, mid: soft, low: faint, lit: surface, on: surface });
  const { c } = p;
  const { width, height } = SEA;
  const playing = last && dice && since !== null && since < PASSING;
  const told = playing ? whatHappens(last, dice) : null;
  const share = playing ? since / PASSING : 1;
  p.rect(0, 0, width, height, c.fg);
  for (let i = 0; i < 34; i += 1) if ((i * 7 + Math.floor(t / 9)) % 23) p.rect((i * 53) % width, (i * 17) % (HORIZON - 6), 1, 1, i % 3 ? c.mid : c.on);
  p.oval(222, 10, 5, 5, c.on);
  p.oval(225, 8, 4, 4, c.fg);
  for (let x = 0; x < width; x += 1) p.rect(x, HORIZON - 2 - Math.round(Math.abs(Math.sin(x / 31)) * 5), 1, 8, c.mid); // the far shore
  p.rect(0, HORIZON, width, height - HORIZON, c.fg);
  p.fill(0, HORIZON, width, height - HORIZON, c.mid, 4);
  for (let y = 0; y < 6; y += 1) for (let x = 0; x < 12; x += 1) p.rect(((x * 23 + y * 11 + Math.floor(t / 4) * (y % 2 ? 1 : -1)) % width + width) % width, HORIZON + 4 + y * 8, 7 + (x % 3) * 3, 1, c.mid);

  const lamp = out.length > 0 || Boolean(playing && last.out.length);
  const cx = laneX(7);
  if (lamp) { // the beam, turning from one side to the other
    const turn = Math.sin(t / 14);
    ctx.fillStyle = c.on;
    const reach = Math.round(Math.abs(turn) * 120);
    for (let d = 4; d < reach; d += 1) for (let j = -Math.round(d / 9); j <= Math.round(d / 9); j += 1) {
      const x = cx + d * Math.sign(turn);
      const y = 15 + j + Math.round(d / 7);
      if ((x + y * 2) % 4 === 0) ctx.fillRect(x, y, 1, 1);
    }
  }
  for (let y = 0; y < 13; y += 1) p.rect(cx - 9 - y, HORIZON + 4 + y, 19 + y * 2, 1, y % 4 === 3 ? c.fg : c.low); // the headland
  p.rect(cx - 5, 18, 11, HORIZON - 13, c.on); // and its light
  p.rect(cx - 5, 24, 11, 4, c.fg);
  p.rect(cx - 5, 33, 11, 4, c.fg);
  p.rect(cx - 6, 17, 13, 1, c.on);
  p.rect(cx - 3, 12, 7, 5, lamp ? c.on : c.mid);
  p.rect(cx - 1, 13, 3, 3, lamp ? c.on : c.fg);
  p.rect(cx - 4, 11, 9, 1, c.on);
  p.rect(cx - 2, 9, 5, 2, c.on);

  LANES.forEach((number) => (number === 7 ? null : drawBuoy(p, laneX(number) + 13, 52, t)));
  const y = 60;
  const arriving = told?.fate === "waits" ? told.sum : null;
  out.forEach((number) => (number === arriving ? null : drawBoat(p, laneX(number), y, t, true)));
  if (!told) return;
  if (arriving) drawBoat(p, cx + (laneX(arriving) - cx) * Math.min(1, share * 1.4), y + 12 - 12 * share, t, true);
  if (told.home) drawBoat(p, laneX(told.home) + (cx - laneX(told.home)) * share, y + 9 * share, t, true);
  if (told.fate === "straight") drawBoat(p, cx + 60 * (1 - share), y + 12, t, true);
  if (told.fate === "lost") { drawBoat(p, cx + 14 + 50 * share, y + 10, t, false); p.fill(cx + 50 * share, HORIZON + 12, 50, 40, c.on, share < 0.5 ? 3 : 2); }
  if (told.fog) {
    if (told.saved) p.oval(cx, 6, 2 + Math.round(share * 3), 2 + Math.round(share * 3), c.on, share < 0.5 ? 1 : 2);
    last.out.forEach((number) => { if (told.saved || share < 0.6) drawBoat(p, laneX(number) + (told.saved ? (cx - laneX(number)) * share : 0), y, t, true); });
    if (share < 0.95) { p.fill(0, HORIZON + 6, width, height - HORIZON, c.on, share < 0.3 ? 4 : 2); p.fill(0, HORIZON - 4, width, 12, c.on, 4); }
  }
}
