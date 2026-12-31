// How things grow on Windowsill. A plant grows with real time, but only on the water it has: when
// that runs out it stops where it is and waits, however long. Nothing wilts, dies or goes backwards
// by itself, so being away never costs anything. Every time is in milliseconds. No React.
import { PLANTS, plantOf, stageOf } from "./windowsill-plants.js";
import { holeOf } from "./night-post-people.js";

export const WINDOWSILL_KEY = "sparetime.windowsill";
export const POTS = 5;
export const DAY = 86400000;
const KEPT = 300; // pages and gifts remembered

/** The sill as it's found: one geranium, half grown and dry, left by whoever was here before. */
export const firstSill = () => ({ seen: null, pots: [null, { kind: "geranium", sown: null, grown: 9, watered: null, turned: 9 }, null, null, null], pressed: [], given: [] });

/** Days of growing so far. Time only counts while the water lasts, and a clock put back counts as none. */
export function grownBy({ kind, grown, watered }, now) {
  const { days, holds } = plantOf(kind);
  const since = watered === null ? 0 : Math.max(0, Math.min(holds, (now - watered) / DAY));
  return Math.min(days, grown + since);
}
/** How a pot stands: { along 0 to 1, full, water in days left, dry, toGo in days, lean -1 to 1 }. */
export function lookAtPot(pot, now) {
  const { days, holds } = plantOf(pot.kind);
  const grown = grownBy(pot, now);
  // Watered in the future means the clock has been put back, so it can be watered again.
  const water = pot.watered === null || pot.watered > now ? 0 : Math.max(0, holds - (now - pot.watered) / DAY);
  const full = grown >= days - 1e-6;
  // It leans to the light on the right, a little more each day it grows; turned, it leans away and comes round.
  const lean = Math.min(1, -1 + ((grown - pot.turned) / 4) * 2);
  return { along: full ? 1 : grown / days, grown, full, water, dry: water <= 0, toGo: days - grown, lean };
}

const withPot = (sill, index, pot) => ({ ...sill, pots: sill.pots.map((one, at) => (at === index ? pot : one)) });
/** Sows a pot and waters it in. */
export const sow = (sill, index, kind, now) => withPot(sill, index, { kind, sown: now, grown: 0, watered: now, turned: -2 });
export const water = (sill, index, now) => withPot(sill, index, { ...sill.pots[index], grown: grownBy(sill.pots[index], now), watered: now });
export const canWater = (pot, now) => lookAtPot(pot, now).water < plantOf(pot.kind).holds / 2;
export const turn = (sill, index, now) => withPot(sill, index, { ...sill.pots[index], turned: grownBy(sill.pots[index], now) });
/** The five pots, in the order they stand in. Two change places by being moved, each with whatever's in it. */
export const facesOf = ({ faces }) => faces ?? Array.from({ length: POTS }, (_, index) => index);
export const move = (sill, from, to) => { const swap = (list) => list.map((one, at) => (at === from ? list[to] : at === to ? list[from] : one)); return { ...sill, pots: swap(sill.pots), faces: swap(facesOf(sill)) }; };
export const empty = (sill, index) => withPot(sill, index, null);
/** Picks from a full plant: a page for the book, and it grows back from part of the way. */
export function pick(sill, index, now) {
  const pot = sill.pots[index];
  const { days, back } = plantOf(pot.kind);
  const left = lookAtPot(pot, now).water;
  const next = withPot(sill, index, { ...pot, grown: days * back, watered: back ? now - (plantOf(pot.kind).holds - left) * DAY : now, turned: days * back - 4 });
  // What water is left carries on from here, so growth already counted isn't counted again.
  next.pots[index].grown -= Math.min(plantOf(pot.kind).holds, (now - next.pots[index].watered) / DAY);
  return { ...next, pressed: [...sill.pressed, { kind: pot.kind, at: now }].slice(-KEPT) };
}
/** Who a plant would go to next, and what they say about it. */
export function giftFor({ given }, kind) {
  const { gifts } = plantOf(kind);
  const [to, words] = gifts[given.filter((gift) => gift.kind === kind).length % gifts.length];
  return { to, words, who: holeOf(to).who, house: holeOf(to).name };
}
export const give = (sill, index, now) => ({ ...empty(sill, index), given: [...sill.given, { kind: sill.pots[index].kind, to: giftFor(sill, sill.pots[index].kind).to, at: now }].slice(-KEPT) });
/** What somebody said about a gift already given. */
export const thanksFor = ({ kind, to }) => plantOf(kind).gifts.find(([id]) => id === to)[1];

/** The book: a page for each kind, with when it was first pressed and how many times. */
export const pagesOf = ({ pressed }) => PLANTS.map((plant) => {
  const times = pressed.filter(({ kind }) => kind === plant.id);
  return { plant, first: times[0]?.at ?? null, times: times.length };
});

/** What has come on since the sill was last looked at: [{ kind, words }]. */
export const sinceThen = ({ pots, seen }, now) => (seen === null ? [] : pots.filter(Boolean).flatMap((pot) => {
  const plant = plantOf(pot.kind);
  const words = stageOf(plant, lookAtPot(pot, now).along);
  return words === stageOf(plant, lookAtPot(pot, seen).along) ? [] : [{ kind: pot.kind, words }];
}));

const isTime = (value) => Number.isFinite(value) && value > 0 && value < 1e14;
function parsePot(value) {
  const plant = plantOf(value?.kind);
  if (!plant || !Number.isFinite(value.grown)) return null;
  // Picking can leave less than nothing grown for a moment, to be made up by water already given.
  const grown = Math.max(-plant.holds, Math.min(plant.days, value.grown));
  return { kind: plant.id, sown: isTime(value.sown) ? value.sown : null, grown, watered: isTime(value.watered) ? value.watered : null, turned: Number.isFinite(value.turned) ? Math.max(-4, Math.min(plant.days, value.turned)) : 0 };
}
export function parseSill(raw) {
  let value = null;
  try {
    value = JSON.parse(raw);
  } catch {
    // Starts as it was found.
  }
  if (!Array.isArray(value?.pots)) return firstSill();
  const list = (items) => (Array.isArray(items) ? items.filter((one) => plantOf(one?.kind) && isTime(one.at)).slice(-KEPT) : []);
  const { faces } = value, moved = Array.isArray(faces) && faces.length === POTS && Array.from({ length: POTS }, (_, face) => faces.includes(face)).every(Boolean);
  return {
    ...(moved ? { faces: [...faces] } : null),
    seen: isTime(value.seen) ? value.seen : null,
    pots: Array.from({ length: POTS }, (_, index) => parsePot(value.pots[index])),
    pressed: list(value.pressed).map(({ kind, at }) => ({ kind, at })),
    given: list(value.given).filter(({ kind, to }) => plantOf(kind).gifts.some(([id]) => id === to)).map(({ kind, to, at }) => ({ kind, to, at })),
  };
}
