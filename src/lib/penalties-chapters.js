// The seven places penalties are taken in, from a back yard to one penalty. Distances are pitch
// units, shared with the rules in penalties-engine.js.
// lo and hi: the power that reaches the goal, and the power that clears the bar.
// blockers stand at depth y; `amp` makes one walk from side to side.
// wind drifts the ball sideways by base plus or minus gust, over `period` seconds.
export const EXTRA_TIME = "extra";
const WALL = { kind: "wall", x: 55, y: 60, half: 12, height: 12 };

export const CHAPTERS = [
  {
    id: "yard", name: "The back yard", age: 0, need: 2, balls: 5, goalW: 50, lo: 0.25, hi: 0.95,
    before: "The washing line is the crossbar. Supper is in ten minutes.",
    after: "The kitchen light goes on. One more, you say.",
    tip: "Aim, hold to charge, and let go in the shaded part of the meter.",
  },
  {
    id: "field", name: "The wet field", age: 1, need: 2, balls: 5, goalW: 44, lo: 0.45, hi: 0.92,
    before: "Rain since noon. Everyone else went home.",
    after: "Your socks squelch all the way back.",
    tip: "The ground is heavy. Give it more.",
  },
  {
    id: "court", name: "The pickup court", age: 2, need: 2, balls: 5, goalW: 38, lo: 0.4, hi: 0.9,
    blockers: [{ kind: "defender", x: 55, y: 58, half: 5, height: 12, amp: 20, period: 3 }],
    before: "The older kids let you have a turn.",
    after: "They ask your name.",
    tip: "Wait for the gap, or lift it over with more power.",
  },
  {
    id: "hill", name: "The windy hill", age: 3, need: 3, balls: 6, goalW: 40, lo: 0.4, hi: 0.9,
    wind: { base: 0, gust: 14, period: 7 },
    before: "Up here the wind plays for both sides.",
    after: "You learned to wait for it.",
    tip: "Watch the flag. Aim into the wind, or wait until it drops.",
  },
  {
    id: "ground", name: "The Sunday ground", age: 4, need: 2, balls: 5, goalW: 44, lo: 0.42, hi: 0.9, bend: true,
    blockers: [WALL], keeper: { amp: 5, period: 4, speed: 12, half: 4.5 },
    before: "Three in the wall. Nobody says who should take it.",
    after: "Somebody's father claps.",
    tip: "Bend it round the wall, or lift it over the top.",
  },
  {
    id: "snow", name: "The winter away game", age: 5, need: 3, balls: 6, goalW: 44, lo: 0.48, hi: 0.9, bend: true,
    keeper: { amp: 10, period: 3.4, speed: 20, half: 5 },
    before: "Their keeper hasn't been beaten since November.",
    after: "The keeper takes off a glove to shake your hand.",
    tip: "Send it away from the keeper. A bent ball is harder to read.",
  },
  {
    id: "lights", name: "Under the lights", age: 6, need: 1, balls: 1, goalW: 44, lo: 0.5, hi: 0.88, bend: true,
    keeper: { amp: 12, period: 2.8, speed: 24, half: 5 },
    before: "The last minute. One ball. Everyone is standing.",
    after: "For a second there is no sound at all.",
    missed: "You pick up the ball and carry it home.",
    tip: "Take your time.",
  },
];

export const LAST = CHAPTERS.at(-1).id;
export const findChapter = (id) => CHAPTERS.find((chapter) => chapter.id === id) ?? null;

/** The next kick in extra time. It changes place every three goals and slowly gets harder. */
export function extraKick(goals, random = Math.random) {
  const hard = Math.min(1, goals / 15);
  const place = CHAPTERS[Math.floor(goals / 3) % CHAPTERS.length];
  const spec = {
    id: place.id, age: 6, bend: true,
    goalW: Math.round(46 - hard * 12), lo: 0.42 + hard * 0.08, hi: 0.92 - hard * 0.05,
    keeper: { amp: Math.round(5 + hard * 8), period: 4 - hard * 1.2, speed: 11 + hard * 17, half: 4.5 },
  };
  const kind = random();
  if (goals >= 2 && kind < 0.3) spec.blockers = [{ kind: "defender", x: 55, y: 58, half: 5, height: 12, amp: 20, period: 3.2 - hard }];
  else if (goals >= 2 && kind < 0.55) spec.blockers = [WALL];
  else if (goals >= 2 && kind < 0.8) spec.wind = { base: 0, gust: 8 + hard * 6, period: 6 };
  return spec;
}
