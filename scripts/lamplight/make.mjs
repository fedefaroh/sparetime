// Makes Lamplight's thirty houses, once, into src/lib/lamplight-houses.js. The same seed always
// gives the same houses, so running it again changes nothing: node scripts/lamplight/make.mjs
// A house is kept only if it can be solved by reasoning alone, which also means it has one answer.
import { writeFileSync } from "node:fs";
import { seeded } from "../../src/lib/pixel-buffer.js";
import { openHouse, solve } from "../../src/lib/lamplight.js";

const PLACES = [
  { id: "cottages", name: "The cottages", line: "Small and quick, to get your eye in.", size: 6, walls: 0.25, ahead: [0, 0], houses: ["Fern Cottage", "The Gatehouse", "Low End", "The Potting Shed", "Number One", "Weaver’s"] },
  { id: "street", name: "Alder Street", line: "The shops, after closing.", size: 7, walls: 0.24, ahead: [0, 1], houses: ["The Bakery", "The Clock Shop", "The Post Office", "The Barber", "The Corner Café", "The Reading Room"] },
  { id: "farm", name: "Across the fields", line: "Bigger rooms, and longer beams.", size: 8, walls: 0.22, ahead: [1, 3], houses: ["The Dairy", "The Forge", "The Mill", "The Boathouse", "The Long Barn", "Orchard House"] },
  { id: "hill", name: "Up the hill", line: "Look one step ahead.", size: 9, walls: 0.21, ahead: [3, 7], houses: ["The School", "The Chapel", "The Surgery", "The Observatory", "The Old Library", "The Transmitter Hut"] },
  { id: "hotel", name: "The Valley Hotel", line: "Six floors, from the cellar up.", size: 10, walls: 0.2, ahead: [6, 14], houses: ["The Cellar", "The Lobby", "The First Floor", "The Second Floor", "The Third Floor", "The Attic"] },
];

function build(size, walls, luck) {
  const plan = Array(size * size).fill(".");
  // Walls match left and right, the way a house front does.
  const target = Math.round(size * size * walls);
  while (plan.filter((square) => square === "#").length < target) {
    const [x, y] = [Math.floor(luck() * size), Math.floor(luck() * size)];
    plan[y * size + x] = "#";
    plan[y * size + size - 1 - x] = "#";
  }
  const house = openHouse(plan.join(""));
  // Every room can be walked to, and none is shut in by itself.
  const reached = new Set([house.rooms[0]]);
  for (const at of reached) for (const next of [at - 1, at + 1, at - size, at + size]) if (plan[next] === "." && (Math.abs(next - at) === size || Math.floor(next / size) === Math.floor(at / size))) reached.add(next);
  if (reached.size !== house.rooms.length) return null;
  const lamps = new Set();
  const lit = new Set();
  while (lit.size < house.rooms.length) {
    const dark = house.rooms.filter((at) => !lit.has(at));
    const at = dark[Math.floor(luck() * dark.length)];
    lamps.add(at);
    for (const one of [at, ...house.sees[at]]) lit.add(one);
  }
  return plan.map((square, at) => {
    if (square === ".") return square;
    const near = [at - size, at + size, ...(at % size ? [at - 1] : []), ...((at + 1) % size ? [at + 1] : [])];
    return String(near.filter((one) => lamps.has(one)).length);
  });
}

/** Rubs out numbers for as long as it can still be reasoned out. */
function thin(plan, most, luck) {
  let kept = plan;
  const walls = plan.flatMap((square, at) => (square === "." ? [] : [at])).sort(() => luck() - 0.5);
  for (const at of walls) {
    const tried = kept.with(at, "#");
    const { solved, ahead } = solve(openHouse(tried.join("")));
    if (solved && ahead <= most) kept = tried;
  }
  return kept.join("");
}

const places = PLACES.map(({ size, walls, ahead: [least, most], houses, ...place }, index) => {
  const luck = seeded(700 + index * 31);
  const found = [];
  while (found.length < houses.length) {
    const plan = build(size, walls, luck);
    if (!plan) continue;
    const first = solve(openHouse(plan.join("")));
    if (!first.solved || first.ahead > most) continue;
    const thinned = thin(plan, most, luck);
    const { ahead } = solve(openHouse(thinned));
    const numbers = [...thinned].filter((square) => square >= "0" && square <= "4").length;
    if (ahead >= least && numbers >= 3 && !found.some((one) => one.plan === thinned)) found.push({ plan: thinned, ahead, numbers });
  }
  found.sort((a, b) => a.ahead - b.ahead || b.numbers - a.numbers); // gentler ones first
  console.log(place.id, found.map(({ ahead, numbers }) => `${ahead}/${numbers}`).join(" "));
  return { ...place, size, houses: houses.map((name, at) => ({ id: `${place.id}-${at + 1}`, name, plan: found[at].plan })) };
});

writeFileSync(new URL("../../src/lib/lamplight-houses.js", import.meta.url), `// Made by scripts/lamplight/make.mjs. Thirty houses in five places, each solved by reasoning alone.
export const PLACES = ${JSON.stringify(places, null, 2)};
export const HOUSES = PLACES.flatMap(({ id: place, houses }) => houses.map((house) => ({ ...house, place })));
export const findHouse = (id) => HOUSES.find((house) => house.id === id) ?? null;
`);
