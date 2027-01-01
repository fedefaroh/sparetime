// What Blackout keeps: how hard it is, how quick the mouse is, the places with their lights back on, and the mornings seen. No React.
// It's read by Settings and the App Store as well, so it doesn't bring the game in with it.

export const BLACKOUT_KEY = "sparetime.blackout";
export const LEVELS = [["easy", "Easy"], ["fair", "Medium"], ["hard", "Hard"]];
export const SPEEDS = { least: 0.35, most: 2.85 };
/** The places there are to go so far, as they are in blackout-valley.js. */
export const READY = ["street", "orchard", "hotel", "airfield", "forest", "mast"];

/** How the right button aims: held down, pressed on and off, or whichever you do with it. */
export const AIM_BY = [["both", "Either"], ["hold", "Hold"], ["press", "Press"]];
export const AIM_SPEEDS = { least: 0.4, most: 2 };
/** The guns on the wall, by where you carry them, and what can be fitted to each. */
export const FITS = [["plain", "Nothing"], ["quiet", "Quiet barrel"], ["more", "More rounds"], ["steady", "Steady grip"]];
export const WALL = [["rifle", "smg", "shotgun", "long"], ["pistol", "revolver", "stub"]];
const SHORT = { revolver: ["more"], stub: ["more"] }; // two barrels are two barrels
export const fitsFor = (kind) => FITS.filter(([id]) => !SHORT[kind]?.includes(id));
const KIT = [{ kind: "rifle", fit: "plain" }, { kind: "pistol", fit: "plain" }];
const kitOf = (raw) => KIT.map((usual, i) => {
  const one = Array.isArray(raw) ? raw[i] : null;
  if (!WALL[i].includes(one?.kind)) return usual;
  return { kind: one.kind, fit: fitsFor(one.kind).some(([id]) => id === one.fit) ? one.fit : "plain" };
});
/** What you've last played on a map: everybody for themselves, or two sides. */
export const WAYS = [["everybody", "Last One Up"], ["teams", "Teams"]];
export const PEOPLE = 10;
/** And how: how many on each side and how many it takes in Teams, and whether the lights are on already. */
export const MOST_EACH = 5;
export const FIRST_TO = [[10, "10"], [25, "25"], [50, "50"]];
export const LIGHTS = [[false, "Off"], [true, "On"]];
const HOME = [7, 8, 9]; // who isn't out there, as they are in blackout-everybody.js, until you say
const homeOf = (raw) => { const all = Array.isArray(raw) ? [...new Set(raw)].filter((n) => Number.isInteger(n) && n >= 0 && n < PEOPLE).sort((a, b) => a - b) : HOME; return all.length < PEOPLE ? all : HOME; };
const count = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);
const between = (value, { least, most }) => (Number.isFinite(value) ? Math.max(least, Math.min(most, value)) : 1);

/** What was saved, with anything missing or damaged put right: { hard, speed, aim, by, kit, knows, lit, mornings, dead, last, way, home, each, to, lights }. `way` is how you last played a map and `home` is who you sent home. `last` is how many times you've been the last one up. `dead` is how many Dead Hours you've seen through. `knows` is whether you've been shown how. */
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
    speed: between(from.speed, SPEEDS),
    aim: between(from.aim, AIM_SPEEDS),
    by: AIM_BY.some(([id]) => id === from.by) ? from.by : "both",
    kit: kitOf(from.kit),
    knows: from.knows === true,
    lit: Array.isArray(from.lit) ? READY.filter((id) => from.lit.includes(id)) : [],
    mornings: count(from.mornings),
    dead: count(from.dead),
    last: count(from.last),
    way: WAYS.some(([id]) => id === from.way) ? from.way : "everybody",
    home: homeOf(from.home),
    each: Number.isInteger(from.each) && from.each >= 1 && from.each <= MOST_EACH ? from.each : MOST_EACH,
    to: FIRST_TO.some(([n]) => n === from.to) ? from.to : 25,
    lights: from.lights === true,
  };
}
export const blackoutText = ({ hard, speed, aim, by, kit, knows, lit, mornings, dead, last, way, home, each, to, lights }) => JSON.stringify({ version: 1, hard, speed, aim, by, kit, knows, lit, mornings, dead, last, way, home, each, to, lights });
export const withLights = (all, id) => ({ ...all, lit: READY.filter((one) => one === id || all.lit.includes(one)) });
export const withLast = (all) => ({ ...all, last: all.last + 1 });
export const withDead = (all) => ({ ...all, dead: all.dead + 1 });
export const withMorning = (all) => ({ ...all, mornings: all.mornings + 1 });

// A night that isn't over, while Blackout's window is shut. It goes when the page does.
let kept = null;
export const keepNight = (night) => {
  kept = night;
};
export const keptNight = () => kept;
export const forgetNight = () => keepNight(null);
