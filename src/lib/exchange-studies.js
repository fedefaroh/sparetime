// What people work out from prices, as lists as long as the bars, with null where there isn't enough yet. No React.
export const STUDIES = Object.freeze([
  { id: "ema", name: "Averages", short: "EMA", says: "Moving averages of the last 20 and 50 closes" },
  { id: "bands", name: "Bands", short: "Bands", says: "Bollinger bands: the 20-bar average, and two deviations either side" },
  { id: "vwap", name: "VWAP", short: "VWAP", says: "The average price paid since the day began, by how much was traded" },
  { id: "volume", name: "Volume", short: "Vol", says: "How much was traded in each bar" },
  { id: "sessions", name: "Sessions", short: "Hours", says: "When Asia, London and New York are at work" },
  { id: "rsi", name: "RSI", short: "RSI", says: "Relative strength over 14 bars, from 0 to 100" },
  { id: "macd", name: "MACD", short: "MACD", says: "The gap between the 12 and 26-bar averages, and its own 9-bar average" },
]);

export function ema(values, long) {
  const out = Array(values.length).fill(null), k = 2 / (long + 1);
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) {
    if (i < long) sum += values[i];
    if (i === long - 1) out[i] = sum / long;
    else if (i >= long) out[i] = values[i] * k + out[i - 1] * (1 - k);
  }
  return out;
}
export function bands(values, long = 20, wide = 2) {
  const middle = Array(values.length).fill(null), upper = [...middle], lower = [...middle];
  for (let i = long - 1; i < values.length; i += 1) {
    let sum = 0, square = 0;
    for (let j = i - long + 1; j <= i; j += 1) sum += values[j];
    const mean = sum / long;
    for (let j = i - long + 1; j <= i; j += 1) square += (values[j] - mean) ** 2;
    const by = Math.sqrt(square / long) * wide;
    [middle[i], upper[i], lower[i]] = [mean, mean + by, mean - by];
  }
  return { middle, upper, lower };
}
/** Begins again wherever `starts(bar, before)` says a new day does. */
export function vwap(bars, starts) {
  let [paid, much] = [0, 0];
  return bars.map((bar, i) => {
    if (i && starts(bar, bars[i - 1])) [paid, much] = [0, 0];
    paid += ((bar.h + bar.l + bar.c) / 3) * bar.v;
    much += bar.v;
    return much ? paid / much : null;
  });
}
export function rsi(values, long = 14) {
  const out = Array(values.length).fill(null);
  let [up, down] = [0, 0];
  for (let i = 1; i < values.length; i += 1) {
    const by = values[i] - values[i - 1], [gain, loss] = [Math.max(0, by), Math.max(0, -by)];
    if (i <= long) { up += gain / long; down += loss / long; } else { up = (up * (long - 1) + gain) / long; down = (down * (long - 1) + loss) / long; }
    if (i >= long) out[i] = up + down ? (100 * up) / (up + down) : 50;
  }
  return out;
}
export function macd(values) {
  const [fast, slow] = [ema(values, 12), ema(values, 26)], line = values.map((_, i) => (slow[i] === null ? null : fast[i] - slow[i])), from = line.findIndex((value) => value !== null);
  const signal = from < 0 ? line : [...Array(from).fill(null), ...ema(line.slice(from), 9)];
  return { line, signal, gap: line.map((value, i) => (value === null || signal[i] === null ? null : value - signal[i])) };
}
