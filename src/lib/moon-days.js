// Which days have a new, half or full moon, in the person's own time. Worked out from the moon's mean motion and its
// largest corrections (Meeus, Astronomical Algorithms, chapter 49), good to a few minutes. No React.
const sin = (degrees) => Math.sin((degrees * Math.PI) / 180), cos = (degrees) => Math.cos((degrees * Math.PI) / 180);
const NAMES = ["new", "first", "full", "last"];
/** Outside these years the corrections drift, so nothing is claimed. */
export const MOON_YEARS = [1800, 2200];

/** When a phase falls, in ms. `k` counts new moons from January 2000; a quarter past is the first quarter, and so on. */
export function phaseAt(k) {
  const t = k / 1236.85, e = 1 - 0.002516 * t, phase = Math.round((((k % 1) + 1) % 1) * 4) % 4;
  const m = 2.5534 + 29.1053567 * k, n = 201.5643 + 385.81693528 * k + 0.0107582 * t * t, f = 160.7108 + 390.67050284 * k - 0.0016118 * t * t;
  let day = 2451550.09766 + 29.530588861 * k + 0.00015437 * t * t;
  if (phase % 2 === 0) {
    const [a, b, c, d, g, i, j] = phase ? [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209] : [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208];
    day += a * sin(n) + b * e * sin(m) + c * sin(2 * n) + d * sin(2 * f) + g * e * sin(n - m) + i * e * sin(n + m) + j * e * e * sin(2 * m);
  } else {
    day += -0.62801 * sin(n) + 0.17172 * e * sin(m) - 0.01183 * e * sin(n + m) + 0.00862 * sin(2 * n) + 0.00804 * sin(2 * f) + 0.00454 * e * sin(n - m) + 0.00204 * e * e * sin(2 * m) - 0.0018 * sin(n - 2 * f);
    day += (phase === 1 ? 1 : -1) * (0.00306 - 0.00038 * e * cos(m) + 0.00026 * cos(n));
  }
  return (day - 2440587.5) * 86400000;
}

/** { day of the month: "new" | "first" | "full" | "last" } for a month, counted from 0. */
export function moonsIn(year, month) {
  if (year < MOON_YEARS[0] || year > MOON_YEARS[1]) return {};
  const start = Math.floor((year + month / 12 - 2000) * 12.3685) - 1, found = {};
  for (let quarter = 0; quarter < 16; quarter += 1) {
    const when = new Date(phaseAt(start + quarter / 4));
    if (when.getFullYear() === year && when.getMonth() === month) found[when.getDate()] = NAMES[quarter % 4];
  }
  return found;
}
