// What's been left in the shops for Dead Hours. Each time it goes quiet somebody's lantern is lit in one of the shut ones, and there's
// something by it that's better than what you came out with. It's there until the next quiet. No drawing in here.
import { fitted, held } from "./blackout-rules.js";
import { fitsFor } from "./blackout-saved.js";
const { abs, atan2, cos, floor, hypot, sin } = Math;
const AWAY = 999, LONG = ["rifle", "shotgun", "smg", "long"];
/** What each part's called, by itself and on something. */
export const PART = { quiet: "quiet barrel", more: "bigger magazine", steady: "steady grip" };
const onIt = (fit) => (fit && fit !== "plain" ? fit.split("+") : []);
/** What could still go on a gun. */
const couldTake = (gun) => fitsFor(gun.kind).map(([id]) => id).filter((id) => id !== "plain" && !onIt(gun.fit).includes(id));
const add = (fit, id) => [...onIt(fit), id].join("+");
/** Somewhere for a gun to be lying, with nothing there yet. The last one in `loose` is always this. */
export const empty = () => ({ kind: "rifle", fit: "plain", ammo: 0, spare: 0, x: AWAY, y: 0, z: AWAY, find: true });
/** Leaves something in another shop. Every other hour it's a part, and otherwise it's a whole gun with two or more on it. */
export function leave(w, rounds) {
  const { hours } = w, { finds } = w.place.dead, any = (list) => list[floor(w.random() * list.length)], slot = w.loose.at(-1), old = hours.find, was = old?.shop;
  const at = any(finds.filter((f) => f.shop !== was)), parts = [...new Set(w.guns.flatMap(couldTake))], part = hours.n % 2 === 0 && parts.length ? any(parts) : null;
  hours.find = { ...at, part, got: false };
  if (part) { if (old?.kind && !old.got) Object.assign(slot, empty()); return; } // a gun nobody took has gone; one you left there hasn't
  const kind = any(LONG.filter((id) => !(hours.n > 4 && id === "long") && !w.guns.some((g) => g.kind === id))), could = couldTake({ kind, fit: "plain" });
  while (could.length > (hours.n > 4 ? 3 : 2)) could.splice(floor(w.random() * could.length), 1);
  const fit = could.join("+") || "plain"; Object.assign(slot, { kind, fit, ammo: fitted(kind, fit).mag, spare: rounds[kind], x: at.x, y: at.y, z: at.z }); Object.assign(hours.find, { kind, fit });
}
/** What's on a gun, in words: "a bigger magazine and a steady grip". */
export const fitWords = (fit) => { const all = onIt(fit).map((id) => `a ${PART[id]}`); return all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all[0] ?? ""; };
const facing = (w, { x, z }) => abs(atan2(sin(atan2(-(x - w.x), -(z - w.z)) - w.yaw), cos(atan2(-(x - w.x), -(z - w.z)) - w.yaw))) < 1.2;
/** The part, if you're at it. */
export function partBy(w) {
  const { find } = w.hours;
  return find?.part && !find.got && w.y < 1 && hypot(find.x - w.x, find.z - w.z) < 2 && facing(w, find) ? find : null;
}
/** Whether it'll go on the gun in your hands. */
export const goesOn = (w, { part }) => couldTake(held(w)).includes(part);
/** Takes what's there, if you've pressed for it. */
export function pick(w, i) {
  const { find } = w.hours, slot = w.loose.at(-1); w.part = partBy(w);
  if (find?.kind && (slot.kind !== find.kind || slot.fit !== find.fit)) find.got = true; // it's yours now, and what you had is lying there
  if (!i.take || !w.part || w.swap || w.reload) return;
  i.take = false; if (!goesOn(w, w.part)) return;
  const gun = held(w); gun.fit = add(gun.fit, w.part.part); find.got = true; w.part = null; w.gap = 0.5; w.hush = 1;
  w.events.push({ type: "fit" });
}
