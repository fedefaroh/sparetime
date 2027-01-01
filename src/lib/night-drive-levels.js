// Where a road somebody's made comes across itself, or close beside itself. One part of it goes over the other on a bridge, so
// it's still one road, and nobody ever has to choose which way to go. Pure, so the road, the picture and the tests agree. No React.
const SEG = 4; // metres between readings, as in the roads
const APART = 60; // metres along the road: nearer than this it's only the same bend
const CLOSE = 17.5; // metres between two middles: any nearer and the edges of one would be in the other
const OVER = 5.9; // metres from one road up to the one above it
const [GENTLY, LEAST] = [150, 28]; // metres it takes to rise and to come down again, and the least it's ever given
const STEEPEST = 0.21;
const LOOK = 90; // metres to the side that anything else of the road is looked for

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10));
/** Every reading's place on the map, with whatever's left over at the end shared out all the way round. */
export function placesOf(heading) {
  const count = heading.length;
  const [x, z] = [new Float32Array(count + 1), new Float32Array(count + 1)];
  for (let i = 0; i < count; i += 1) {
    x[i + 1] = x[i] + Math.sin(heading[i]) * SEG;
    z[i + 1] = z[i] + Math.cos(heading[i]) * SEG;
  }
  const [overX, overZ] = [x[count], z[count]];
  for (let i = 0; i <= count; i += 1) { x[i] -= (overX * i) / count; z[i] -= (overZ * i) / count; }
  return { x, z };
}

/**
 * What to do about it: { lift, over, under, near, tangled }. `lift` is metres to add to each reading, `over` and `under` mark the part on
 * the bridge and the part that goes beneath it, and `near` is how far off any other part of the road is, on the left and on the right.
 * `tangled` is a road that lies along the top of itself for so long that no bridge would sort it out.
 */
export function levelsOf(heading, height) {
  const count = heading.length;
  const { x, z } = placesOf(heading);
  const round = (i) => ((i % count) + count) % count;
  const gapOf = (i, j) => Math.min(round(i - j), round(j - i));
  const near = [new Float32Array(count).fill(999), new Float32Array(count).fill(999)];
  const grid = new Map();
  const keyOf = (a, b) => a * 10_007 + b;
  for (let i = 0; i < count; i += 1) { const key = keyOf(Math.floor(x[i] / LOOK), Math.floor(z[i] / LOOK)); if (!grid.has(key)) grid.set(key, []); grid.get(key).push(i); }
  const pairs = new Map(); // "i j" with i the lower number
  for (let i = 0; i < count; i += 1) {
    const [a, b] = [Math.floor(x[i] / LOOK), Math.floor(z[i] / LOOK)];
    const [sin, cos] = [Math.sin(heading[i]), Math.cos(heading[i])];
    for (let p = a - 1; p <= a + 1; p += 1) for (let q = b - 1; q <= b + 1; q += 1) for (const j of grid.get(keyOf(p, q)) ?? []) {
      if (gapOf(i, j) * SEG <= APART) continue;
      const [dx, dz] = [x[j] - x[i], z[j] - z[i]];
      const away = Math.hypot(dx, dz);
      const which = dx * cos - dz * sin > 0 ? 1 : 0;
      if (Math.abs(dx * sin + dz * cos) < 12) near[which][i] = Math.min(near[which][i], away);
      if (j > i && away < CLOSE) pairs.set(i * count + j, { i, j, away });
    }
  }
  const lift = new Float32Array(count);
  const [over, under] = [new Uint8Array(count), new Uint8Array(count)];
  if (!pairs.size) return { lift, over, under, near, tangled: false };

  // The pairs that go together are one crossing.
  const places = [];
  const left = new Set(pairs.keys());
  for (const first of pairs.keys()) {
    if (!left.delete(first)) continue;
    const all = [pairs.get(first)];
    for (let n = 0; n < all.length; n += 1) for (let p = -2; p <= 2; p += 1) for (let q = -2; q <= 2; q += 1) {
      const [i, j] = [round(all[n].i + p), round(all[n].j + q)];
      const key = Math.min(i, j) * count + Math.max(i, j);
      if (left.delete(key)) all.push(i < j ? pairs.get(key) : { i, j, away: pairs.get(key).away });
    }
    places.push(all);
  }
  const spanOf = (list) => { // the readings from one end to the other, which may be either side of the start
    const from = list[0];
    const off = list.map((i) => { const gap = round(i - from); return gap > count / 2 ? gap - count : gap; });
    return [from + Math.min(...off), Math.max(...off) - Math.min(...off)];
  };
  let tangled = false;
  const last = { up: 0 };
  const all = places.map((list) => {
    const middle = list.reduce((least, one) => (one.away < least.away ? one : least));
    const [a, b] = [spanOf(list.map(({ i }) => i)), spanOf(list.map(({ j }) => j))];
    if (Math.max(a[1], b[1]) * SEG > 420) tangled = true;
    // Whichever is higher already goes over. Where there's nothing in it they take turns.
    const gap = height[middle.i] - height[middle.j];
    const top = Math.abs(gap) > 0.4 ? gap > 0 : (last.up = 1 - last.up) === 1;
    const [high, low] = top ? [a, b] : [b, a];
    // How far there is to come down in, either end, before it's the other part of the same crossing.
    const roomOf = ([from, long], [other, more]) => [round(from - (other + more)), round(other - (from + long))].map((gap2) => Math.max(LEAST, Math.min(GENTLY, gap2 * SEG * 0.94)));
    return { list: list.map(({ i, j }) => (top ? [i, j] : [j, i])), high, low, rooms: [roomOf(high, low), roomOf(low, high)], by: [0, 0] };
  });
  if (tangled) return { lift, over, under, near, tangled };
  const bump = ([from, long], [before, after], i) => {
    const on = round(i - from + Math.floor((count - long) / 2)) - Math.floor((count - long) / 2);
    return on < 0 ? smooth(1 + (on * SEG) / before) : on > long ? smooth(1 - ((on - long) * SEG) / after) : 1;
  };
  const shapes = all.map((one) => [one.high, one.low].map((span, n) => Float32Array.from({ length: count }, (_, i) => bump(span, one.rooms[n], i))));
  const short = (one) => Math.max(0, ...one.list.map(([i, j]) => OVER - (height[i] + lift[i] - height[j] - lift[j])));
  for (let n = 0; n < 160; n += 1) {
    let worst = 0;
    all.forEach((one, k) => {
      const want = short(one);
      if (want < 0.01) return;
      worst = Math.max(worst, want);
      for (let i = 0; i < count; i += 1) lift[i] += (want / 2) * (shapes[k][0][i] - shapes[k][1][i]);
    });
    if (worst < 0.05) break;
  }
  let steepest = 0;
  for (let i = 0; i < count; i += 1) steepest = Math.max(steepest, Math.abs(height[round(i + 1)] + lift[round(i + 1)] - height[i] - lift[i]) / SEG * (Math.abs(lift[i]) > 0.05 ? 1 : 0));
  if (all.some((one) => short(one) > 0.5) || steepest > STEEPEST) return { lift: new Float32Array(count), over, under, near, tangled: true };
  for (const { list } of all) for (const [i, j] of list) over[i] = over[round(i - 1)] = under[j] = under[round(j - 1)] = 1; // either side of the reading, so it's the same both ways
  return { lift, over, under, near, tangled: false };
}
