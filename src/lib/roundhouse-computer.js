// The computer's side of Roundhouse. It presses the same buttons people do, and
// sees the other fighter a moment late, the way a person would.
import { NO_INPUT, findFighter, moveOf } from "./roundhouse-engine.js";

export const LEVELS = { easy: "Easy", medium: "Medium", hard: "Hard" };

// delay: steps before it notices something. guard/punish/attack: how often it
// takes each kind of chance. pause: the range of steps it rests between ideas.
const SETTINGS = {
  easy: { delay: 24, guard: 0.18, punish: 0.2, attack: 0.3, pause: [16, 44] },
  medium: { delay: 16, guard: 0.45, punish: 0.5, attack: 0.55, pause: [6, 22] },
  hard: { delay: 12, guard: 0.6, punish: 0.85, attack: 0.8, pause: [1, 9] },
};

/** Returns a function giving the computer's input for each step of a match. */
export function createComputer(level, random = Math.random) {
  const { delay, guard, punish, attack, pause } = SETTINGS[level];
  const chance = (odds) => random() < odds;
  const between = ([low, high]) => low + Math.floor(random() * (high - low + 1));
  let past = [];
  let plan = { input: NO_INPUT, left: 0 };
  let noticed = null; // the attack already answered

  return (match, side) => {
    const me = match.fighters[side];
    const foe = match.fighters[1 - side];
    if (match.phase !== "fight") {
      past = [];
      plan = { input: NO_INPUT, left: 20 };
      return NO_INPUT;
    }
    past.push({ state: foe.state, t: foe.t, x: foe.x, move: moveOf(foe) });
    if (past.length > delay + 1) past.shift();
    const seen = past[0];
    const mine = findFighter(me.id);
    const distance = Math.abs(seen.x - me.x);
    const toward = seen.x >= me.x ? "right" : "left";
    const back = toward === "right" ? "left" : "right";
    const ready = me.charge >= mine.special.wait;
    const start = (input, left) => {
      plan = { input: { ...NO_INPUT, ...input }, left };
      return plan.input;
    };
    const press = (action) => {
      start({ [action]: true }, 2);
      plan.rest = between(pause);
      return plan.input;
    };

    // Something is coming: decide once whether to deal with it.
    const spark = match.sparks.find((item) => item.side !== side && Math.abs(item.x - me.x) < 60 + delay * 5 && (me.x - item.x) * item.vx > 0);
    const coming = spark ?? (seen.move && seen.move.kind === "strike" && seen.t <= seen.move.startup + seen.move.active && distance < seen.move.range + (seen.move.dash ? 150 : 24) ? seen.move : null);
    if (!coming) noticed = null;
    else if (noticed !== coming) {
      noticed = coming;
      if (chance(guard)) {
        if (ready && mine.special.kind === "counter") return press("special");
        if (spark && chance(0.4)) return start({ up: true, [toward]: true }, 6);
        return start({ down: true }, spark ? 30 : 22);
      }
    }

    if (plan.left > 0) {
      plan.left -= 1;
      return plan.input;
    }
    if (plan.rest) {
      plan = { input: NO_INPUT, left: plan.rest };
      return NO_INPUT;
    }

    const near = distance <= mine.strike.range - 4;
    if (seen.state === "down" || seen.state === "ko") return start(distance < 90 ? { [back]: true } : {}, 8);
    if (seen.state === "block" && distance < mine.throw.range && chance(punish)) return press(ready && mine.special.kind === "throw" ? "special" : "throw");
    if (seen.move && near && chance(punish)) {
      const late = seen.t > seen.move.startup + seen.move.active;
      if (seen.move.kind === "throw" || late) return press("strike");
      if (seen.move.kind === "counter") return press("throw");
    }
    if (ready && chance(attack * 0.9)) {
      const { kind, range, dash, armor } = mine.special;
      if (kind === "spark" && distance > 100) return press("special");
      if (dash && distance > 60 && distance < 190) return press("special");
      if (kind === "throw" && distance < range - 6) return press("special");
      if (armor && distance < range) return press("special");
      if (mine.id === "ash" && distance > 56 && distance < range) return press("special");
    }
    if (!near) {
      // Juno keeps away while the next spark builds up.
      if (mine.special.kind === "spark" && distance < 200 && chance(attack * 0.6)) return start({ [back]: true }, 14);
      if (distance < 170 && chance(0.05)) return start({ up: true, [toward]: true }, 4);
      return chance(0.35 + attack * 0.6) ? start({ [toward]: true }, 7) : start({}, between(pause));
    }
    if (chance(attack)) return press(chance(0.72) || distance > mine.throw.range ? "strike" : "throw");
    return chance(0.5) ? start({ down: true }, 16) : start({ [back]: true }, 12);
  };
}
