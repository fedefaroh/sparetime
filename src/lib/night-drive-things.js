// What can stand beside a road from the Road Maker: everything there is in the valley, each with where it usually
// stands. No React.

// [kind, name, how far out it usually stands, the nearest, the furthest]. Metres from the middle of the road.
const list = (group, things, more = {}) => things.map(([kind, name, out, near = out, far = out]) => ({ kind, name, group, out, near, far, ...more }));
export const THINGS = Object.freeze([
  ...list("By the road", [
    ["phone", "A phone box", 8.3, 6.95, 11], ["shelter", "A bus shelter", 8.8, 8.4, 12], ["signpost", "A signpost", 8, 7.6, 10], ["gate", "A gate", 7.6], ["gatepost", "A gatepost", 7.6], ["lantern", "A lantern", 7.3, 7.2, 8], ["barrier", "A barrier", 7.8],
    ["bales", "Hay bales", 13, 10, 24], ["tractor", "A tractor", 12, 10, 24], ["van", "A van", 11, 10, 20], ["caravan", "A caravan", 12, 10, 24], ["logs", "A stack of logs", 10, 9, 18], ["tent", "A tent", 14, 10, 24],
  ]),
  ...list("Buildings", [
    ["farmhouse", "A farmhouse", 17, 15, 34], ["barn", "A barn", 19, 16, 36], ["cabin", "A cabin", 14, 12, 30], ["chapel", "A chapel", 17, 15, 34], ["watermill", "A watermill", 17, 15, 30], ["refuge", "A shelter of stones", 14, 12, 26],
    ["observatory", "An observatory", 21, 18, 40], ["clocktower", "A clock tower", 14, 13, 30], ["chimney", "A factory chimney", 17, 15, 40], ["fountain", "A fountain", 15, 12, 24], ["hide", "A bird hide", 11, 10, 20],
  ]),
  ...list("Stones and trees", [
    ["stone", "A standing stone", 11, 9, 28], ["slab", "A fallen stone", 11, 9.5, 24], ["lintel", "A stone doorway", 22, 14, 34], ["cairn", "A cairn", 11, 9.5, 24], ["boulder", "A boulder", 11, 10, 24], ["lookout", "A lookout", 9.4], ["stump", "A stump", 8.7, 8.4, 14], ["hollow", "A hollow tree", 12, 10, 20], ["mushrooms", "Mushrooms", 8.4, 8, 11],
  ]),
  ...list("Animals", [["deer", "A deer", 10, 8.6, 20], ["fox", "A fox", 8.7, 8, 14], ["hare", "A hare", 9.5, 8, 14], ["goat", "A goat", 10, 8.6, 20], ["sheep", "A sheep", 11, 9, 24], ["owl", "An owl on a post", 6.95]]),
  ...list("From the airfield", [
    ["biplane", "A biplane", 17, 14, 34], ["airliner", "An airliner", 22, 20, 44], ["bomber", "A bomber", 25, 22, 46], ["tail", "A tail", 18, 14, 34], ["engine", "An old engine", 14, 11, 26], ["bowser", "A fuel lorry", 15, 12, 28], ["hangar", "A hangar", 25, 24, 48], ["tower", "A control tower", 22, 18, 40],
    ["huts", "Tin huts", 40, 24, 50], ["radar", "A radar dish", 18, 15, 34], ["searchlight", "A searchlight", 14, 11, 28], ["tank", "A water tank", 17, 13, 30], ["sock", "A windsock", 13, 11, 28], ["lights", "Landing lights", 13, 10, 24], ["weather", "A weather station", 12, 10, 24],
  ]),
  ...list("The sea", [["boat", "A boat", 10.5, 10, 13], ["rocks", "Rocks", 42, 32, 60], ["stack", "A stack of rock", 72, 55, 90]], { sea: true }),
  ...list("Seen from far off", [["lighthouse", "A lighthouse", 38, 28, 60]], { one: true }),
  ...list("Seen from far off", [["mast", "The mast and its hill", 19, 16, 34]], { one: true, land: true }),
  // These belong to the land itself and not to its edge.
  ...list("Seen from far off", [["waterfall", "A waterfall", 7, 7, 7]], { needs: "rock" }),
  ...list("Seen from far off", [["lake", "A lake", 430, 330, 520]], { one: true, needs: "drop" }),
  ...list("From the airfield", [["crossing", "A runway across the road", 0]], { needs: "field", middle: true }),
]);
const known = new Map(THINGS.map((thing) => [thing.kind, thing]));
export const thingOf = (kind) => known.get(kind) ?? null;
/** Whether it can stand on this side (0 the left, 1 the right) of a piece of road. */
export function fitsHere({ sea, land, needs, middle }, piece, side) {
  const lie = side ? piece.right : piece.left;
  if (middle) return piece.side === "field";
  if (needs) return needs === "field" ? piece.side === "field" : needs === "rock" ? lie === "rock" : lie === needs;
  if (piece.side === "bridge") return false;
  return sea ? lie === "sea" : land ? lie !== "sea" : true;
}
export const THING_GROUPS = [...new Set(THINGS.map(({ group }) => group))];
