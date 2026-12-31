// Night Post's shapes, as they're seen through an envelope against the lamp, and the smudges. No React.
import { seeded } from "./pixel-buffer.js";

/** The shapes inside, on a grid 28 by 16, as "x y width height" blocks. */
export const SHAPES = {
  sheet: "5 2 18 12",
  key: "4 5 6 1,3 6 2 4,9 6 2 4,4 10 6 1,11 7 13 2,20 9 2 3,23 9 2 4",
  boots: "4 2 5 6,4 8 9 5,16 3 5 6,16 9 9 5",
  cog: "11 3 6 10,9 5 10 6,13 1 2 2,13 13 2 2,7 7 2 2,19 7 2 2,9 3 2 2,17 3 2 2,9 11 2 2,17 11 2 2",
  note: "3 3 22 1,3 6 22 1,3 9 22 1,3 12 22 1,7 9 4 3,10 2 1 8,16 6 4 3,19 1 1 7,19 1 4 2",
  coin: "7 4 6 8,6 5 8 6,17 6 5 6,16 7 7 4",
  feather: "3 12 4 1,6 10 4 2,8 7 6 4,11 5 7 4,15 3 7 4,19 2 6 3",
  type: "9 2 10 1,8 3 12 7,9 10 10 1,13 11 2 4",
  nail: "4 3 6 1,6 4 2 9,12 3 6 1,14 4 2 9,20 3 6 1,22 4 2 9",
  photo: "4 1 20 14",
  medal: "10 1 3 5,15 1 3 5,12 5 4 2,10 7 8 7,9 8 10 5",
  glasses: "2 5 10 7,16 5 10 7,12 7 4 1,1 4 2 2,25 4 2 2",
  button: "9 3 10 10,8 5 12 6",
  seeds: "5 5 2 1,9 9 2 1,12 4 2 1,15 8 2 1,19 5 2 1,22 10 2 1,7 11 2 1,17 12 2 1,11 7 2 1,21 7 2 1,13 11 2 1,24 6 2 1",
  rosette: "10 1 8 8,8 3 12 4,10 9 3 6,15 9 3 6",
  hook: "17 2 2 7,16 9 2 2,9 11 8 2,7 8 2 4,15 1 6 1",
  comb: "3 4 22 3,3 7 1 6,6 7 1 6,9 7 1 6,12 7 1 6,15 7 1 6,18 7 1 6,21 7 1 6,24 7 1 6",
  leaf: "8 6 12 4,10 4 8 8,13 2 3 12,5 8 18 1,3 8 3 1",
  hat: "12 1 4 2,9 3 10 3,7 6 14 4,6 10 16 3",
  thread: "8 4 12 2,7 6 14 4,8 10 12 2,20 11 5 1,24 9 1 3",
  reel: "9 1 10 14,7 3 14 10",
  ticket: "4 4 20 8",
  ring: "11 3 6 1,9 4 2 2,17 4 2 2,8 6 2 5,18 6 2 5,9 11 2 2,17 11 2 2,11 13 6 1",
};
/** What is cut out of a shape again, so it doesn't look like a block. */
export const HOLLOWS = {
  sheet: "5 6 18 1,5 10 18 1", cog: "12 6 4 4", photo: "6 3 16 1,6 12 16 1,6 3 1 10,21 3 1 10", button: "12 6 1 1,15 6 1 1,12 9 1 1,15 9 1 1",
  glasses: "4 7 6 3,18 7 6 3", reel: "12 6 4 4", ticket: "9 4 1 2,9 7 1 2,9 10 1 2", type: "11 5 6 3", medal: "12 9 4 3", rosette: "12 3 4 4", thread: "8 7 12 1", coin: "8 6 1 3", leaf: "7 8 13 1",
};
export const pathOf = (blocks) => (blocks ?? "").split(",").filter(Boolean).map((block) => block.split(" ")).map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join("");

/** A smudge `length` letters wide, as a path on a grid 4 wide a letter and 9 high. The same one each time. */
export function smudgePath(length, seed) {
  const luck = seeded(seed * 97 + length);
  let path = "";
  for (let x = 0; x < length * 4; x += 1) {
    const edge = Math.min(x, length * 4 - 1 - x) < 2 ? 2 : 0;
    const top = Math.floor(luck() * 3) + edge;
    path += `M${x} ${top}h1v${9 - top - Math.floor(luck() * 3) - edge}h-1z`;
  }
  return path;
}
