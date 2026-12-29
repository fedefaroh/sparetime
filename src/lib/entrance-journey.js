// The way between the entrance and home, played one way to come in and the other to step back out. No React.
import { THINGS } from "./entrance-machine.js";
import { pastTheEdges } from "./entrance-transition.js";

const EASE = "cubic-bezier(.45,0,.15,1)";

/**
 * Sets it going. `element` is the entrance, laid out by `machine`, over `room`: home, laid out by `plan`, with things on
 * its sill where `stand` says and its corner at (left, top). The casing passes the edges, the window goes to its place on
 * the wall and what's on the lip to the sill. `direction` "reverse" is the way back out. Returns the animations.
 */
export function journey({ element, machine, room, plan, stand, left, top }, { duration, direction = "normal" }) {
  const part = (name) => element.querySelector(`[data-part="${name}"]`);
  const from = Object.fromEntries(Object.entries(machine.open).map(([key, n]) => [key, n * machine.scale]));
  const to = Object.fromEntries(Object.entries(plan.window).map(([key, n]) => [key, n * plan.scale]));
  const [across, down] = [from.w / to.w, from.h / to.h];
  const time = { duration, direction, easing: EASE, fill: "both" };
  const even = { ...time, easing: "linear" };
  // At home's end each is home's own, in the same place, so one simply gives way to the other.
  const giveWay = [{ opacity: 1 }, { opacity: 1, offset: 0.66 }, { opacity: 0 }];
  const moves = [
    room.animate([{ transform: `translate(${from.x - left - to.x * across}px, ${from.y - top - to.y * down}px) scale(${across}, ${down})` }, { transform: "none" }], time),
    part("glass").animate([{ transform: "none" }, { transform: `translate(${left + to.x - from.x}px, ${top + to.y - from.y}px) scale(${1 / across}, ${1 / down})` }], time),
    part("glass").animate(giveWay, even),
    part("case").animate([{ transform: "none" }, { transform: `scale(${pastTheEdges(machine)})` }], time),
  ];
  for (const [name, { x, h }] of Object.entries(THINGS)) {
    const thing = part(name);
    if (!thing) continue;
    if (stand?.[name] === undefined || plan.scale !== machine.scale) {
      moves.push(thing.animate([{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }], even)); // it isn't out at home
      continue;
    }
    const [dx, dy] = [left + (stand[name] - x) * plan.scale - parseFloat(thing.style.left), top + (stand.sill - h) * plan.scale - parseFloat(thing.style.top)];
    moves.push(thing.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px)` }], time), thing.animate(giveWay, even));
  }
  return moves;
}
