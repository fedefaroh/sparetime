import { useEffect, useState, useSyncExternalStore } from "react";
import { choosesOn, kindOf, nextTo, padHolder, padInHand, readPad, wayOf } from "@/lib/gamepad";
import { getTabStops } from "@/lib/window-focus";

const [WAITS, AGAIN] = [380, 120]; // ms before a stick held over goes on by itself, and between each after that
const SCROLLS = 1.1; // pixels a ms, all the way over
const TYPED = "input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea, [role=img]"; // these want a keyboard, or have the right stick
const html = () => document.documentElement;
/** Whether it's a controller that's being used now, and not keys, a mouse or a finger. The page's own style goes by it too. */
export const inHand = () => html().dataset.hands === "pad";

const scrollerOf = (element) => {
  for (let node = element; node && node !== document.body; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
};
const programIn = () => [...document.querySelectorAll('[aria-modal="true"]')].at(-1) ?? document.querySelector("[data-sparetime-program-window]");
const stopsIn = (scope) => (scope ? getTabStops(scope).filter((stop) => !stop.matches(TYPED)) : []);
/** Where it is, as it's seen: a switch is as big as its label, and not the pixel the browser keeps for it. */
function boxOf(element) {
  const box = element.getBoundingClientRect();
  return box.width < 4 ? (element.closest("label") ?? element.parentElement).getBoundingClientRect() : box;
}
const press = (element, key) => element.dispatchEvent(new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true }));

function goTo(element) {
  element.focus({ focusVisible: true, preventScroll: true });
  (element.closest("label") ?? element).scrollIntoView({ block: "nearest", inline: "nearest" });
}
/** Where to begin: whatever goes on, then whatever's chosen, and never the way out. */
const firstOf = (scope, stops) => stops.find((stop) => stop.matches("[data-pad-start]")) ?? stops.find((stop) => stop.matches('[aria-selected="true"], [aria-pressed="true"]')) ?? stops[1] ?? stops[0];

function slide(input, by) {
  const { value, min, max } = input;
  if (input.step === "any") input.value = Number(value) + (by * (max - min)) / 40; // one without steps has forty
  else if (by > 0) input.stepUp(by);
  else input.stepDown(-by);
  const next = input.value;
  if (next === value) return;
  // React only hears of a change it didn't make itself.
  input.value = value;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, next);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function move(way, held) {
  const scope = programIn();
  const stops = stopsIn(scope);
  const here = document.activeElement;
  if (!stops.includes(here)) {
    if (stops.length) goTo(firstOf(scope, stops));
    return;
  }
  const flat = way === "left" || way === "right";
  if (flat && here.type === "range") {
    slide(here, (way === "right" ? 1 : -1) * (held > 18 ? 4 : held > 8 ? 2 : 1));
    return;
  }
  const others = stops.filter((stop) => stop !== here);
  const from = boxOf(here);
  const pane = scrollerOf(here);
  // Along what it's in first, even the part that's out of sight. Then to anything that can be seen.
  const inside = pane ? others.filter((stop) => pane.contains(stop)) : [];
  const seen = others.filter((stop) => {
    const own = scrollerOf(stop);
    if (!own) return true;
    const [box, edge] = [boxOf(stop), own.getBoundingClientRect()];
    return box.bottom > edge.top + 4 && box.top < edge.bottom - 4;
  });
  for (const [list, level] of [[inside, flat], [seen, false]]) {
    const found = list[nextTo(from, list.map(boxOf), way, level)];
    if (found) {
      goTo(found);
      return;
    }
  }
}

/** One of the buttons, on any screen that isn’t being played. */
function button(name, [choose, back]) {
  const scope = programIn();
  if (!scope) return;
  const stops = stopsIn(scope);
  const here = document.activeElement;
  if (name === choose) {
    if (stops.includes(here)) here.click();
    else if (stops.length) goTo(firstOf(scope, stops));
  } else if (name === back) press(scope.contains(here) ? here : scope, "Escape");
  else if (name === "start") stops.find((stop) => stop.matches("[data-pad-start]"))?.click();
  else if (name === "lb" || name === "rb") {
    const things = stops.filter((stop) => stop.closest("[data-pad-shelf]"));
    const now = things.findIndex((thing) => thing.matches('[aria-expanded="true"], [aria-current="true"]'));
    const next = things[now < 0 ? (name === "rb" ? 0 : things.length - 1) : (now + (name === "rb" ? 1 : -1) + things.length) % things.length];
    if (!next) return;
    next.click();
    goTo(next);
  }
}

/** The right stick: turns what's on the bench, and otherwise moves what there is to read. */
function look([x, y], ms, turn) {
  const scope = programIn();
  const bench = scope?.querySelector('[role="img"][tabindex="0"]');
  const way = wayOf([x, y]);
  if (bench) {
    if (way && turn) press(bench, { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown" }[way]);
  } else if (Math.abs(y) > 0.2) {
    const pane = scrollerOf(document.activeElement) ?? [...(scope?.querySelectorAll("*") ?? [])].find((element) => scrollerOf(element) === element);
    if (pane) pane.scrollTop += y * SCROLLS * ms;
  }
}

/**
 * A controller in Night Drive and Blackout. While something's being played its buttons go to whoever holds it (see holdPad). On every other
 * screen the left stick or the cross goes from one thing to the next, and the buttons choose and go back, by the same ways a keyboard does. The two at the top go along a room's shelf (`data-pad-shelf`).
 */
export function usePad() {
  useEffect(() => {
    let frame = null;
    let before = new Set();
    let last = performance.now();
    const going = { way: null, since: 0, next: 0, count: 0 };
    const turning = { way: null, next: 0 };
    const tick = (now) => {
      const pad = padInHand();
      if (!pad) {
        frame = null;
        return;
      }
      frame = requestAnimationFrame(tick);
      const ms = Math.min(50, now - last);
      last = now;
      const hands = readPad(pad);
      const fresh = [...hands.down].filter((name) => !before.has(name));
      before = hands.down;
      const way = wayOf(hands.move);
      if (fresh.length || way || hands.gas > 0.1 || hands.brake > 0.1 || wayOf(hands.look)) html().dataset.hands = "pad";
      const holder = padHolder();
      if (holder) {
        going.way = way; // still over from the last bend: it has to come back first
        going.next = Infinity;
        fresh.forEach(holder);
        return;
      }
      if (way !== going.way) {
        if (document.activeElement?.type === "range") document.activeElement.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); // that's one change
        Object.assign(going, { way, next: now + WAITS, count: 0 });
        if (way) move(way, 0);
      } else if (way && now >= going.next) {
        going.next = now + (document.activeElement?.type === "range" ? AGAIN / 3 : AGAIN);
        going.count += 1;
        move(way, going.count);
      }
      const around = wayOf(hands.look);
      const turn = Boolean(around) && (around !== turning.way || now >= turning.next);
      if (turn) turning.next = now + AGAIN;
      turning.way = around;
      look(hands.look, ms, turn);
      fresh.filter((name) => !["up", "down", "left", "right"].includes(name)).forEach((name) => button(name, choosesOn(hands.kind)));
    };
    const begin = () => {
      if (frame !== null || !padInHand()) return;
      last = performance.now();
      before = readPad(padInHand()).down; // whatever woke it up isn't a press
      frame = requestAnimationFrame(tick);
    };
    const other = (event) => {
      if (event.isTrusted) delete html().dataset.hands;
    };
    const gone = () => {
      if (!inHand()) return;
      padHolder()?.("start"); // a controller that's gone flat pulls over
      delete html().dataset.hands;
    };
    begin();
    window.addEventListener("gamepadconnected", begin);
    window.addEventListener("gamepaddisconnected", gone);
    window.addEventListener("keydown", other, true);
    window.addEventListener("pointerdown", other, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("gamepadconnected", begin);
      window.removeEventListener("gamepaddisconnected", gone);
      window.removeEventListener("keydown", other, true);
      window.removeEventListener("pointerdown", other, true);
      delete html().dataset.hands;
    };
  }, []);
}

const watch = (told) => {
  const seen = new MutationObserver(told);
  seen.observe(html(), { attributes: true, attributeFilter: ["data-hands"] });
  return () => seen.disconnect();
};
/** What kind of controller's being used now, or null if it's anything else. */
export const usePadInHand = () => useSyncExternalStore(watch, () => (inHand() ? kindOf(padInHand()?.id) : null), () => null);

/** What kind of controller there is, for what its buttons are called. */
export function usePadKind() {
  const [kind, setKind] = useState("xbox");
  useEffect(() => {
    const see = () => setKind(kindOf(padInHand()?.id));
    see();
    window.addEventListener("gamepadconnected", see);
    return () => window.removeEventListener("gamepadconnected", see);
  }, []);
  return kind;
}
