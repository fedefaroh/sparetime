// A controller in somebody's hands: what it's doing now, what its buttons are called, and which thing on the screen is next to
// another. Nothing about it is kept or sent. No React.
const NAMES = Object.freeze(["a", "b", "x", "y", "lb", "rb", "lt", "rt", "back", "start", "l3", "r3", "up", "down", "left", "right"]);
// What's printed on them, in the same places on each kind.
const PRINTED = Object.freeze({
  xbox: { a: "A", b: "B", x: "X", y: "Y", lb: "LB", rb: "RB", lt: "LT", rt: "RT", start: "Menu" },
  playstation: { a: "Cross", b: "Circle", x: "Square", y: "Triangle", lb: "L1", rb: "R1", lt: "L2", rt: "R2", start: "Options" },
  nintendo: { a: "B", b: "A", x: "Y", y: "X", lb: "L", rb: "R", lt: "ZL", rt: "ZR", start: "Plus" },
});
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));

export function kindOf(id = "") {
  if (/054c|dual(sense|shock)|playstation/i.test(id)) return "playstation";
  return /057e|nintendo|joy-?con|pro controller/i.test(id) ? "nintendo" : "xbox";
}
export const printedOn = (kind, button) => PRINTED[kind][button] ?? button;
/** The buttons that choose and go back: on a Nintendo controller they're the other way round. */
export const choosesOn = (kind) => (kind === "nintendo" ? ["b", "a"] : ["a", "b"]);

const LOOSE = 0.13; // how far a stick at rest may lean by itself
/** How far over a stick is, from -1 to 1: nothing near the middle, gentle after that, and all of it just before the edge. */
export function leanOf(value) {
  const far = clamp((Math.abs(value) - LOOSE) / (0.96 - LOOSE));
  return Math.sign(value) * far ** 1.5 || 0;
}
/** A whole stick at once, as [across, down]: nothing near the middle, and finer the less it's pushed, whichever way that is. `fine` is how much finer. */
export function pushOf([x, y], fine = 1) {
  const far = Math.hypot(x, y), much = clamp((far - LOOSE) / (0.94 - LOOSE)) ** fine;
  return far && much ? [(x / far) * much, (y / far) * much] : [0, 0];
}
/** How far down a trigger is. */
export const pressOf = (value) => clamp((value - 0.05) / 0.9);

/** What a controller is doing: { kind, down, steer, gas, brake, hand, move, look, stick }, where `stick` is the left one without the cross and `down` has the names of the buttons being held. */
export function readPad({ id, buttons, axes }) {
  const held = (button) => buttons[NAMES.indexOf(button)];
  const down = new Set(NAMES.filter((name) => held(name)?.pressed || held(name)?.value > 0.5));
  const cross = (less, more) => (down.has(more) ? 1 : 0) - (down.has(less) ? 1 : 0);
  return {
    kind: kindOf(id), down, hand: down.has("a"),
    steer: cross("left", "right") || leanOf(axes[0] ?? 0),
    gas: pressOf(held("rt")?.value ?? 0), brake: pressOf(held("lt")?.value ?? 0),
    move: [cross("left", "right") || (axes[0] ?? 0), cross("up", "down") || (axes[1] ?? 0)], look: [axes[2] ?? 0, axes[3] ?? 0], stick: [axes[0] ?? 0, axes[1] ?? 0],
  };
}

/** The controller touched last, as the browser has it, or null. Only ones whose buttons the browser knows. */
export function padInHand() {
  try {
    return [...(navigator.getGamepads?.() ?? [])].filter((pad) => pad?.connected && pad.mapping === "standard").sort((a, b) => b.timestamp - a.timestamp)[0] ?? null;
  } catch {
    return null; // it isn't allowed here
  }
}

/** Which way a stick or the cross is being pushed: "up", "down", "left", "right" or null. */
export function wayOf([x, y]) {
  if (Math.max(Math.abs(x), Math.abs(y)) < 0.55) return null;
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up";
}

/** The place in `boxes` ({ left, top, right, bottom }) that's next to `from` that way, or -1. `level` takes only those beside it. */
export function nextTo(from, boxes, way, level = false) {
  const flat = way === "left" || way === "right";
  const [near, far, low, high] = flat ? ["left", "right", "top", "bottom"] : ["top", "bottom", "left", "right"];
  const on = way === "right" || way === "down";
  let best = [-1, Infinity];
  boxes.forEach((box, i) => {
    const gap = on ? box[near] - from[far] : from[near] - box[far];
    if (gap < -Math.min(box[far] - box[near], from[far] - from[near]) / 2) return; // it isn't that way
    const aside = Math.max(0, box[low] - from[high], from[low] - box[high]);
    if (level && aside > 0) return;
    const off = Math.abs(box[low] + box[high] - from[low] - from[high]) / 2;
    const cost = Math.max(0, gap) + aside * 3 + off * 0.25;
    if (cost < best[1] && (gap > 0 || off < cost * 4 + 1)) best = [i, cost];
  });
  return best[0];
}

// Who has the controller while something's being driven, and is given each button as it goes down.
let holder = null;
export function holdPad(onButton) {
  holder = onButton;
  return () => {
    if (holder === onButton) holder = null;
  };
}
export const padHolder = () => holder;

/** Shakes it, where it can be: `weak` and `strong` from 0 to 1, for so many ms. */
export function shakePad({ weak, strong, long }) {
  padInHand()?.vibrationActuator?.playEffect?.("dual-rumble", { duration: long, weakMagnitude: clamp(weak), strongMagnitude: clamp(strong) })?.catch?.(() => {});
}
