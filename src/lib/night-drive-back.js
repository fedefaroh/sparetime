// A road driven the other way. Everything stays where it stands, so what was on your left is on your right,
// and the same trees, houses and hills go by in the other order. No React.

// What there is to say about each road from its other end.
const ABOUT = {
  hill: "Over the bridge and up the long way to the stones, then down through the wood and the two hairpins to the last houses.",
  town: "The same corners from the other side. Long Row first, and the square last.",
  coast: "Over the fields and through the pines, then the sea on your left all the way home.",
  forest: "Into the dark part first, then up through the bends, and out by the first trees.",
  airfield: "The barrels before the long runway, and the chicane when you’re nearly home.",
  mast: "Up through the trees and along the shelf to the red light, then down the four turns.",
  straight: "The same straight road, going the other way. It doesn’t end there either.",
};

/** The road the other way round, as `build` in the roads makes them. `from` is the one it came from. */
export function turnRound(road) {
  const { count, length } = road;
  const there = (metres) => (length - metres) % length;
  const flip = (list, change = (value) => value) => list && list.map((_, i) => change(list[(count - i) % count]));
  const swap = ([left, right]) => [flip(right), flip(left)];
  // What lies between one reading and the next is counted from its other end.
  const along = (list) => list && list.map((_, i) => list[count - 1 - i]);
  const landmarks = Object.fromEntries(Object.entries(road.landmarks).map(([i, all]) => [(count - i) % count, all.map(({ kind, out }) => ({ kind, out: -out }))]));
  return Object.freeze({
    ...road, id: `${road.id}-back`, back: true, from: road, about: ABOUT[road.id] ?? "The same road from its other end.",
    bend: flip(road.bend, (bend) => -bend), height: flip(road.height), heading: flip(road.heading, (heading) => heading + Math.PI),
    beside: along(road.beside), turf: along(road.turf), bare: along(road.bare), woods: along(road.woods), sea: [along(road.sea[1]), along(road.sea[0])],
    ...(road.made ? { laid: along(road.laid), canal: along(road.canal), over: along(road.over), under: along(road.under), near: road.near && swap(road.near), plots: road.plots?.map(({ from, to, ground }) => ({ from: length - to, to: length - from, ground })).reverse() } : {}),
    boards: flip(road.boards, (side) => -side), lamps: flip(road.lamps, (side) => (side ? 3 - side : 0)),
    lamplit: swap(road.lamplit), land: swap(road.land),
    landmarks, wide: swap(road.wide), grassy: swap(road.grassy), give: swap(road.give), solid: road.solid.map((thing) => ({ ...thing, at: there(thing.at), out: -thing.out })),
    names: road.names.map(([, name], i) => [length - (road.names[i + 1]?.[0] ?? length), name]).reverse(),
    starts: [0, ...road.starts.slice(1).map(there).reverse()], view: there(road.view),
    puddles: road.puddles.map((pool) => ({ ...pool, at: there(pool.at), across: -pool.across })),
    falls: road.falls?.map(there), crossings: road.crossings?.map(there),
    checks: null, parts: null, // the clock only ever goes the usual way
  });
}

/** Which reading and which side this is on the road as it was first planned, so what grows there is the same from either way. */
export const plannedAs = (road, i, side) => (road.back ? [(road.count - i) % road.count, -side] : [i, side]);
/** The same for the four metres from one reading to the next. */
export const stretchAs = (road, i) => (road.back ? road.count - 1 - i : i);
