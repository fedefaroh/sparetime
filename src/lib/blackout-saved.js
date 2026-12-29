// What Blackout keeps: how hard it is, how quick the mouse is, the places with their lights back on, and the mornings seen. No React.
// It's read by Settings and the App Store as well, so it doesn't bring the game in with it.

export const BLACKOUT_KEY = "sparetime.blackout";
export const LEVELS = [["easy", "Easy"], ["fair", "Fair"], ["hard", "Hard"]];
export const SPEEDS = { least: 0.35, most: 2.85 };
/** The places there are to go so far, as they are in blackout-valley.js. */
export const READY = ["street", "orchard", "hotel", "airfield", "forest", "mast"];

/** What was saved, with anything missing or damaged put right: { hard, speed, lit, mornings }. */
export function parseBlackout(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: nothing's been done yet.
  }
  const from = saved?.version === 1 ? saved : {};
  return {
    hard: LEVELS.some(([id]) => id === from.hard) ? from.hard : "fair",
    speed: Number.isFinite(from.speed) ? Math.max(SPEEDS.least, Math.min(SPEEDS.most, from.speed)) : 1,
    lit: Array.isArray(from.lit) ? READY.filter((id) => from.lit.includes(id)) : [],
    mornings: Number.isSafeInteger(from.mornings) && from.mornings > 0 ? from.mornings : 0,
  };
}
export const blackoutText = ({ hard, speed, lit, mornings }) => JSON.stringify({ version: 1, hard, speed, lit, mornings });
export const withLights = (all, id) => ({ ...all, lit: READY.filter((one) => one === id || all.lit.includes(one)) });
export const withMorning = (all) => ({ ...all, mornings: all.mornings + 1 });

// A night that isn't over, while Blackout's window is shut. It goes when the page does.
let kept = null;
export const keepNight = (night) => {
  kept = night;
};
export const keptNight = () => kept;
export const forgetNight = () => keepNight(null);
