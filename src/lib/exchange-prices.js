// Prices for the markets that run by the clock. Nothing is downloaded and nothing is stored: a price follows from what it is
// and what time it is, so every visit, every device and every time frame sees the same market, years back and still moving.
// A day's close is worked out first, then its minutes are walked between the open and the close, then the minute that's going
// on now is walked second by second, inside the high and low it will have had. All of it is invented. No React.
import { INSTRUMENTS, hoursOn, instrumentById, isTradingDay, lastDay, marketById, minutesIn } from "./exchange-markets.js";

const MINUTE = 60000;
const DAY = 86400000;
const FIRST = Date.UTC(2017, 0, 2) / DAY;
const HOME = Date.UTC(2026, 11, 1) / DAY; // when prices are about what the list says

export const FRAMES = Object.freeze([
  { id: "1m", name: "1m", says: "1 minute", minutes: 1 },
  { id: "5m", name: "5m", says: "5 minutes", minutes: 5 },
  { id: "15m", name: "15m", says: "15 minutes", minutes: 15 },
  { id: "30m", name: "30m", says: "30 minutes", minutes: 30 },
  { id: "1h", name: "1h", says: "1 hour", minutes: 60 },
  { id: "4h", name: "4h", says: "4 hours", minutes: 240 },
  { id: "D", name: "D", says: "1 day" },
  { id: "W", name: "W", says: "1 week" },
  { id: "M", name: "M", says: "1 month" },
]);
export const frameById = (id) => FRAMES.find((frame) => frame.id === id) ?? null;

// ---- Chance that is always the same ----
function hash(words) {
  let result = 2166136261;
  for (let i = 0; i < words.length; i += 1) result = Math.imul(result ^ words.charCodeAt(i), 16777619);
  result = Math.imul(result ^ (result >>> 16), 0x85ebca6b);
  result = Math.imul(result ^ (result >>> 13), 0xc2b2ae35);
  return (result ^ (result >>> 16)) >>> 0;
}
function dice(words) {
  let state = hash(words);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bell = (roll) => (roll() + roll() + roll() - 1.5) * 2; // near enough a normal spread, one wide

// ---- Days ----
const calendars = new Map(); // market → { days: [day numbers], at: Map }
function calendarOf(market, until) {
  if (!calendars.has(market.id)) calendars.set(market.id, { days: [], at: new Map(), next: FIRST });
  const calendar = calendars.get(market.id);
  for (; calendar.next <= until; calendar.next += 1) if (isTradingDay(market, calendar.next)) {
    calendar.at.set(calendar.next, calendar.days.length);
    calendar.days.push(calendar.next);
  }
  return calendar;
}
const books = new Map(); // instrument → its days so far: [{ open, close, vol }] in logarithms
function daysOf(instrument, count) {
  if (!books.has(instrument.id)) books.set(instrument.id, []);
  const book = books.get(instrument.id), market = marketById(instrument.market), { days } = calendars.get(market.id);
  const own = Math.sqrt(1 - instrument.with ** 2), target = (day) => Math.log(instrument.base) + (instrument.grows * (day - HOME)) / 365;
  for (let k = book.length; k < count; k += 1) {
    const day = days[k], roll = dice(`${instrument.id}:${day}`), shared = dice(`${market.id}:day:${day}`);
    // Quiet weeks and rough ones, and now and then a day nobody forgets.
    const spell = Math.sin(k / 9 + hash(market.id) % 7) * 0.22 + Math.sin(k / 23 + hash(instrument.id) % 11) * 0.26;
    const vol = instrument.vol * Math.exp(spell + bell(roll) * 0.2) * (shared() > 0.975 ? 1.9 : 1);
    const gapShare = market.always ? 0 : market.id === "world" ? (day - (days[k - 1] ?? day) > 1 ? 0.3 : 0.04) : 0.42;
    const mixed = () => instrument.with * bell(shared) + own * bell(roll);
    const before = k ? book[k - 1].close : target(day);
    const open = before + mixed() * vol * gapShare;
    book.push({ open, close: open + mixed() * vol * Math.sqrt(1 - gapShare ** 2) + 0.0035 * (target(day) - open), vol });
  }
  return book;
}

/** How lively each minute of a day is. Shares are busy at the bells; currencies follow the sun. */
const shapes = new Map();
function shapeOf(instrument, market) {
  const key = `${market.id}${instrument.early ? "+" : ""}`;
  if (!shapes.has(key)) {
    const n = minutesIn(market), shape = new Float64Array(n);
    for (let m = 0; m < n; m += 1) {
      if (market.id === "world") {
        const hour = (17 + m / 60) % 24; // New York's clock
        const hill = (middle, wide, high) => high * Math.exp(-((((hour - middle + 36) % 24 - 12) / wide) ** 2));
        shape[m] = 0.42 + hill(21, 2.6, instrument.early ? 0.95 : 0.32) + hill(3.6, 1.7, 0.85) + hill(9.6, 2.1, 1.35);
      } else if (market.always) shape[m] = 0.85 + 0.35 * Math.sin((m / n) * Math.PI * 2 - 1.8);
      else shape[m] = 0.72 + 1.7 * Math.exp(-m / 22) + 0.85 * Math.exp(-(n - m) / 24);
    }
    let sum = 0;
    for (const value of shape) sum += value * value;
    const part = new Float64Array(n); // how much of the day's movement is over by the end of each minute
    let run = 0;
    for (let m = 0; m < n; m += 1) {
      run += shape[m] ** 2 / sum;
      part[m] = run;
    }
    shapes.set(key, { step: shape.map((value) => value / Math.sqrt(sum)), part, shape });
  }
  return shapes.get(key);
}

const round = (instrument, value) => { const by = 10 ** instrument.places; return Math.round(value * by) / by; };

/** A day, minute by minute, whole: { o, h, l, c, v }. `each` is given every minute instead, when only a sum is wanted. */
function walk(instrument, k, each) {
  const market = marketById(instrument.market), day = calendars.get(market.id).days[k], { open, close, vol } = daysOf(instrument, k + 1)[k];
  const { step, part, shape } = shapeOf(instrument, market), n = step.length;
  const roll = dice(`${instrument.id}:${day}:min`), shared = dice(`${market.id}:${day}:min`), wick = dice(`${instrument.id}:${day}:wick`);
  const own = Math.sqrt(1 - instrument.with ** 2), wander = new Float64Array(n);
  let sum = 0;
  for (let m = 0; m < n; m += 1) {
    sum += step[m] * (instrument.with * bell(shared) + own * bell(roll));
    wander[m] = sum;
  }
  const by = 10 ** instrument.places, spread = vol * 0.92;
  let from = Math.round(Math.exp(open) * by) / by;
  for (let m = 0; m < n; m += 1) {
    const to = Math.round(Math.exp(open + (close - open) * part[m] + (wander[m] - part[m] * sum) * spread) * by) / by;
    const reach = to * step[m] * spread * 0.62, up = wick(), down = wick();
    const high = Math.round((Math.max(from, to) + reach * up * up) * by) / by, low = Math.round((Math.min(from, to) - reach * down * down) * by) / by;
    each(m, from, high, low, to, Math.round((shape[m] * (0.45 + up + (Math.abs(to - from) / (reach || 1)) * 0.5)) * 1000));
    from = to;
  }
}
const today = new Map(); // instrument → the day being traded, kept whole
function minutesOf(instrument, k) {
  const kept = today.get(instrument.id);
  if (kept?.k === k) return kept;
  const n = minutesIn(marketById(instrument.market)), day = { k, o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n), v: new Float64Array(n) };
  walk(instrument, k, (m, o, h, l, c, v) => { day.o[m] = o; day.h[m] = h; day.l[m] = l; day.c[m] = c; day.v[m] = v; });
  today.set(instrument.id, day);
  return day;
}

/** The minute going on now, `second` seconds in. By its end it has been to its high and its low, and is at its close. */
function within(instrument, [o, h, l, c], second, key) {
  const roll = dice(key), rises = c >= o ? roll() < 0.72 : roll() < 0.28;
  const first = 6 + Math.floor(roll() * 20), then = 32 + Math.floor(roll() * 20), [a, b] = rises ? [l, h] : [h, l];
  let [high, low, price] = [o, o, o];
  for (let s = 1; s <= second; s += 1) {
    const shake = (roll() - 0.5) * (h - l) * 0.34;
    if (s === first) price = a;
    else if (s === then) price = b;
    else {
      const [p, q, f] = s < first ? [o, a, s / first] : s < then ? [a, b, (s - first) / (then - first)] : [b, c, (s - then) / (59 - then)];
      price = s >= 59 ? c : round(instrument, Math.min(h, Math.max(l, p + (q - p) * f + shake)));
    }
    high = Math.max(high, price);
    low = Math.min(low, price);
  }
  return [o, high, low, price];
}

/** Where a market is at a moment: which day, and how many of its minutes are over. */
function placeOf(market, now) {
  const day = lastDay(market, now), calendar = calendarOf(market, day), parts = hoursOn(market, day);
  let [done, second, going] = [0, 0, false];
  for (const [from, to] of parts) {
    if (now >= to) done += (to - from) / MINUTE;
    else if (now >= from) {
      done += Math.floor((now - from) / MINUTE);
      second = Math.floor(((now - from) % MINUTE) / 1000);
      going = true;
    }
  }
  return { k: calendar.at.get(day), day, done, second, going };
}
/** The day being traded, as far as it has got: how many minutes there are, and the last of them as it stands. */
function sofar(instrument, now) {
  const place = placeOf(marketById(instrument.market), now), minutes = minutesOf(instrument, place.k), { o, h, l, c, v } = minutes, m = place.done;
  if (!place.going) return { ...place, minutes, count: m, last: null };
  const last = within(instrument, [o[m], h[m], l[m], c[m]], place.second, `${instrument.id}:${place.day}:${m}`);
  return { ...place, minutes, count: m, last: [...last, Math.round((v[m] * (place.second + 1)) / 60)] };
}

// ---- Bars ----
const merge = (bar, h, l, c, v) => { bar.h = Math.max(bar.h, h); bar.l = Math.min(bar.l, l); bar.c = c; bar.v += v; };
/** Gathers minutes into bars of `size`. Each part of the day starts a new one. */
function gather(market, day, size) {
  const parts = hoursOn(market, day), bars = [];
  let [part, start, bar, until] = [0, 0, null, 0];
  const add = (m, o, h, l, c, v) => {
    while (m - start >= market.hours[part][1] - market.hours[part][0]) { start += market.hours[part][1] - market.hours[part][0]; part += 1; until = 0; }
    if (!bar || m >= until) {
      const into = Math.floor((m - start) / size) * size;
      until = start + Math.min(into + size, market.hours[part][1] - market.hours[part][0]);
      bar = { t: parts[part][0] + into * MINUTE, o, h, l, c, v };
      bars.push(bar);
    } else merge(bar, h, l, c, v);
  };
  return { bars, add };
}
const finished = new Map(); // `${instrument}:${frame}` → days that are over: k → bars
const keep = (key) => { if (!finished.has(key)) { if (finished.size > 40) finished.delete(finished.keys().next().value); finished.set(key, new Map()); } return finished.get(key); };

function dayBar(instrument, k, days) {
  const kept = keep(`${instrument.id}:D`);
  if (!kept.has(k)) {
    const bar = { t: days[k] * DAY, o: 0, h: -Infinity, l: Infinity, c: 0, v: 0 };
    walk(instrument, k, (m, o, h, l, c, v) => { if (!m) bar.o = o; merge(bar, h, l, c, v); });
    kept.set(k, bar);
  }
  return kept.get(k);
}
const weekOf = (t) => Math.floor((t / DAY + 3) / 7); // Monday to Sunday
const monthOf = (t) => { const date = new Date(t); return date.getUTCFullYear() * 12 + date.getUTCMonth(); };

/**
 * The last bars of something, at least `want` of them where there are that many: [{ t, o, h, l, c, v }], oldest first. The
 * last is still going on while its market is open. `t` is when it began, or for days and longer, midnight UTC on that date.
 */
export function barsOf(id, frameId, now, want = 400) {
  const instrument = instrumentById(id), frame = frameById(frameId), market = marketById(instrument.market);
  const at = sofar(instrument, now), { k, day, minutes, count, last } = at, { days } = calendars.get(market.id);
  const { o, h, l, c, v } = minutes;
  if (frame.minutes) {
    const going = gather(market, day, frame.minutes);
    for (let m = 0; m < count; m += 1) going.add(m, o[m], h[m], l[m], c[m], v[m]);
    if (last) going.add(count, ...last);
    const kept = keep(`${id}:${frameId}`), lists = [going.bars];
    let have = going.bars.length;
    for (let i = k - 1; i >= 0 && have < want; i -= 1) {
      if (!kept.has(i)) {
        const whole = gather(market, days[i], frame.minutes);
        walk(instrument, i, whole.add);
        kept.set(i, whole.bars);
      }
      lists.push(kept.get(i));
      have += kept.get(i).length;
    }
    return lists.reverse().flat();
  }
  const now1 = { t: day * DAY, o: o[0], h: o[0], l: o[0], c: o[0], v: 0 };
  for (let m = 0; m < count; m += 1) merge(now1, h[m], l[m], c[m], v[m]);
  if (last) merge(now1, last[1], last[2], last[3], last[4]);
  const group = frameId === "W" ? weekOf : frameId === "M" ? monthOf : null, bars = [];
  let bar = null;
  for (let i = k; i >= 0; i -= 1) {
    const one = i === k ? now1 : dayBar(instrument, i, days);
    if (bar && group && group(bar.t) === group(one.t)) Object.assign(bar, { t: one.t, o: one.o, h: Math.max(bar.h, one.h), l: Math.min(bar.l, one.l), v: bar.v + one.v });
    else {
      if (bars.length >= want) break;
      bar = { ...one };
      bars.push(bar);
    }
  }
  return bars.reverse();
}

/** What it costs now, and how that is against the last day's close: { price, change, percent, high, low, open, before }. */
export function quoteOf(id, now) {
  const instrument = instrumentById(id), { k, minutes, count, last } = sofar(instrument, now), { o, h, l, c } = minutes;
  let [high, low] = [o[0], o[0]];
  for (let m = 0; m < count; m += 1) { if (h[m] > high) high = h[m]; if (l[m] < low) low = l[m]; }
  if (last) { high = Math.max(high, last[1]); low = Math.min(low, last[2]); }
  const price = last ? last[3] : c[count - 1], before = round(instrument, Math.exp(daysOf(instrument, k + 1)[k - 1].close));
  return { price, high, low, open: o[0], before, change: round(instrument, price - before), percent: (price / before - 1) * 100 };
}

/** A price written the way that market writes it. */
export const priced = (instrument, value) => value.toLocaleString("en-US", { minimumFractionDigits: instrument.places, maximumFractionDigits: instrument.places });
export const ALL_IDS = INSTRUMENTS.map(({ id }) => id);
