// Getting to a map: where you stand, where everybody you'd be up against stands in front of you, and where each of them is in the picture. No drawing in here.
import { OTHERS, somebody } from "./blackout-everybody.js";
import { createNight, stand, visit } from "./blackout-rules.js";
import { DEAD } from "./blackout-dead.js";
import { SIDES } from "./blackout-teams.js";

const { atan2, cos, max, PI, sin, tan } = Math;
const turn = (a) => atan2(sin(a), cos(a));
/** Where you stand on each map, and how far back from there on a phone held upright. */
const FROM = { street: { x: 0, z: -15.4 }, forest: { x: 0, z: -2.2 }, orchard: { x: 0, z: -77 }, hotel: { x: -0.1, z: -32.6 }, airfield: { x: 11, z: -54.6 }, mast: { x: 0, z: -2.6 } };
/** Where everybody stands, as [how far to the right, how far ahead], in the order they are in OTHERS, and in the order of SIDES in Teams. `across` is how wide the picture was for its height when they were stood there: a narrower one sees more up and down, so nobody's ever out of it. */
const PLANS = {
  wide: { fov: 41, pitch: -0.035, across: 1.97, eye: [1.66, 1.66], all: [[-4.05, 6.4], [-2.05, 6.3], [-0.1, 6.6], [1.9, 6.3], [3.9, 6.5], [-4.1, 8.6], [-1.5, 8.9], [1.15, 8.8], [3.75, 9], [6.1, 8.7]], teams: [[-3.9, 7.2], [-2.5, 6.2], [-0.3, 8.4], [-1.4, 7.4], [1.35, 7.8], [2.35, 6.2], [3.7, 7.1], [2.5, 9.8], [5.3, 8.6]] },
  tall: { fov: 50, pitch: -0.13, across: 0.752, eye: [1.66, 3.06], all: [[-1.35, 6.5], [0.1, 6.3], [1.55, 6.5], [-2.7, 8.8], [-0.8, 8.8], [1.05, 8.9], [2.55, 8.7], [-1.95, 11.4], [0.15, 11.7], [2.15, 11.4]], teams: [[-1.95, 7.9], [-0.85, 6.6], [-3.3, 10.6], [-0.45, 10.4], [0.75, 10.4], [1, 7], [2.1, 7.9], [2.25, 11], [3, 9.8]] },
};
const TEAM = SIDES.flat();
export const withYou = (n) => SIDES[0].includes(n);

/** Who's waiting in Dead Hours, as [which sort, how far to the right, how far ahead]: one of each to the front, where you can see what you're in for. */
const WAITING = {
  wide: [["runner", -3.1, 6.6], ["walker", -1.1, 6.4], ["crawler", 0.75, 5.6], ["big", 2.7, 7.4], ["walker", -4.9, 9.4], ["walker", -2.3, 10], ["walker", 0.4, 10.6], ["runner", 4.9, 10.2], ["walker", 1.9, 13.5], ["walker", -3.6, 14.5]],
  tall: [["runner", -1.5, 6.9], ["walker", -0.3, 6.6], ["crawler", 0.55, 5.9], ["big", 1.75, 8.4], ["walker", -2.3, 10.4], ["walker", -0.5, 10.8], ["walker", 0.9, 12.6], ["walker", -1.6, 14.4], ["runner", 2.7, 12.2], ["walker", 1.9, 15.5]],
};
/** What each of them is, when you point at one. */
export const SORTS = {
  walker: ["Walker", "Slow until it’s heard you, and there are always more behind it."],
  crawler: ["Crawler", "Low down, under where you’re looking."],
  runner: ["Runner", "Not much to it, but it’ll be on you before you’ve finished loading."],
  big: ["Big One", "Takes a whole magazine, and you can’t push it far."],
};
const standIn = (kind, n) => { const k = DEAD[kind]; return { kind, look: n % 3, part: 0, state: "up", hp: k.hp, tall: k.tall, wide: k.wide, stride: n * 0.37, moving: 0, dead: 0, hurt: 0, flash: 0, aim: 0, shots: 0, gap: 0, up: 1, roused: 0, grab: 0, rest: 0, vx: 0, vz: 0, blind: 0, cover: 0, sees: false, at: 0, way: n, slow: 1 }; };

/** The place, with nobody in it yet. `dead` is for Dead Hours. */
export function createArrival(place, dead = false) {
  const w = createNight({ place });
  if (dead) w.hours = { n: 0, shown: 0, phase: "quiet", until: 0, due: [], all: 0, ready: false, ups: 0, boxes: [] };
  visit(w.place);
  return Object.assign(w, { job: null, fuse: null, pump: null, search: null, sweep: null, mend: null, raise: null, game: {}, loose: [], crew: [], people: new Map(), posed: { fov: 41, light: 0.5 } });
}
/** Stands everybody where they go, for a picture `aspect` as wide as it's tall. `home` is who's been sent home, and `on` is who you're pointing at, who looks back at you. Gives back { n, spot } for all of them, gone or not. */
export function gather(w, { teams, home, on, tall, aspect, dt, out = TEAM }) {
  const plan = PLANS[tall ? "tall" : "wide"], from = FROM[w.place.id], eye = plan.eye[Number(teams)], key = `${teams} ${tall}`;
  if (w.gathered !== key) { w.gathered = key; w.people.clear(); }
  stand(w, { ...from, yaw: 0 }); Object.assign(w, { eye, pitch: plan.pitch, time: w.time + dt });
  w.posed.fov = aspect >= plan.across ? plan.fov : (atan2(tan((plan.fov * PI) / 360) * plan.across, max(0.2, aspect)) * 360) / PI;
  if (w.hours) {
    const all = WAITING[tall ? "tall" : "wide"];
    if (!w.crew.length || w.waiting !== all) { w.waiting = all; w.crew = all.map(([kind], n) => standIn(kind, n)); }
    return all.map(([kind, right, ahead], n) => {
      const e = w.crew[n], sway = sin(w.time * 0.5 + n * 1.7);
      Object.assign(e, { x: from.x + right, z: from.z - ahead, yaw: atan2(right, -ahead) + (((n * 7) % 5) - 2) * 0.12 + sway * 0.05 });
      return { n, kind, spot: [right, ahead] };
    });
  }
  const spots = (teams ? TEAM : OTHERS.map((_, n) => n)).map((n, k) => {
    const spot = (teams ? plan.teams : plan.all)[k], [x, z] = [from.x + spot[0], from.z - spot[1]], facing = atan2(x - from.x, z - from.z) + (teams ? (withYou(n) ? -0.75 : 0.75) : (((n * 7) % 5) - 2) * 0.13);
    if (!w.people.has(n)) w.people.set(n, Object.assign(somebody(w, OTHERS[n], [x, z]), { n, ours: teams && withYou(n), yaw: facing }));
    const e = w.people.get(n), off = turn((on === n ? atan2(x - from.x, z - from.z) : facing) - e.yaw); e.yaw += dt ? off * Math.min(1, dt * 5) : off;
    return { n, spot };
  });
  w.crew = spots.filter(({ n }) => (teams ? out.includes(n) : !home.includes(n))).map(({ n }) => w.people.get(n));
  return spots;
}
/** The part of the picture somebody takes up, as [left, top, right, bottom] in CSS pixels, in one `W` by `H`. */
export function boxOf([right, ahead], w, W, H) {
  const s = H / 2 / tan((w.posed.fov * PI) / 360), x = W / 2 + (right / ahead) * s, y = (up) => H / 2 - tan(atan2(up - w.eye, ahead) - w.pitch) * s;
  return [x - (0.5 / ahead) * s, y(2.08), x + (0.5 / ahead) * s, y(-0.06)];
}
