// The harbour board for The Point: eight berths and three flares, cut into the wood. A boat that's still in lies in its berth. No React.
import { opaque } from "./joinery.js";

const BOATS = 8, FLARES = 3;
const BOAT = ["......#......", ".....o##.....", "....oo##.....", "...ooo##.....", "..oooo##oo...", ".ooooo##ooo..", "......##.....", "#############", ".#ooooooooo#.", "..#########.."];
const FLARE = ["..o..", ".ooo.", "..o..", ".###.", ".#o#.", ".#o#.", ".#o#.", ".#o#.", ".#o#.", ".###."];
export const HARBOUR = { h: 24 };

/** Draws one player's harbour, `w` across, over whatever is behind it. */
export function paintHarbour(target, w, boats, flares) {
  target.fill(0);
  const set = (x, y, value) => { if (x >= 0 && x < w && y >= 0 && y < HARBOUR.h) target[y * w + x] = value; };
  const put = (rows, x, y, there) => rows.forEach((row, b) => [...row].forEach((mark, a) => {
    if (mark === ".") return;
    if (there) set(x + a, y + b, opaque(mark === "#" ? 13 : 142));
    else if (mark === "#" && (a + b) % 2 === 0) set(x + a, y + b, (0x59 << 24) >>> 0); // only the mark it left
  }));
  const step = Math.min(19, Math.floor((w - 8 - FLARES * 9) / BOATS));
  for (let i = 0; i < BOATS; i += 1) { const x = i * step; put(BOAT, x, 6, i < boats); for (let a = -1; a < 14; a += 1) set(x + a, 18, (0x70 << 24) >>> 0); }
  for (let i = 0; i < FLARES; i += 1) put(FLARE, w - (FLARES - i) * 9 + 3, 6, i < flares);
  for (let a = 0; a < FLARES * 9; a += 1) set(w - FLARES * 9 + a, 18, (0x70 << 24) >>> 0);
}
