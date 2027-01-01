// What comes through the wheel in Night Drive, for a controller that can shake: the ground, tyres letting go, and knocks. No React.
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const GROUND = Object.freeze({ road: 0, puddle: 0.1, pavement: 0.14, gravel: 0.26, cobbles: 0.36, dirt: 0.3, grass: 0.3 });
const FELT = 0.06; // any less and a hand can't tell
const LONG = 110; // ms: a little longer than it is until the next
const EVERY = 6; // steps

/** What to shake with at this step, { weak, strong, long }, or null. `over` is what the wheels have just gone over, from passedOver, and `knock` how hard it has hit something, from 0 to 1. */
export function feelThrough(drive, over = [], knock = 0) {
  if (knock > 0) return { weak: 0.3 + knock * 0.5, strong: 0.35 + clamp(knock) * 0.65, long: 140 + clamp(knock) * 160 };
  const hard = Math.max(0, ...over.map((each) => each.hard));
  if (hard * 0.5 > FELT) return { weak: hard * 0.35, strong: hard * 0.5, long: 70 };
  if (drive.ticks % EVERY) return null;
  const pace = Math.abs(drive.ahead);
  const rolling = clamp(pace / 10);
  const weak = (GROUND[drive.surface] ?? 0) * rolling + clamp(drive.slide) * clamp(pace / 6) * 0.3;
  const strong = (drive.rubbing ? 0.35 * rolling : 0) + (GROUND[drive.surface] ?? 0) * rolling * 0.5;
  return Math.max(weak, strong) > FELT ? { weak, strong, long: LONG } : null;
}
