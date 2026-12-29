// Penalties that settle something: a match that ended level, or who has the mug. Yours are the ones under the lights,
// and theirs are the same kick taken by somebody else, with Ines in goal. No React, no drawing.
import { createRun, kick, planShot, setAim, setBend, startCharge, step } from "./penalties-engine.js";
import { findChapter } from "./penalties-chapters.js";
import { SQUADS as COURT } from "./sports-ground-basketball.js";
import { SQUADS as FIELD } from "./sports-ground-football.js";
import { SQUADS as COURSE } from "./sports-ground-golf.js";
import { SQUADS as PITCH } from "./sports-ground-soccer.js";
import { SQUADS as TRACK } from "./sports-ground-track.js";

export const EACH = 3; // before it's one each until somebody misses
const names = (squad) => squad.map(({ name }) => name);
const KICKERS = { harbour: ["Finlay", "Joan", "Eli", "Wen", "Ines"], farms: names(PITCH[1]).slice(1), town: names(COURT[1]), airfield: names(FIELD[1]), forest: names(COURSE[1]), mast: names(TRACK[1]) };
/** Their keeper, and how often they score. */
const LEVELS = {
  gentle: { keeper: { amp: 10, period: 3.6, speed: 17, half: 4.5 }, lo: 0.44, hi: 0.92, scores: 0.5 },
  fair: { keeper: { amp: 11, period: 3.2, speed: 21, half: 5 }, lo: 0.47, hi: 0.9, scores: 0.66 },
  hard: { keeper: { amp: 12, period: 2.8, speed: 23, half: 5 }, lo: 0.5, hi: 0.88, scores: 0.74 },
};
const LOOK = 55; // sixtieths they stand over it

/** `sides` is who's level, Harbour first. Two teams after a match take three each; for the mug it's one each until there's one team left. */
export function createShootout({ sides, level = "gentle", mug = false, random = Math.random }) {
  const shootout = { sides, level, mug, random, left: [...sides], taken: Object.fromEntries(sides.map((id) => [id, []])), round: 0, at: 0, winner: null, run: null, side: null, who: null, theirs: null };
  next(shootout);
  return shootout;
}
export const goalsOf = (shootout, side) => shootout.taken[side].filter(Boolean).length;
/** Past the first few: one each, and whoever misses when somebody else scores is out. */
export const sudden = ({ mug, round }) => mug || round >= EACH;

function next(shootout) {
  const { left, level, random } = shootout;
  shootout.side = left[shootout.at];
  const team = KICKERS[shootout.side];
  shootout.who = team[shootout.round % team.length];
  const ours = shootout.side === "harbour";
  const { keeper, lo, hi, scores } = LEVELS[level];
  const place = findChapter("lights");
  // Need and balls never run out here: who's won is worked out below, not by the places' own rules.
  const spec = { ...place, need: Infinity, balls: Infinity, lo, hi, keeper: ours ? keeper : LEVELS.fair.keeper };
  shootout.run = { ...createRun("lights", random), id: "shootout", spec, theirs: !ours, shirt: ours ? "light" : "dark", clock: random() * 6 };
  shootout.theirs = ours ? null : { wait: LOOK + random() * 40, power: lo + (hi - lo) * (0.2 + random() * 0.7), goal: random() < scores };
}

/** Whoever it is steps up, and hits it the way they were always going to. */
function takeTheirs({ run, theirs, random }) {
  if (run.phase !== "aim") return;
  theirs.wait -= 1;
  if (theirs.wait > 0) return;
  if (!run.charging) startCharge(run);
  if (run.charge < theirs.power) return;
  let best = { aim: 0, bend: 0 };
  for (let i = 0; i < 80; i += 1) {
    const one = { aim: Math.round((random() * 2 - 1) * 20) / 20, bend: Math.floor(random() * 3) - 1 };
    const shot = planShot(run.spec, { ...one, power: run.charge, clock: run.clock });
    // A miss is a save or the post: nobody here puts it in the trees.
    if (shot.goal === theirs.goal && (shot.goal || shot.label !== "Wide")) { best = one; break; }
  }
  setAim(run, best.aim);
  setBend(run, best.bend);
  kick(run);
}

function count(shootout) {
  const { left, taken, sides, mug, random } = shootout;
  if (!sudden(shootout)) {
    // Finished as soon as the other side can't catch up.
    const [ours, theirs] = left.map((id) => ({ goals: goalsOf(shootout, id), more: EACH - taken[id].length }));
    if (ours.goals > theirs.goals + theirs.more) [shootout.winner] = left;
    else if (theirs.goals > ours.goals + ours.more) [, shootout.winner] = left;
  }
  if (shootout.winner) return;
  shootout.at += 1;
  if (shootout.at < left.length) return;
  if (sudden(shootout)) {
    const scored = left.filter((id) => taken[id].at(-1));
    if (scored.length) shootout.left = scored;
  }
  shootout.at = 0;
  shootout.round += 1;
  if (shootout.left.length === 1) [shootout.winner] = shootout.left;
  // Harbour are out, so the others finish it without anybody watching.
  else if (mug && sides.includes("harbour") && !shootout.left.includes("harbour")) shootout.winner = shootout.left[Math.floor(random() * shootout.left.length)];
}

/** Moves it on by a sixtieth of a second. Returns "kick", "result", "next" (somebody else's turn) or "over" as they happen, or null. */
export function stepShootout(shootout) {
  if (shootout.winner) return null;
  const { run } = shootout;
  const { phase, shot, t } = run;
  if (shootout.theirs) takeTheirs(shootout);
  const struck = phase === "aim" && run.phase === "flight";
  step(run, shootout.random);
  if (struck) return "kick";
  if (phase === "flight" && run.phase === "result") {
    shootout.taken[shootout.side].push(run.shot.goal);
    return "result";
  }
  if (phase !== "result" || run.phase === "result") return null;
  count(shootout);
  if (shootout.winner) {
    Object.assign(run, { phase: "over", shot, t }); // the picture stays on the last of them
    return "over";
  }
  next(shootout);
  return "next";
}
