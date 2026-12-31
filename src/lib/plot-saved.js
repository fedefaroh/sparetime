// What Plot keeps: how quick the mouse is, and each plot, as only the cells that aren't how they were the day you came.
// It's read by Settings and the App Store as well, so it doesn't bring the land in with it. No React.

export const PLOT_KEY = "sparetime.plot";
/** A plot that couldn't be read is put aside under this and the time, and never written over. */
export const PLOT_ASIDE = "sparetime.plot.backup.";
export const SPEEDS = { least: 0.35, most: 2.85 };
export const CELLS = 128 * 128 * 128; // as the land is in plot-land.js
export const SQUARE = 16 * 16 * 128; // and one square of the country round it, in plot-beyond.js
const REACH = 32000; // and how far that goes
const MOST = 8191; // the biggest number a cell can be

/** Cells as text: how far on each one is from the last, and what it is when that's different. Both in base 36. */
export function packCells(cells) {
  let [at, was] = [0, -1];
  return cells.map(([i, c]) => {
    const one = `${(i - at).toString(36)}${c === was ? "" : `:${c.toString(36)}`}`;
    [at, was] = [i, c];
    return one;
  }).join(",");
}
/** The cells again, or null if any of it is damaged. */
export function unpackCells(text, most = CELLS) {
  if (typeof text !== "string") return null;
  if (!text) return [];
  let [at, c, first] = [0, -1, true];
  const cells = [];
  for (const one of text.split(",")) {
    if (!/^[0-9a-z]{1,5}(:[0-9a-z]{1,3})?$/.test(one)) return null;
    const [far, what] = one.split(":");
    const step = Number.parseInt(far, 36);
    if (!step && !first) return null;
    at += step;
    if (what !== undefined) c = Number.parseInt(what, 36);
    if (at >= most || c < 0 || c > MOST) return null;
    cells.push([at, c]);
    first = false;
  }
  return cells;
}

const whole = (v, least, most, other) => (Number.isSafeInteger(v) && v >= least && v <= most ? v : other);
const speedOf = (v) => (Number.isFinite(v) ? Math.max(SPEEDS.least, Math.min(SPEEDS.most, v)) : 1);

const list = (v, most) => (Array.isArray(v) ? v.slice(0, most) : []);
const plain = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const numbers = (v, many) => Array.isArray(v) && v.length === many && v.every(Number.isFinite);
const some = (v, least, most, other) => (Number.isFinite(v) ? Math.max(least, Math.min(most, v)) : other);
const inCells = (v, read) => Object.fromEntries(Object.entries(plain(v)).filter(([i]) => /^\d{1,15}$/.test(i)).map(([i, one]) => [i, read(plain(one))]));

/** What's been changed out past the field, by square. If any of it's damaged it's null, and so is the plot. */
function readBeyond(from) {
  const out = [];
  for (const [key, text] of Object.entries(plain(from))) {
    const cells = /^\d{1,8}$/.test(key) ? unpackCells(text, SQUARE) : null;
    if (!cells) return null;
    out.push([Number(key), cells]);
  }
  return out;
}
function readPlot(from) {
  const cells = unpackCells(from?.cells), beyond = readBeyond(from?.beyond);
  return cells && beyond && {
    cells,
    ...(beyond.length ? { beyond } : {}),
    day: whole(from.day, 0, 1e7, 0),
    seed: whole(from.seed, 1, 99999, 1),
    hour: Number.isFinite(from.hour) && from.hour >= 0 && from.hour < 24 ? from.hour : 8.6,
    learnt: whole(from.learnt, 0, 99, 0),
    told: list(from.told, 40).filter((one) => typeof one === "string"),
    ...(numbers(from.flag, 2) ? { flag: from.flag.map((v) => Math.max(-REACH, Math.min(REACH, Math.floor(v)))) } : {}),
    have: plain(from.have),
    row: Array.isArray(from.row) ? from.row : [],
    me: numbers(from.me, 4) ? from.me : null,
  };
}
/** What Survival and Creative have besides. */
function readLand(from) {
  const plot = readPlot(from);
  return plot && {
    ...plot,
    hard: whole(from.hard, 0, 2, 1),
    ...(from.fly === true ? { fly: true } : {}),
    hp: some(from.hp, 1, 20, 20),
    food: some(from.food, 0, 20, 20),
    worn: plain(from.worn),
    wear: Object.fromEntries(Object.entries(plain(from.wear)).filter(([, one]) => Array.isArray(one) && Number.isFinite(one[1]))),
    chests: inCells(from.chests, (one) => one),
    furnaces: inCells(from.furnaces, (one) => ({ what: String(one.what), many: whole(one.many, 0, 999, 0), left: some(one.left, 0, 9999, 0), done: plain(one.done) })),
    beasts: list(from.beasts, 60).filter((one) => Array.isArray(one) && typeof one[0] === "string" && numbers(one.slice(1), 6)),
    beaten: list(from.beaten, 20),
    home: numbers(from.home, 3) ? from.home.map(Math.floor) : null,
    packs: list(from.packs, 40).filter((one) => Array.isArray(one) && numbers(one.slice(0, 3), 3)).map(([x, y, z, have]) => [x, y, z, plain(have)]),
  };
}

/**
 * What was saved: { speed, plot, survive, create, broken }. Each plot is null before there is one; `broken` says there's something
 * here that can't be read. One that can't doesn't take the others with it.
 */
export function parsePlot(raw) {
  if (raw === null || raw === undefined || raw === "") return { speed: 1, plot: null, survive: null, create: null, broken: false };
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable.
  }
  if (saved?.version !== 1) return { speed: 1, plot: null, survive: null, create: null, broken: true };
  const read = (from, how) => (from ? how(from) : null);
  const now = { plot: read(saved.plot, readPlot), survive: read(saved.survive, readLand), create: read(saved.create, readLand) };
  return { speed: speedOf(saved.speed), ...now, broken: ["plot", "survive", "create"].some((one) => saved[one] && !now[one]) };
}
const written = (plot) => plot && { ...plot, cells: packCells(plot.cells), ...(plot.beyond?.length ? { beyond: Object.fromEntries(plot.beyond.map(([key, cells]) => [key, packCells(cells)])) } : {}) };
export const plotText = ({ speed, plot, survive, create }) => JSON.stringify({ version: 1, speed, plot: written(plot), ...(survive ? { survive: written(survive) } : {}), ...(create ? { create: written(create) } : {}) });
