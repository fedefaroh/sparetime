// How far out in the open a spot is, 0 to 1, for anywhere with a lot of open ground. People would sooner go from one thing to the next. No drawing in here.
const { floor, hypot, max, min } = Math;
/** Worked out a metre at a time, over `wide` by `deep` from `x0`, `z0`, from whatever there is to get behind. Gives back what to ask it with. */
export function openness(boxes, x0, z0, wide, deep) {
  const bare = new Float32Array(wide * deep), behind = boxes.filter((b) => b.y0 < 0.4 && b.y1 >= 0.95 && !b.wire && b.kind !== "post");
  for (let j = 0; j < deep; j++) for (let i = 0; i < wide; i++) { const x = x0 + i + 0.5, z = z0 + j + 0.5; let d = 9; for (const b of behind) d = min(d, hypot(max(b.x0 - x, 0, x - b.x1), max(b.z0 - z, 0, z - b.z1))); bare[j * wide + i] = min(1, max(0, d - 1.8) / 3.5); }
  return (x, z) => bare[min(deep - 1, max(0, floor(z - z0))) * wide + min(wide - 1, max(0, floor(x - x0)))];
}
