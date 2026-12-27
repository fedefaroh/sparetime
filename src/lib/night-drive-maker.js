// The Road Maker: a road made from pieces that join on to each other, which can go anywhere as long as it comes home.
// A piece is so many metres long, turns so many degrees and climbs so much, and has something on each side of it: the
// same as the valley's own roads, so one of those can be copied and changed. No React.
import { SEG, build, findRoad, isMade, keepRoad, writtenAs } from "./night-drive-roads.js";
import { SURFACES } from "./night-drive-laid.js";
import { THINGS, fitsHere, thingOf } from "./night-drive-things.js";

export const [MOST_ROADS, MOST_PIECES, MOST_THINGS, MOST_HERE] = [12, 60, 80, 10];
export const [LONGEST_ROAD_NAME, LONGEST_PLACE_NAME] = [24, 28];
export const [SHORTEST, LONGEST] = [800, 9000]; // metres round
export const [LEAST_LONG, MOST_LONG, MOST_TURN] = [20, 600, 270];
const [TIGHTEST, STEEPEST] = [15, 0.2]; // metres, a bend's radius; and metres up for each metre on
const EASE = 0.28; // the share of a bend spent winding in, as in the roads
const [NEAR_ENOUGH, SQUARE_ENOUGH] = [12, 4]; // metres and degrees the ends can be out and still be drawn together
const MOST_TILT = 0.03;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const RAD = Math.PI / 180;
const tidy = (value, places = 2) => Math.round(value * 10 ** places) / 10 ** places || 0;

/** What's beside a piece: [name, the kinds it comes in or null]. */
export const SIDES = Object.freeze({
  open: ["Open country"], moor: ["Moor"], wall: ["Stone walls"], houses: ["Houses"],
  wood: ["A wood", { mixed: "All sorts", birch: "Birches", pines: "Pines", oaks: "Oaks", firs: "Firs", dark: "The dark kind" }],
  street: ["A street", { market: "Shops", square: "A square", old: "Old and narrow", brick: "Brick", cottage: "Cottages", terrace: "A terrace", arcade: "An arcade", station: "A station", mill: "A mill" }],
  field: ["The airfield", { runway: "A runway", taxiway: "A taxiway", grass: "Grass and tyres", tower: "The tower", hangars: "The hangars", barrels: "Barrels" }],
  bridge: ["A bridge"],
});
export const LIES = Object.freeze({ level: "Level", turf: "A grass bank", rock: "A rock face", drop: "A drop", sea: "The sea" });
const LIE = { level: "0", turf: "+", rock: "+", drop: "-", sea: "~" };
export const LAMPS = Object.freeze({ usual: "Where they’re needed", some: "Here and there", all: "All along it", none: "None" });
export const kindsOf = (side) => SIDES[side]?.[1] ?? null;
const firstKind = (side) => { const kinds = kindsOf(side); return kinds ? Object.keys(kinds)[0] : null; };
// The fronts of each kind of street, left and right: what they're built of and how far back they stand.
const LINE = 7.5;
const FRONTS = { square: [["grand", 25], ["grand", LINE]], station: [["brick", LINE], ["station", 17]], mill: [["mill", LINE], ["cottage", LINE]] };
const frontsOf = (kind) => FRONTS[kind] ?? [[kind, LINE], [kind, LINE]];
/** What the land each side can be. A street and an airfield are level; a bridge is over something. */
export const liesFor = (side) => (side === "street" || side === "field" || side === "houses" ? ["level"] : side === "bridge" ? ["drop", "sea"] : side === "wood" ? ["level", "turf", "rock", "drop"] : Object.keys(LIES));

const PLAIN = Object.freeze({ long: 160, turn: 0, climb: 0, side: "open", kind: null, left: "level", right: "level", laid: "tar", lamps: "usual", name: "" });
/** The least a bend this sharp, or a climb this high, can be fitted into. */
const leastLong = (turn, climb) => Math.max(LEAST_LONG, (Math.abs(turn) * RAD * TIGHTEST) / (1 - EASE), (Math.abs(climb) * 1.5) / STEEPEST);
const oneOf = (table, id, usual) => (typeof id === "string" && Object.hasOwn(table, id) ? id : usual);
const numberOf = (value, usual) => (typeof value === "number" && Number.isFinite(value) ? value : usual);
export const tidyWords = (words, most) => String(words ?? "").replace(/\s+/g, " ").trim().slice(0, most).trim();

/** A piece with anything impossible about it put right. */
export function parsePiece(saved, id) {
  const side = oneOf(SIDES, saved?.side, "open");
  const kinds = kindsOf(side);
  const lies = liesFor(side);
  const lie = (value) => (lies.includes(value) ? value : lies[0]);
  const fine = saved?.join === true ? 4 : 2; // what brings it home has to be exact
  const turn = tidy(clamp(numberOf(saved?.turn, 0), -MOST_TURN, MOST_TURN), fine);
  const most = (MOST_LONG * STEEPEST) / 1.5;
  const climb = tidy(clamp(numberOf(saved?.climb, 0), -most, most), fine);
  const long = tidy(clamp(numberOf(saved?.long, PLAIN.long), leastLong(turn, climb), MOST_LONG), fine);
  const piece = {
    id, long, turn, climb, side, kind: kinds ? oneOf(kinds, saved?.kind, firstKind(side)) : null, left: lie(saved?.left), right: lie(saved?.right),
    laid: oneOf(SURFACES, saved?.laid, "tar"), lamps: oneOf(LAMPS, saved?.lamps, "usual"), name: typeof saved?.name === "string" ? tidyWords(saved.name, LONGEST_PLACE_NAME) : "",
  };
  const things = (Array.isArray(saved?.things) ? saved.things : []).flatMap((one) => {
    const thing = thingOf(one?.kind);
    if (!thing || !Number.isFinite(one.at) || !Number.isFinite(one.out)) return [];
    const right = one.out > 0;
    const far = clamp(Math.abs(one.out), thing.near, thing.far);
    return [{ kind: one.kind, at: tidy(clamp(one.at, 0, long), 1), out: tidy(right ? far : -far), name: typeof one.name === "string" ? tidyWords(one.name, LONGEST_PLACE_NAME) : "" }];
  });
  return { ...piece, things: things.slice(0, MOST_HERE), ...(saved?.join === true ? { join: true } : {}) };
}
/** A road's plan: { pieces, pull }. `pull` is for a copy of one of the valley's roads, whose ends were always drawn together by so many metres, [east, north]. */
export function parsePlan(saved) {
  const seen = new Set();
  let most = Math.max(0, ...(Array.isArray(saved?.pieces) ? saved.pieces : []).map((one) => (Number.isSafeInteger(one?.id) && one.id > 0 && one.id < 1e6 ? one.id : 0)));
  let [room, once] = [MOST_THINGS, new Set()];
  const pieces = (Array.isArray(saved?.pieces) ? saved.pieces : []).filter((one) => one && typeof one === "object").slice(0, MOST_PIECES).map((one) => {
    const id = Number.isSafeInteger(one.id) && one.id > 0 && one.id < 1e6 && !seen.has(one.id) ? one.id : (most += 1);
    seen.add(id);
    const piece = parsePiece(one, id);
    // There's only one of some things, and only so many of them all.
    piece.things = piece.things.filter(({ kind }) => {
      if (thingOf(kind).one && once.has(kind)) return false;
      once.add(kind);
      return (room -= 1) >= 0;
    });
    return piece;
  });
  const pull = Array.isArray(saved?.pull) && saved.pull.length === 2 && saved.pull.every((part) => Number.isFinite(part) && Math.abs(part) < 5000) ? saved.pull.map((part) => tidy(part)) : null;
  return { pieces: pieces.length ? pieces : [parsePiece({}, 1)], ...(pull ? { pull } : {}) };
}
/** The same plan with only what isn't usual about each piece, which is what's saved. */
export function packPlan({ pieces, pull }) {
  return {
    pieces: pieces.map(({ things, ...piece }) => ({
      ...Object.fromEntries(Object.entries(piece).filter(([part, value]) => !Object.is(PLAIN[part], value) || part === "long")),
      ...(things.length ? { things: things.map(({ name, ...one }) => (name ? { ...one, name } : one)) } : {}),
    })),
    ...(pull ? { pull } : {}),
  };
}
export const samePlan = (one, other) => one === other || JSON.stringify(packPlan(one)) === JSON.stringify(packPlan(other));

// Where it goes.

/** How much of a bend is done, from 0 to 1, a share `t` of the way along it. */
const turnedBy = (t) => (t < EASE ? (t * t) / (2 * EASE) : t > 1 - EASE ? 1 - EASE - (1 - t) ** 2 / (2 * EASE) : t - EASE / 2) / (1 - EASE);
const STEPS = 32;
/** How far apart the ends of a bend are, for each metre of it. A bend is the same from both ends, so the line between them points half way round. */
function straightness(turn) {
  let sum = 0;
  for (let i = 0; i < STEPS; i += 1) sum += Math.cos((turnedBy((i + 0.5) / STEPS) - 0.5) * turn * RAD);
  return sum / STEPS;
}
const TABLE = Float32Array.from({ length: MOST_TURN + 2 }, (_, turn) => straightness(turn));
const reachOf = (turn) => { const at = Math.min(MOST_TURN, Math.abs(turn)); const low = Math.floor(at); return TABLE[low] + (TABLE[low + 1] - TABLE[low]) * (at - low); };
/** Where you are after a piece, from `{ x, z, facing }` with `facing` in degrees. */
const after = ({ x, z, facing }, turn, long) => {
  const [chord, way] = [long * reachOf(turn), (facing + turn / 2) * RAD];
  return { x: x + Math.sin(way) * chord, z: z + Math.cos(way) * chord, facing: facing + turn };
};
const HOME = { x: 0, z: 0, facing: 0 };
/** Where each piece begins and where the last one ends: [{ x, z, facing, at, up }], one more than there are pieces. */
export function endsOf({ pieces }) {
  const ends = [{ ...HOME, at: 0, up: 0 }];
  for (const { long, turn, climb } of pieces) {
    const last = ends.at(-1);
    ends.push({ ...after(last, turn, long), at: last.at + long, up: last.up + climb });
  }
  return ends;
}
/** How far it is from coming home: { long, gap, askew, up, x, z, turns }. `turns` is how many times round it goes. */
export function homeward(plan) {
  const last = endsOf(plan).at(-1);
  const [px, pz] = plan.pull ?? [0, 0];
  const turns = Math.round(last.facing / 360);
  return { long: last.at, x: last.x - px, z: last.z - pz, gap: Math.hypot(last.x - px, last.z - pz), askew: Math.abs(last.facing - turns * 360), up: last.up, turns };
}
/** The road from above, every few metres: [{ x, z, up, piece }], drawn together at the ends as much as it will be, and `ends` where each piece begins. */
export function traceOf(plan) {
  const ends = endsOf(plan);
  const { gap, askew, long, up } = homeward(plan);
  const last = ends.at(-1);
  const meets = gap <= NEAR_ENOUGH && askew <= SQUARE_ENOUGH;
  const [px, pz] = meets ? [last.x, last.z] : plan.pull ?? [0, 0];
  const tilt = Math.abs(up) / long <= MOST_TILT ? up / long : 0;
  const drawn = ({ x, z, at, up: high }) => ({ x: x - (px * at) / long, z: z - (pz * at) / long, at, up: high - tilt * at });
  const points = plan.pieces.flatMap((piece, i) => {
    const from = ends[i];
    const count = Math.max(2, Math.ceil(piece.long / 8));
    let [x, z] = [from.x, from.z];
    return Array.from({ length: count }, (_, k) => {
      const here = { ...drawn({ x, z, at: from.at + (piece.long * k) / count, up: from.up + piece.climb * (k / count) ** 2 * (3 - (2 * k) / count) }), piece: i };
      const way = (from.facing + piece.turn * turnedBy((k + 0.5) / count)) * RAD;
      x += (Math.sin(way) * piece.long) / count;
      z += (Math.cos(way) * piece.long) / count;
      return here;
    });
  });
  points.push({ ...drawn(last), piece: plan.pieces.length - 1 });
  return { points, ends: ends.map((end) => ({ ...drawn(end), facing: end.facing })), meets, pulled: [px, pz], long };
}
/** Where the road comes across itself: the pieces, [[one, other]], each pair once. */
export function crossingsOf(plan) {
  const { points, long } = traceOf(plan);
  const thin = points.filter((_, i) => i % 2 === 0);
  const pairs = new Map();
  for (let i = 0; i < thin.length; i += 1) for (let j = i + 1; j < thin.length; j += 1) {
    const apart = thin[j].at - thin[i].at;
    if (apart < 90 || long - apart < 90 || Math.abs(thin[i].x - thin[j].x) > 13 || Math.abs(thin[i].z - thin[j].z) > 13) continue;
    if (Math.hypot(thin[i].x - thin[j].x, thin[i].z - thin[j].z) < 13) pairs.set(`${thin[i].piece}/${thin[j].piece}`, [thin[i].piece, thin[j].piece]);
  }
  return [...pairs.values()];
}

// Changing it.

const nextId = ({ pieces }) => Math.max(0, ...pieces.map(({ id }) => id)) + 1;
const own = ({ pieces }) => pieces.filter(({ join }) => !join);
/** The parts of a piece that go with the land and not with the bend. */
const looksOf = ({ side, kind, left, right, laid, lamps }) => (side === "bridge" ? { side: "open", left: "level", right: "level", laid, lamps } : { side, kind, left, right, laid, lamps });

/** What brings the road home: a bend, a straight and a bend, as short as they can be without crossing what's there. [{ long, turn }] or null. */
function wayHome(plan) {
  const ends = endsOf(plan);
  const from = ends.at(-1);
  const [px, pz] = plan.pull ?? [0, 0];
  const { points } = traceOf({ pieces: plan.pieces });
  const there = points.filter((_, i) => i % 3 === 0);
  let best = null;
  const round = Math.round(from.facing / 360);
  for (const radius of [70, 45, 30, 110, 20]) for (const turns of [round - 1, round, round + 1]) {
    const total = turns * 360 - from.facing;
    const longFor = (turn) => Math.max(LEAST_LONG, (Math.abs(turn) * RAD * radius) / (1 - EASE));
    /** With a first bend of this much, how far to one side of the straight the last bend begins, and how long the straight is. */
    const tried = (turn) => {
      const one = after(from, turn, longFor(turn));
      const rest = total - turn;
      const chord = after({ x: 0, z: 0, facing: one.facing }, rest, longFor(rest));
      const [dx, dz] = [px - chord.x - one.x, pz - chord.z - one.z];
      const way = one.facing * RAD;
      return { aside: dx * Math.cos(way) - dz * Math.sin(way), on: dx * Math.sin(way) + dz * Math.cos(way), rest };
    };
    const [least, most] = [Math.max(-MOST_TURN, total - MOST_TURN), Math.min(MOST_TURN, total + MOST_TURN)];
    let before = null;
    for (let turn = least; turn <= most; turn += 6) {
      const now = { turn, ...tried(turn) };
      if (before && Math.sign(now.aside) !== Math.sign(before.aside) && (now.on > 0 || before.on > 0)) {
        let [low, high] = [before.turn, turn];
        for (let i = 0; i < 26; i += 1) {
          const half = (low + high) / 2;
          if (Math.sign(tried(half).aside) === Math.sign(before.aside)) low = half;
          else high = half;
        }
        const found = tried(low);
        const straight = found.on;
        if (Math.abs(found.aside) < 1 && (Math.abs(straight) < 2 || straight >= LEAST_LONG)) {
          const all = [{ turn: low, long: longFor(low) }, { turn: 0, long: straight }, { turn: found.rest, long: longFor(found.rest) }];
          // A very long way home is two or three straights.
          const pieces = all.flatMap(({ turn: by, long }) => {
            const parts = by ? 1 : Math.ceil(long / MOST_LONG);
            return long < 2 ? [] : Array.from({ length: parts }, () => ({ turn: by, long: long / parts }));
          });
          const length = pieces.reduce((sum, { long }) => sum + long, 0);
          const cost = length + (Math.abs(low) + Math.abs(found.rest)) * 1.2 + (Math.abs(turns) === 1 ? 0 : 500);
          if (pieces.every(({ long }) => long <= MOST_LONG) && (!best || cost < best.cost)) {
            // Crossing what's already there costs a good deal, so it goes round if it can.
            const path = [];
            let here = from;
            for (const { turn: by, long } of pieces) {
              const steps = Math.ceil(long / 16);
              let [x, z] = [here.x, here.z];
              for (let k = 0; k < steps; k += 1) {
                const way = (here.facing + by * turnedBy((k + 0.5) / steps)) * RAD;
                x += (Math.sin(way) * long) / steps;
                z += (Math.cos(way) * long) / steps;
                path.push([x, z]);
              }
              here = after(here, by, long);
            }
            const hits = path.reduce((sum, [x, z], i) => sum + (there.some((point) => (point.at > 60 || i < path.length - 4) && (from.at - point.at > 60 || i > 4) && Math.abs(point.x - x) < 20 && Math.abs(point.z - z) < 20) ? 1 : 0), 0);
            const dear = cost + hits * 260;
            if (!best || dear < best.cost) best = { cost: dear, pieces };
          }
        }
      }
      before = now;
    }
  }
  return best?.pieces ?? null;
}
/** Brings the ends together with up to three new pieces, in place of the ones that did it last time. The same plan if it can't. */
export function joinUp(plan) {
  const pieces = own(plan);
  if (!pieces.length) return plan;
  const base = { ...plan, pieces };
  const { gap, askew } = homeward(base);
  if (gap <= NEAR_ENOUGH && askew <= SQUARE_ENOUGH) return base;
  const way = wayHome(base);
  if (!way || pieces.length + way.length > MOST_PIECES) return plan;
  const before = plan.pieces.filter(({ join }) => join);
  const looks = looksOf(pieces.at(-1));
  let id = nextId(plan);
  // They take whatever climb is left, as gently as they can.
  const [left, room] = [-homeward(base).up, way.reduce((sum, { long }) => sum + long, 0)];
  const share = clamp(left / room, -0.1, 0.1);
  return { ...plan, pieces: [...pieces, ...way.map(({ turn, long }, i) => {
    const kept = before[i];
    return parsePiece({ ...looks, ...kept, turn, long, climb: long * share, join: true, things: (kept?.things ?? []).map((one) => ({ ...one, at: (one.at / kept.long) * long })) }, kept?.id ?? id++);
  })] };
}
/** After a change: a road that was joined up is joined up again. */
const settle = (plan) => (plan.pieces.some(({ join }) => join) ? joinUp(plan) : plan);

/** Pieces to add, as you'd say them: [id, name, pieces]. */
export const ADD = Object.freeze([
  ["straight", "Straight", [{ long: 160 }]], ["left", "Bend left", [{ long: 130, turn: -60 }]], ["right", "Bend right", [{ long: 130, turn: 60 }]],
  ["hairpin-left", "Hairpin left", [{ long: 90, turn: -160 }]], ["hairpin-right", "Hairpin right", [{ long: 90, turn: 160 }]], ["wiggle", "A wiggle", [{ long: 80, turn: -40 }, { long: 80, turn: 40 }]],
  ["up", "A climb", [{ long: 180, climb: 14 }]], ["down", "A way down", [{ long: 180, climb: -14 }]], ["rise", "Over a rise", [{ long: 90, climb: 7 }, { long: 90, climb: -7 }]],
  ["bridge", "A bridge", [{ long: 90, side: "bridge", left: "drop", right: "drop" }]],
]);
/** Adds something after a piece (at the end of your own pieces if that's one of the ones bringing it home). Returns [plan, the new piece's id or null]. */
export function addAfter(plan, id, what) {
  const fresh = ADD.find(([each]) => each === what)?.[2] ?? [];
  const pieces = own(plan);
  const place = pieces.findIndex((piece) => piece.id === id);
  const at = place < 0 ? pieces.length - 1 : place;
  if (!fresh.length || plan.pieces.length + fresh.length > MOST_PIECES) return [plan, null];
  const looks = looksOf(plan.pieces.find((piece) => piece.id === id) ?? pieces[at]);
  const first = nextId(plan);
  const made = fresh.map((one, i) => parsePiece({ ...looks, ...one }, first + i));
  return [settle({ ...plan, pieces: [...pieces.slice(0, at + 1), ...made, ...pieces.slice(at + 1), ...plan.pieces.filter(({ join }) => join)] }), made.at(-1).id];
}
/** Another just like it, straight after, but with nothing standing beside it. */
export function copyPiece(plan, id) {
  const pieces = own(plan);
  const place = pieces.findIndex((piece) => piece.id === id);
  if (place < 0 || plan.pieces.length >= MOST_PIECES) return [plan, null];
  const made = { ...pieces[place], id: nextId(plan), things: [], name: "" };
  return [settle({ ...plan, pieces: [...pieces.slice(0, place + 1), made, ...pieces.slice(place + 1), ...plan.pieces.filter(({ join }) => join)] }), made.id];
}
export function takeOut(plan, id) {
  if (own(plan).length < 2) return plan;
  const gone = plan.pieces.find((piece) => piece.id === id);
  // Taking out part of the way home leaves the ends apart.
  const pieces = plan.pieces.filter((piece) => piece.id !== id && !(gone?.join && piece.join));
  return settle({ ...plan, pieces });
}
export function movePiece(plan, id, by) {
  const pieces = [...own(plan)];
  const place = pieces.findIndex((piece) => piece.id === id);
  if (place < 0 || !pieces[place + by]) return plan;
  [pieces[place], pieces[place + by]] = [pieces[place + by], pieces[place]];
  return settle({ ...plan, pieces: [...pieces, ...plan.pieces.filter(({ join }) => join)] });
}
/** Changes a piece. A sharper bend or a steeper climb makes room for itself; a shorter piece stops where they'd no longer fit. */
export function reshape(plan, id, part) {
  const before = plan.pieces.find((piece) => piece.id === id);
  if (!before) return plan;
  const shaped = ["long", "turn", "climb"].some((each) => each in part && part[each] !== before[each]);
  const next = { ...before, ...part };
  if ("side" in part && part.side !== before.side) next.kind = part.kind ?? firstKind(part.side);
  const piece = parsePiece(next, id);
  // What stands beside it keeps its place along it, unless it can't be there any more.
  piece.things = piece.things.map((one, i) => ({ ...one, at: tidy((next.things[i]?.at ?? one.at) * (part.things ? 1 : piece.long / before.long), 1) }))
    .filter((one) => fitsHere(thingOf(one.kind), piece, one.out > 0 ? 1 : 0));
  // One of the pieces bringing it home becomes yours once you've bent it yourself, and so do the ones with it.
  const pieces = plan.pieces.map((one) => (one.id === id ? piece : one)).map(({ join, ...one }) => (join && !(shaped && before.join) ? { ...one, join } : one));
  return shaped && !before.join ? settle({ ...plan, pieces }) : { ...plan, pieces };
}
/** Bends a piece so it ends at a place on the map: { turn, long }, whatever it takes. */
export function bendTo(plan, id, x, z) {
  const i = plan.pieces.findIndex((piece) => piece.id === id);
  const { ends, pulled: [px, pz], long: all } = traceOf(plan);
  const from = endsOf(plan)[i];
  const [dx, dz] = [x + (px * ends[i + 1].at) / all - from.x, z + (pz * ends[i + 1].at) / all - from.z];
  const bearing = ((Math.atan2(dx, dz) / RAD - from.facing + 180) % 360 + 360) % 360 - 180;
  const turn = Math.abs(bearing) < 1.5 ? 0 : Math.round(clamp(bearing * 2, -MOST_TURN, MOST_TURN));
  return { turn, long: Math.round(clamp(Math.hypot(dx, dz) / Math.max(0.12, reachOf(turn)), leastLong(turn, plan.pieces[i].climb), MOST_LONG)) };
}
/** Takes the same from every climb until it ends as high as it began. */
export function levelOut(plan) {
  const { up, long } = homeward(plan);
  return { ...plan, pieces: plan.pieces.map((piece) => {
    const most = (piece.long * STEEPEST) / 1.5;
    return { ...piece, climb: tidy(clamp(piece.climb - (up * piece.long) / long, -most, most)) };
  }) };
}
/** Puts something beside a piece, half way along it or as near as there's room, on the side it fits. Returns the same plan if it won't go. */
export function putThing(plan, id, kind) {
  const [piece, thing] = [plan.pieces.find((one) => one.id === id), thingOf(kind)];
  const all = plan.pieces.flatMap(({ things }) => things);
  if (!piece || !thing || piece.things.length >= MOST_HERE || all.length >= MOST_THINGS || (thing.one && all.some((one) => one.kind === kind))) return plan;
  const sides = [1, 0].filter((side) => fitsHere(thing, piece, side));
  if (!sides.length) return plan;
  // The emptier side first, and clear of what's there.
  const on = (side) => piece.things.filter(({ out }) => (out > 0 ? 1 : 0) === side);
  const side = sides.sort((a, b) => on(a).length - on(b).length)[0];
  const taken = on(side).map(({ at }) => at / piece.long);
  const share = [0.5, 0.75, 0.25, 0.9, 0.1, 0.62, 0.38].find((place) => taken.every((at) => Math.abs(at - place) > 0.08)) ?? 0.5;
  return { ...plan, pieces: plan.pieces.map((one) => (one.id === id ? { ...one, things: [...one.things, { kind, at: tidy(share * one.long, 1), out: side ? thing.out : -thing.out, name: "" }] } : one)) };
}
export const thingsFor = (piece) => THINGS.filter((thing) => fitsHere(thing, piece, 0) || fitsHere(thing, piece, 1));

/** What's in the way of driving it: [{ id, text }], and nothing if you can. `id` is "short", "long", "apart", "askew" or "climb". */
export function problemsOf(plan) {
  const { long, gap, askew, up } = homeward(plan);
  const metres = (value) => `${Math.round(value)} metres`;
  return [
    ...(gap > NEAR_ENOUGH ? [{ id: "apart", text: `The ends are ${metres(gap)} apart.` }] : askew > SQUARE_ENOUGH ? [{ id: "askew", text: "The ends meet, but not in a line." }] : []),
    ...(long < SHORTEST ? [{ id: "short", text: `It’s ${metres(long)} round, and needs to be ${SHORTEST}.` }] : long > LONGEST ? [{ id: "long", text: `It’s ${(long / 1609.3).toFixed(1)} miles round, and ${(LONGEST / 1609.3).toFixed(1)} is the most.` }] : []),
    ...(Math.abs(up) / long > MOST_TILT ? [{ id: "climb", text: `It ends ${metres(Math.abs(up))} ${up > 0 ? "higher" : "lower"} than it began.` }] : []),
  ];
}
export const canDrive = (plan) => problemsOf(plan).length === 0;

// The names along it, and what there is to say about it.
const KIND_NAMES = { mixed: "The wood", birch: "The birches", pines: "The pines", oaks: "The oaks", firs: "The firs", dark: "The dark wood", market: "The shops", square: "The square", old: "The old street", brick: "The brick street", cottage: "The cottages", terrace: "The terrace", arcade: "The arcade", station: "The station", mill: "The mill", runway: "The runway", taxiway: "The taxiway", grass: "The rough grass", tower: "The tower", hangars: "The hangars", barrels: "The barrels" };
const ORDER = ["second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth"];
/** What you'd call a piece if you hadn't named it. */
function usualName({ side, kind, left, right, turn, long, climb }) {
  const sea = left === "sea" || right === "sea";
  if (side === "bridge") return sea ? "The causeway" : "The bridge";
  if (side === "street" || side === "field") return KIND_NAMES[kind];
  if (Math.abs(turn) >= 120 && long < 200) return "The hairpin";
  if (side === "houses") return "The houses";
  if (climb / long > 0.05) return "The climb";
  if (climb / long < -0.05) return "The way down";
  if (sea) return "The sea wall";
  return side === "wood" ? KIND_NAMES[kind] : side === "moor" ? "The moor" : side === "wall" ? "The stone walls" : left === "drop" || right === "drop" ? "The edge" : "The open road";
}
/** Every piece's name, yours or the usual one, with the second of a kind called that. */
export function namesOf({ pieces }) {
  const count = new Map();
  let before = null;
  return pieces.map((piece) => {
    const base = piece.name || usualName(piece);
    if (base !== before?.base || piece.name) {
      const nth = piece.name ? 0 : count.get(base) ?? 0;
      if (!piece.name) count.set(base, nth + 1);
      before = { base, name: nth ? `${base.replace(/^The /, `The ${ORDER[Math.min(nth, ORDER.length) - 1]} `)}` : base };
    }
    return before.name;
  });
}
const listed = (all) => (all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`);
/** A short line about it: "By the sea, with 2 hairpins". */
export function aboutPlan({ pieces }) {
  const has = (test) => pieces.some(test);
  const far = (test) => pieces.reduce((sum, piece) => sum + (test(piece) ? piece.long : 0), 0);
  const pins = pieces.filter(({ turn, long }) => Math.abs(turn) >= 120 && long < 200).length;
  const where = [["by the sea", far(({ left, right, side }) => side !== "bridge" && (left === "sea" || right === "sea"))], ["through the trees", far(({ side }) => side === "wood")], ["over the moor", far(({ side }) => side === "moor")], ["through the streets", far(({ side }) => side === "street")], ["round the airfield", far(({ side }) => side === "field")]]
    .filter(([, metres]) => metres > 150).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([words]) => words);
  const loose = ["gravel", "dirt", "cobbles"].filter((id) => far(({ laid }) => laid === id) > 150).map((id) => SURFACES[id].name.toLowerCase());
  const also = [pins && `${pins === 1 ? "a hairpin" : `${pins} hairpins`}`, has(({ side }) => side === "bridge") && "a bridge", loose.length && `some ${listed(loose)}`].filter(Boolean);
  const words = `${where.length ? listed(where) : "across open country"}${also.length ? `, with ${listed(also)}` : ""}`;
  return words[0].toUpperCase() + words.slice(1);
}

// Making it into a road the engine drives.

/** A short name for exactly this road, so one that's changed is another road. */
function markOf(words) {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < words.length; i += 1) {
    a = Math.imul(a ^ words.charCodeAt(i), 2654435761);
    b = Math.imul(b ^ words.charCodeAt(i), 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const marks = new WeakMap();
/** The road a plan makes, kept where findRoad finds it by its id. One that doesn't meet yet can be looked at but not driven. */
export function roadOf({ name, plan }) {
  let known = marks.get(plan);
  if (!known || known.name !== name) {
    known = { name, id: `own-${markOf(JSON.stringify([name, packPlan(plan)]))}` };
    marks.set(plan, known);
  }
  const { id } = known;
  const kept = findRoad(id);
  return kept.id === id ? kept : keepRoad(make(id, name, plan));
}
function make(id, name, plan) {
  const { pieces } = plan;
  const { long, turns, up, gap, askew } = homeward(plan);
  const loose = gap > NEAR_ENOUGH || askew > SQUARE_ENOUGH;
  const count = Math.round(long / SEG);
  // Which piece each reading is in.
  const of = [];
  let from = 0;
  pieces.forEach((piece, i) => {
    from += piece.long;
    while (of.length < count && of.length * SEG < from) of.push(i);
  });
  while (of.length < count) of.push(pieces.length - 1);
  const each = (read) => of.map((i) => read(pieces[i]));
  const list = (read) => Uint8Array.from(each(read));
  const places = [];
  const [falls, crossings, called] = [[], [], []];
  let [lake, at] = [null, 0];
  for (const piece of pieces) {
    for (const { kind, at: on, out, name: words } of piece.things) {
      const metres = clamp(at + on, 0, count * SEG - 1);
      if (kind === "waterfall") falls.push(metres);
      else if (kind === "crossing") crossings.push(metres);
      else if (kind === "lake") lake = [metres, out, 330, 250];
      else places.push([kind, metres, out]);
      if (words) called.push([metres, words]);
    }
    at += piece.long;
  }
  // What each part is called: its piece's name, and something you've named says so as you come to it.
  const usual = namesOf(plan);
  const labels = of.map((i) => usual[i]);
  for (const [metres, words] of called) for (let i = Math.floor((metres - 56) / SEG); i < (metres + 12) / SEG; i += 1) if (i >= 0 && i < count) labels[i] = words;
  const names = labels.flatMap((words, i) => (i && labels[i - 1] === words ? [] : [[i * SEG, words]]));
  const beside = each(({ side }) => (side === "moor" ? "open" : side));
  const canal = Uint8Array.from(of, (i) => {
    if (pieces[i].side !== "bridge") return 0;
    const next = (by) => { let k = i; do k = (k + by + pieces.length) % pieces.length; while (pieces[k].side === "bridge" && k !== i); return pieces[k].side === "street"; };
    return next(1) && next(-1) ? 1 : 0;
  });
  // The airfield, in whole readings, so it's the same land whichever way you come. Pieces of the same part are one part.
  const plots = of.reduce((all, i, n) => {
    const [{ side, kind }, last] = [pieces[i], all.at(-1)];
    if (side !== "field") return all;
    if (last?.ground === kind && last.to === n * SEG) last.to += SEG;
    else all.push({ from: n * SEG, to: (n + 1) * SEG, ground: kind });
    return all;
  }, []);
  const total = count * SEG;
  const starts = [0];
  for (const share of [0.25, 0.5, 0.75]) {
    // Where something begins, if that's near enough to a quarter of the way.
    const near = names.map(([metres]) => metres).filter((metres) => Math.abs(metres / total - share) < 0.1 && !starts.includes(metres)).sort((a, b) => Math.abs(a / total - share) - Math.abs(b / total - share))[0];
    starts.push(near ?? Math.floor((total * share) / SEG) * SEG);
  }
  // The villages down in the valley are where the road looks out over it.
  let begins = 0;
  const outlooks = pieces.flatMap(({ long: metres, left, right }) => {
    const middle = begins + metres / 2;
    begins += metres;
    return metres > 80 && (left === "drop" || right === "drop") ? [[Math.min(middle, total - SEG), left === "drop" ? -230 : 230, 280]] : [];
  });
  const valley = outlooks.filter((_, i) => i % Math.max(1, Math.ceil(outlooks.length / 3)) === 0).slice(0, 3);
  const views = [...places.filter(([kind]) => !["gate", "gatepost", "signpost", "lantern"].includes(kind)).map(([, metres, out]) => metres - 26 - Math.abs(out) * 0.7), ...names.slice(1).map(([metres]) => metres + 10)];
  const view = views.length ? (views.sort((a, b) => Math.abs(a / total - 0.3) - Math.abs(b / total - 0.3))[0] + total) % total : total * 0.2;
  return build(id, name, `${aboutPlan(plan)}.`, pieces.map(({ long: metres, turn, climb, side, left, right }) => [metres, turn, climb, side === "moor" ? "open" : side, LIE[left] + LIE[right]]), names, places, null, starts, 11, {
    made: true, kind: aboutPlan(plan), parts: null, loose, turns, tilt: Math.abs(up) / long <= MOST_TILT ? up / long : 0, view, valley, canal, plots: plots.length ? plots : null, crossings, falls,
    lit: each(({ lamps }) => lamps), laid: pieces.some(({ laid }) => laid !== "tar") ? each(({ laid }) => laid) : null, grown: { woods: each(({ side, kind }) => (side === "wood" ? kind : "mixed")), turf: list(({ left, right }) => (left === "rock" || right === "rock" ? 0 : 1)), bare: list(({ side }) => (side === "moor" ? 1 : 0)) },
    streets: beside.includes("street") ? each(({ side, kind }) => (side === "street" ? frontsOf(kind) : null)) : null, summit: places.some(([kind]) => kind === "mast"), poles: Math.max(...endsOf(plan).map((end) => end.up)) > 80, ...(lake ? { lake } : {}),
  });
}
export { isMade };

// Where to start from.

const TOWN_KINDS = { "The square": "square", "Market Street": "market", "The narrows": "old", "Station Road": "station", "The dog-leg": "market", "Mill Lane": "mill", "The arcade": "arcade", "Long Row": "terrace" };
/** A copy of one of the valley's six roads, to do what you like with. The road itself is never touched. */
export function copyOf(id) {
  const { stretches, names, places, more } = writtenAs(id);
  const called = (metres) => names.findLast(([at]) => at <= metres + 1)[1];
  let from = 0;
  const pieces = stretches.map(([long, turn, climb, beside, [left, right]]) => {
    const name = called(from + long / 2); // a name goes on until there's another, so every piece in a part has it
    const rock = more.valley && more.stony ? more.stony.includes(name) : !more.valley;
    const lie = { "+": rock ? "rock" : "turf", 0: "level", "-": "drop", "~": "sea" };
    const side = beside === "open" && more.open?.includes(name) ? "moor" : beside;
    const kind = side === "wood" ? more.trees?.[name] ?? "mixed" : side === "street" ? TOWN_KINDS[name] ?? "market" : side === "field" ? more.grounds[name] ?? "grass" : null;
    const here = [...places, ...(more.falls ?? []).map((at) => ["waterfall", at, 7]), ...(more.crossings ?? []).map((at) => ["crossing", at, 1]), ...(more.lake ? [["lake", more.lake[0], more.lake[1]]] : [])];
    const things = here.filter(([, at]) => at >= from && at < from + long).map(([what, at, out]) => ({ kind: what, at: at - from, out: what === "waterfall" && left === "+" ? -out : out }));
    from += long;
    return { long, turn, climb, side, kind, left: lie[left], right: lie[right], lamps: more.lamped ? "some" : "usual", name, things };
  });
  const plan = parsePlan({ pieces });
  const end = endsOf(plan).at(-1);
  return parsePlan({ ...plan, pull: [end.x, end.z] });
}
const start = (pieces) => joinUp(parsePlan({ pieces }));
/** Roads to begin with: [{ id, name, about, plan() }]. */
export const TEMPLATES = Object.freeze([
  { id: "blank", name: "One piece", about: "A straight, and the rest is up to you.", plan: () => parsePlan({ pieces: [{ long: 200 }] }) },
  { id: "loop", name: "A simple loop", about: "Easy to drive, and easy to change.", plan: () => start([
    { long: 260, side: "houses" }, { long: 200, turn: 90, side: "wall" }, { long: 180, climb: 6, side: "wall", left: "turf" }, { long: 200, turn: 90 }, { long: 240, right: "drop" }, { long: 90, side: "bridge", left: "drop", right: "drop" },
  ]) },
  { id: "sea", name: "Along the sea", about: "Out by the water and home through the pines.", plan: () => start([
    { long: 180, side: "houses" }, { long: 150, turn: 35, side: "wall", left: "rock", right: "sea", climb: 5 }, { long: 190, turn: -50, left: "rock", right: "sea", climb: 8, things: [{ kind: "rocks", at: 90, out: 42 }] }, { long: 150, turn: 80, left: "rock", right: "sea", things: [{ kind: "lighthouse", at: 100, out: 38 }] },
    { long: 110, side: "bridge", left: "sea", right: "sea" }, { long: 170, turn: 70, side: "wood", kind: "pines" }, { long: 260, side: "wood", kind: "pines", climb: -6 },
  ]) },
  { id: "hills", name: "Over the top", about: "Two hairpins up, across the moor, and a long way down.", plan: () => start([
    { long: 180, side: "wall", climb: 6 }, { long: 180, turn: 30, climb: 14, left: "turf", right: "drop" }, { long: 90, turn: 160, climb: 6, left: "rock", right: "drop" }, { long: 160, climb: 13, left: "rock", right: "drop" }, { long: 90, turn: -160, climb: 6, left: "drop", right: "rock" },
    { long: 240, turn: 20, side: "moor", climb: 10, things: [{ kind: "stone", at: 110, out: 11 }, { kind: "cairn", at: 170, out: -11 }] }, { long: 200, turn: 70, side: "moor" }, { long: 280, turn: 40, climb: -24, left: "turf", right: "drop" }, { long: 240, side: "wood", kind: "firs", climb: -18 },
  ]) },
  { id: "woods", name: "Under the trees", about: "Never straight for long, and gravel in the middle.", plan: () => start([
    { long: 130, side: "wood", kind: "birch" }, { long: 110, turn: 70, side: "wood", kind: "birch", climb: 4 }, { long: 100, turn: -60, side: "wood", kind: "oaks", climb: 4 }, { long: 130, turn: 50, side: "wood", kind: "oaks", laid: "gravel" }, { long: 160, side: "wood", kind: "pines", laid: "gravel", things: [{ kind: "cabin", at: 80, out: -14 }] },
    { long: 100, turn: 90, side: "wood", kind: "pines", laid: "gravel" }, { long: 90, side: "bridge", left: "drop", right: "drop" }, { long: 120, turn: -45, side: "wood", kind: "dark" }, { long: 130, turn: 80, side: "wood", kind: "dark" },
  ]) },
  { id: "town", name: "A small town", about: "Cobbles, corners and lit windows.", plan: () => start([
    { long: 140, side: "street", kind: "square", laid: "cobbles", things: [{ kind: "fountain", at: 80, out: -15 }] }, { long: 44, turn: 90, side: "street", kind: "market" }, { long: 150, side: "street", kind: "market" }, { long: 60, side: "bridge", left: "drop", right: "drop" }, { long: 120, side: "street", kind: "old", laid: "cobbles" }, { long: 44, turn: 90, side: "street", kind: "terrace" }, { long: 130, side: "street", kind: "terrace" },
  ]) },
]);
