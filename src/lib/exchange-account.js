// The trading account: play money, put into trades on the simulated markets. A trade sets its money aside, and what it has
// made or lost follows the price. Buying makes money when the price goes up, selling when it goes down. Nothing is borrowed, so a
// trade can't lose more than was put into it. Orders, stops and targets are worked out from the prices themselves, minute by
// minute, so they do what they should have done while nobody was looking. No React.
import { frameLength } from "./exchange-chart.js";
import { hoursOn, instrumentById, marketById, statusOf } from "./exchange-markets.js";
import { FRAMES, barsOf, quoteOf } from "./exchange-prices.js";

const MINUTE = 60000, DAY = 86400000;
export const BEGINS = Object.freeze([10000, 25000, 100000]);
export const LEAST = 1; // dollars in a trade
export const MOST_OPEN = 40; // trades open or waiting at once
const MOST_KEPT = 500; // finished ones; older ones are added up into `past`
export const WHY = Object.freeze({ you: "Closed by you", stop: "Reached its stop", target: "Reached its target", out: "Lost all that was put in" });

export const cents = (value) => Math.round(value * 100) / 100;
export const dollars = (value) => `${value < 0 ? "−" : ""}$${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const signed = (value) => (cents(value) === 0 ? "$0.00" : `${value > 0 ? "+" : "−"}${dollars(Math.abs(value))}`);

/** How much of what was put in: "2.31% up", or "0.00%". */
export const partOf = (made, put) => { const by = Math.abs((made / put) * 100).toFixed(2); return by === "0.00" ? "0.00%" : `${by}% ${made < 0 ? "down" : "up"}`; };

/** What one of whatever `id` is priced in is worth in dollars. */
export function rateOf(id, time) {
  const { market } = instrumentById(id);
  if (id === "usd-jpy" || market === "tokyo") return 1 / quoteOf("usd-jpy", time).price;
  if (market === "hong-kong") return 1 / 7.8;
  if (market === "london") return quoteOf("gbp-usd", time).price / (id === "london-index" ? 1 : 100); // shares there are priced in pence
  return id === "coffee" ? 0.01 : 1;
}

const way = ({ side }) => (side === "buy" ? 1 : -1);
export const isOpen = (trade) => trade.start !== null && trade.end === null;
export const isWaiting = (trade) => trade.start === null;
/** What a trade has made at a price: never less than losing all of it. */
const madeAt = (trade, price, rate) => cents(Math.max(-trade.put, way(trade) * (price - trade.start.p) * trade.size * rate));
export const madeBy = (trade, now) => (trade.end ? trade.end.made : trade.start ? madeAt(trade, quoteOf(trade.of, now).price, rateOf(trade.of, now)) : 0);
/** What it would make if it ended at `price`, from `entry`, with `put` in it. For the slip, before there's a trade. */
export const wouldMake = (side, put, entry, price) => cents(Math.max(-put, (way({ side }) * (price - entry) * put) / entry));

const over = (account) => account.past + account.trades.reduce((sum, { end }) => sum + (end ? end.made : 0), 0);
/** What isn't in a trade or promised to one. */
export const freeIn = (account) => cents(account.began + over(account) - account.trades.reduce((sum, { put, end }) => sum + (end ? 0 : put), 0));
export const worthOf = (account, now) => cents(account.began + over(account) + account.trades.reduce((sum, trade) => sum + (isOpen(trade) ? madeBy(trade, now) : 0), 0));

/** What the account was worth at a moment in the past. */
export function worthAt(account, t) {
  const made = account.trades.reduce((sum, trade) => (!trade.start || trade.start.t > t ? sum : sum + (trade.end && trade.end.t <= t ? trade.end.made : madeAt(trade, quoteOf(trade.of, t).price, rateOf(trade.of, t)))), 0);
  return cents(account.began + account.past + made);
}
/** What it was worth at up to `count` moments since `since`, or since it was opened: [{ t, worth }]. */
export function worthSince(account, now, count = 80, since = 0) {
  const from = Math.min(now, Math.max(account.opened, since)), long = Math.max(1, now - from), many = Math.max(2, Math.min(count, Math.ceil(long / MINUTE) + 1));
  return Array.from({ length: many }, (_, i) => {
    const t = i === many - 1 ? now : Math.round(from + (long * i) / (many - 1));
    return { t, worth: worthAt(account, t) };
  });
}
/** Where the account's money is: what's free, promised to orders, and in each market. Parts of the whole, largest first. */
export function spreadOf(account, now) {
  const all = new Map([["Free", freeIn(account)]]), add = (name, much) => all.set(name, (all.get(name) ?? 0) + much);
  for (const trade of account.trades) if (!trade.end) add(isWaiting(trade) ? "Waiting orders" : marketById(instrumentById(trade.of).market).name, trade.put + madeBy(trade, now));
  const whole = [...all.values()].reduce((sum, much) => sum + much, 0);
  return [...all].filter(([, much]) => much > 0).map(([name, much]) => ({ name, much: cents(much), part: much / whole })).sort((a, b) => b.much - a.much);
}

// ---- What the prices did to a trade ----
const begin = (trade, p, t) => ({ ...trade, start: { t, p }, size: trade.put / (p * rateOf(trade.of, t)) });
const finish = (trade, p, t, why) => ({ ...trade, end: { t, p, why, made: why === "out" ? -trade.put : madeAt(trade, p, rateOf(trade.of, t)) } });
/** Whether a price was reached in a bar, and what it was dealt at: a price jumped over is dealt at where it landed. */
const reach = (level, up, { o, h, l }) => (up ? (h >= level ? Math.max(o, level) : null) : l <= level ? Math.min(o, level) : null);
function exits(trade) {
  const rise = trade.side === "buy", list = [];
  if (!rise) list.push(["out", trade.start.p * 2, true]);
  if (trade.stop !== null) list.unshift(["stop", trade.stop, !rise]);
  if (trade.target !== null) list.push(["target", trade.target, rise]);
  return list; // the stop comes first, so when a minute holds both it's taken as the worse of the two
}
/** One bar's effect on a trade. A trade that begins in a bar can only end in it if the bar's close says so. */
function through(trade, bar, t) {
  if (isWaiting(trade)) {
    const p = trade.at === null ? bar.o : reach(trade.at, trade.above, bar);
    if (p === null) return trade;
    const begun = begin(trade, p, t);
    return through(begun, { o: bar.c, h: bar.c, l: bar.c, c: bar.c }, t);
  }
  for (const [why, level, up] of exits(trade)) { const p = reach(level, up, bar); if (p !== null) return finish(trade, p, t, why); }
  return trade;
}
const touched = (trade, bar) => (isWaiting(trade) ? trade.at === null || reach(trade.at, trade.above, bar) !== null : exits(trade).some(([, level, up]) => reach(level, up, bar) !== null));

/** Takes one trade from `from` to `to`, through every minute its market was open. */
function follow(trade, from, to) {
  const { of } = trade, market = marketById(instrumentById(of).market), many = Math.ceil((to - from) / DAY) + 3;
  let now = trade;
  for (const day of barsOf(of, "D", to, many)) {
    const parts = hoursOn(market, day.t / DAY), first = parts[0][0], last = parts.at(-1)[1];
    if (last <= from || first > to) continue;
    if (first >= from && last <= to && !touched(now, day)) continue;
    const bars = barsOf(of, "1m", Math.min(to, last - 1), 1500);
    for (const bar of bars) {
      if (bar.t + MINUTE <= from || bar.t < first) continue;
      let seen = bar;
      if (bar.t < from) {
        // Part of this minute was over already: only what's new in it counts.
        const was = barsOf(of, "1m", from, 1).at(-1);
        if (was.t === bar.t) seen = { o: was.c, c: bar.c, h: bar.h > was.h ? bar.h : Math.max(was.c, bar.c), l: bar.l < was.l ? bar.l : Math.min(was.c, bar.c) };
      }
      now = through(now, seen, Math.min(to, Math.max(from, bar.t + MINUTE - 1000)));
      if (now.end) return now;
    }
  }
  return now;
}

/** The account as it stands at `now`. The same one comes back when nothing has happened to it. */
export function settle(account, now) {
  if (now <= account.settled) return account;
  let changed = false;
  const trades = account.trades.map((trade) => {
    if (trade.end) return trade;
    const next = follow(trade, Math.max(account.settled, trade.asked), now);
    if (next !== trade) changed = true;
    return next;
  });
  return changed ? trim({ ...account, trades, settled: now }) : account;
}
/** Only so many finished trades are kept one by one. What the oldest made is added up. */
function trim(account) {
  const done = account.trades.filter(({ end }) => end);
  if (done.length <= MOST_KEPT) return account;
  const gone = new Set([...done].sort((a, b) => a.end.t - b.end.t).slice(0, done.length - MOST_KEPT));
  return { ...account, past: cents(account.past + [...gone].reduce((sum, { end }) => sum + end.made, 0)), trades: account.trades.filter((trade) => !gone.has(trade)) };
}

// ---- What a person does ----
export const openAccount = (began, now) => ({ version: 1, began, opened: now, settled: now, looked: now, past: 0, trades: [] });

/** What's wrong with a stop or a target, in words, or null. */
export function wrongWith({ side, stop, target }, entry) {
  const rise = side === "buy";
  if (stop !== null && !(stop > 0 && (rise ? stop < entry : stop > entry))) return `The stop goes ${rise ? "below" : "above"} the price, where the trade is losing.`;
  if (target !== null && !(target > 0 && (rise ? target > entry : target < entry))) return `The target goes ${rise ? "above" : "below"} the price, where the trade is winning.`;
  return null;
}
/** `order` is { of, side, put, at, stop, target }; `at` null deals now, or when the market opens. Gives { account, id } or { error }. */
export function place(before, order, now, id) {
  const account = settle(before, now), { of, side, put, at, stop, target } = order, { price } = quoteOf(of, now), entry = at ?? price;
  if (!(put >= LEAST)) return { error: `Put in at least ${dollars(LEAST)}.` };
  if (cents(put) > freeIn(account)) return { error: `You have ${dollars(freeIn(account))} free.` };
  if (at !== null && !(at > 0)) return { error: "Write the price to wait for." };
  if (account.trades.filter(({ end }) => !end).length >= MOST_OPEN) return { error: `That’s ${MOST_OPEN} trades at once. Close one first.` };
  const error = wrongWith(order, entry);
  if (error) return { error };
  const asked = { id, of, side, put: cents(put), asked: now, at, above: at !== null && at > price, stop, target, size: 0, start: null, end: null };
  const trade = at === price || (at === null && statusOf(marketById(instrumentById(of).market), now).open) ? begin(asked, price, now) : asked;
  return { account: { ...account, settled: now, trades: [...account.trades, trade] }, id };
}
/** Moves a trade's stop or target, or a waiting one's price. */
export function move(before, id, change, now) {
  const account = settle(before, now), trade = account.trades.find((one) => one.id === id);
  if (!trade || trade.end) return { error: "That trade is over." };
  const next = { ...trade, ...change }, { price } = quoteOf(trade.of, now);
  if (isWaiting(trade) && next.at !== null) next.above = next.at > price;
  const error = wrongWith(next, isOpen(trade) ? price : next.at ?? price);
  return error ? { error } : { account: { ...account, settled: now, trades: account.trades.map((one) => (one === trade ? next : one)) } };
}
/** Ends an open trade at the price now, or takes back one that's waiting. An open one can only end while its market is open. */
export function close(before, id, now) {
  const account = settle(before, now), trade = account.trades.find((one) => one.id === id);
  if (!trade || trade.end) return { error: "That trade is over." };
  if (isWaiting(trade)) return { account: { ...account, settled: now, trades: account.trades.filter((one) => one !== trade) } };
  if (!statusOf(marketById(instrumentById(trade.of).market), now).open) return { error: `${marketById(instrumentById(trade.of).market).name} is closed. It can end when that opens.` };
  const ended = finish(trade, quoteOf(trade.of, now).price, now, "you");
  return { account: trim({ ...account, settled: now, trades: account.trades.map((one) => (one === trade ? ended : one)) }), ended };
}
/** Trades that ended by themselves since the account was last looked at. */
export const newsOf = (account) => account.trades.filter(({ end }) => end && end.why !== "you" && end.t > account.looked);

/** A stop and a target to begin from: a good part of a usual day's move away, on the right sides. */
export function usual(of, side, entry, now) {
  const days = barsOf(of, "D", now, 12).slice(0, -1), by = (days.reduce((sum, { h, l, c }) => sum + (h - l) / c, 0) / days.length) * entry * 0.5, { places } = instrumentById(of), up = side === "buy" ? 1 : -1;
  return { stop: Number((entry - up * by).toFixed(places)), target: Number((entry + up * by * 1.6).toFixed(places)) };
}

/** The bars that show a whole trade in a small picture: about `want` of them, with a little before it. */
export function pictureOf(trade, now, want = 50) {
  const from = trade.start?.t ?? trade.asked, to = trade.end?.t ?? now, length = (id) => frameLength(id);
  const { id: frame } = FRAMES.find(({ id }) => (to - from) / length(id) <= want * 0.8) ?? FRAMES.at(-1);
  const bars = barsOf(trade.of, frame, Math.min(now, to + length(frame) * 6), want).slice(-want);
  return { frame, bars };
}

// ---- What's saved ----
const isPlace = (value) => value !== null && typeof value === "object" && Number.isFinite(value.t) && Number.isFinite(value.p) && value.p > 0;
const price = (value) => (Number.isFinite(value) && value > 0 ? value : null);
function cleanTrade(one) {
  if (one === null || typeof one !== "object" || typeof one.id !== "string" || !instrumentById(one.of) || !["buy", "sell"].includes(one.side) || !(Number.isFinite(one.put) && one.put > 0) || !Number.isFinite(one.asked)) return null;
  const start = isPlace(one.start) && one.size > 0 && Number.isFinite(one.size) ? { t: one.start.t, p: one.start.p } : null;
  if (one.start && !start) return null;
  const end = start && isPlace(one.end) && Object.hasOwn(WHY, one.end.why) && Number.isFinite(one.end.made) ? { t: one.end.t, p: one.end.p, why: one.end.why, made: Math.max(-one.put, one.end.made) } : null;
  return { id: one.id, of: one.of, side: one.side, put: one.put, asked: one.asked, at: price(one.at), above: one.above === true, stop: price(one.stop), target: price(one.target), size: start ? one.size : 0, start, end };
}
/** Whatever was saved, or null when there's no account in it. */
export function cleanAccount(value) {
  if (value === null || typeof value !== "object" || value.version !== 1 || !(Number.isFinite(value.began) && value.began > 0) || !Number.isFinite(value.opened)) return null;
  const seen = new Set(), trades = (Array.isArray(value.trades) ? value.trades : []).map(cleanTrade).filter((one) => one && !seen.has(one.id) && seen.add(one.id));
  const time = (one) => (Number.isFinite(one) ? one : value.opened);
  return { version: 1, began: value.began, opened: value.opened, settled: time(value.settled), looked: time(value.looked), past: Number.isFinite(value.past) ? value.past : 0, trades };
}
