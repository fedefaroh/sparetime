// What Plot keeps: how quick the mouse is, and the plot itself, as only the cells that aren't how they were the day you came.
// It's read by Settings and the App Store as well, so it doesn't bring the land in with it. No React.

export const PLOT_KEY = "sparetime.plot";
/** A plot that couldn't be read is put aside under this and the time, and never written over. */
export const PLOT_ASIDE = "sparetime.plot.backup.";
export const SPEEDS = { least: 0.35, most: 2.85 };
export const CELLS = 128 * 128 * 48; // as the land is in plot-land.js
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
export function unpackCells(text) {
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
    if (at >= CELLS || c < 0 || c > MOST) return null;
    cells.push([at, c]);
    first = false;
  }
  return cells;
}

const whole = (v, least, most, other) => (Number.isSafeInteger(v) && v >= least && v <= most ? v : other);
const speedOf = (v) => (Number.isFinite(v) ? Math.max(SPEEDS.least, Math.min(SPEEDS.most, v)) : 1);

/** What was saved: { speed, plot, broken }. `plot` is null before there is one; `broken` says there's something here that can't be read. */
export function parsePlot(raw) {
  if (raw === null || raw === undefined || raw === "") return { speed: 1, plot: null, broken: false };
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable.
  }
  if (saved?.version !== 1) return { speed: 1, plot: null, broken: true };
  const speed = speedOf(saved.speed);
  if (!saved.plot) return { speed, plot: null, broken: false };
  const from = saved.plot;
  const cells = unpackCells(from.cells);
  if (!cells) return { speed, plot: null, broken: true };
  return {
    speed,
    broken: false,
    plot: {
      cells,
      day: whole(from.day, 0, 1e7, 0),
      seed: whole(from.seed, 1, 99999, 1),
      hour: Number.isFinite(from.hour) && from.hour >= 0 && from.hour < 24 ? from.hour : 8.6,
      learnt: whole(from.learnt, 0, 99, 0),
      told: Array.isArray(from.told) ? from.told.filter((one) => typeof one === "string").slice(0, 20) : [],
      have: from.have && typeof from.have === "object" && !Array.isArray(from.have) ? from.have : {},
      row: Array.isArray(from.row) ? from.row : [],
      me: Array.isArray(from.me) && from.me.length === 4 && from.me.every(Number.isFinite) ? from.me : null,
    },
  };
}
export const plotText = ({ speed, plot }) => JSON.stringify({ version: 1, speed, plot: plot && { ...plot, cells: packCells(plot.cells) } });
