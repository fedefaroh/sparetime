import test from "node:test";
import assert from "node:assert/strict";
import { cleanAccount, close, freeIn, isOpen, isWaiting, madeBy, move, newsOf, openAccount, pictureOf, place, rateOf, settle, usual, worthOf, worthSince } from "../src/lib/exchange-account.js";
import { createSimulation } from "../src/lib/exchange-simulation.js";
import { savedWork } from "../src/lib/saved-work.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";
import { whatIsWaiting } from "../src/lib/home-waiting.js";
import { INSTRUMENTS } from "../src/lib/exchange-markets.js";
import { barsOf, quoteOf } from "../src/lib/exchange-prices.js";

const HOUR = 3600000, NOON = Date.parse("2026-12-29T16:07:23Z"); // a Tuesday; London and New York are both open
const order = (more = {}) => ({ of: "gold", side: "buy", put: 5000, at: null, stop: null, target: null, ...more });
const start = (more, at = NOON) => place(openAccount(100000, at), order(more), at, "a").account;

test("account: a trade sets its money aside, follows the price, and gives it all back at the end", () => {
  for (const { id: of } of INSTRUMENTS.filter(({ market }) => ["new-york", "world", "always", "london"].includes(market))) for (const side of ["buy", "sell"]) {
    const account = start({ of, side }), [trade] = account.trades, later = NOON + 600000, { price } = quoteOf(of, NOON);
    assert.ok(isOpen(trade) && trade.start.p === price, of);
    assert.ok(Math.abs(trade.size * price * rateOf(of, NOON) - 5000) < 0.01, `${of} is worth what was put in`);
    assert.equal(freeIn(account), 95000);
    assert.equal(worthOf(account, NOON), 100000);
    const way = quoteOf(of, later).price - price, made = madeBy(trade, later);
    assert.ok(Math.abs(made) < 0.01 || Math.sign(made) === Math.sign(way) * (side === "buy" ? 1 : -1), `${of} ${side}`);
    const { account: after, ended } = close(account, "a", later);
    assert.equal(ended.end.made, made);
    assert.equal(freeIn(after), Math.round((100000 + made) * 100) / 100);
    assert.equal(worthOf(after, later + HOUR), freeIn(after));
  }
});

test("account: stops, targets and waiting orders are dealt in the first minute that reaches them", () => {
  let checked = 0;
  for (const of of ["gold", "eur-usd", "ember", "harrow-steel", "tokyo-index"]) for (const side of ["buy", "sell"]) for (let day = 2; day < 14; day += 3) {
    const from = NOON - day * 24 * HOUR, bars = barsOf(of, "1m", NOON, 25000).filter(({ t }) => t > from), { price } = quoteOf(of, from), up = side === "buy" ? 1 : -1;
    const stop = price * (1 - up * 0.012), target = price * (1 + up * 0.015), placed = place(openAccount(10000, from), order({ of, side, stop, target }), from, "a").account;
    const [trade] = settle(placed, NOON).trades;
    if (isWaiting(placed.trades[0])) { assert.equal(trade.start.p, bars[0].o, "one asked for while it's shut is dealt as it opens"); continue; }
    const hit = bars.find(({ h, l }) => (up > 0 ? l <= stop || h >= target : h >= stop || l <= target));
    if (!hit) { assert.equal(trade.end, null); continue; }
    checked += 1;
    assert.ok(Math.abs(trade.end.t - hit.t) <= 60000, `${of} ${side} ${day}`);
    const stopped = up > 0 ? hit.l <= stop : hit.h >= stop;
    assert.equal(trade.end.why, stopped ? "stop" : "target");
    assert.ok(trade.end.p >= hit.l - 1e-9 && trade.end.p <= hit.h + 1e-9);
  }
  assert.ok(checked > 8, `${checked} reached one`);
});

test("account: looking every second or once a week later comes to the same thing", () => {
  const { price } = quoteOf("ember", NOON), first = start({ of: "ember", stop: price * 0.997, target: price * 1.002 });
  let often = first;
  for (let s = 1; s < 5400 && !often.trades[0].end; s += 1) { const next = settle(often, NOON + s * 1000); often = next === often ? { ...often, settled: NOON + s * 1000 } : next; }
  const once = settle(first, NOON + 7 * 24 * HOUR).trades[0], [seen] = often.trades;
  assert.ok(seen.end && once.end);
  assert.deepEqual([seen.end.why, seen.end.p], [once.end.why, once.end.p]);
  assert.ok(Math.abs(seen.end.t - once.end.t) <= 60000);
  assert.deepEqual(settle(settle(first, NOON + HOUR), NOON + 9 * HOUR).trades[0].end?.p, settle(first, NOON + 9 * HOUR).trades[0].end?.p);
});

test("account: an order waits for its price, from above or below, and can be taken back", () => {
  const { price } = quoteOf("ember", NOON);
  for (const by of [0.996, 1.004]) {
    const waiting = start({ of: "ember", at: price * by });
    assert.ok(isWaiting(waiting.trades[0]));
    assert.equal(freeIn(waiting), 95000);
    assert.equal(worthOf(waiting, NOON), 100000);
    const [trade] = settle(waiting, NOON + 5 * 24 * HOUR).trades;
    assert.ok(trade.start && Math.abs(trade.start.p / (price * by) - 1) < 0.002);
    assert.equal(freeIn(close(waiting, "a", NOON).account), 100000);
  }
});

test("account: what can't be right is refused in words, and nothing is lost by asking", () => {
  const { price } = quoteOf("gold", NOON), empty = openAccount(10000, NOON);
  for (const bad of [{ put: 0 }, { put: NaN }, { put: 10000.01 }, { at: 0 }, { stop: price * 1.01 }, { target: price * 0.99 }, { side: "sell", stop: price * 0.99 }, { side: "sell", target: price * 1.01 }]) assert.match(place(empty, order(bad), NOON, "a").error, /\w+\.$/);
  const night = Date.parse("2026-12-29T23:00:00Z"), held = start({ of: "harrow-steel" });
  assert.match(close(held, "a", night).error, /New York is closed/);
  assert.match(move(held, "a", { stop: 1e6 }, NOON).error, /below/);
  assert.equal(move(held, "a", { stop: 1 }, NOON).account.trades[0].stop, 1);
});

test("account: a sale can't lose more than was put in", () => {
  const [trade] = start({ of: "ember", side: "sell" }).trades, low = { ...trade, start: { ...trade.start, p: trade.start.p / 2.2 }, size: trade.size * 2.2, asked: NOON };
  const account = settle({ ...openAccount(100000, NOON), trades: [low] }, NOON + 60000);
  assert.deepEqual([account.trades[0].end.why, account.trades[0].end.made, freeIn(account)], ["out", -5000, 95000]);
});

test("account: its line begins with what it began with and ends with what it's worth, and news is only what you missed", () => {
  const { stop, target } = usual("gold", "buy", quoteOf("gold", NOON).price, NOON), account = settle(start({ stop, target }), NOON + 9 * 24 * HOUR), end = NOON + 9 * 24 * HOUR, line = worthSince(account, end);
  assert.equal(line[0].worth, 100000);
  assert.equal(line.at(-1).worth, worthOf(account, end));
  assert.equal(newsOf(account).length, account.trades[0].end ? 1 : 0);
  assert.equal(newsOf({ ...account, looked: end }).length, 0);
  for (const { id } of INSTRUMENTS) for (const side of ["buy", "sell"]) { const { price } = quoteOf(id, NOON), near = usual(id, side, price, NOON); assert.ok(!place(openAccount(10000, NOON), order({ of: id, side, ...near }), NOON, "x").error, id); }
});

test("account: every trade's picture has the trade in it", () => {
  for (const hours of [0.01, 1, 9, 70, 800]) {
    const account = start({ of: "ember" }), now = NOON + hours * HOUR, ended = close(account, "a", now).ended;
    for (const trade of [account.trades[0], ended]) { const { bars } = pictureOf(trade, now); assert.ok(bars.length > 20 && bars.length <= 50 && bars[0].t <= trade.start.t && bars.at(-1).t + 32 * 24 * HOUR > now, `${hours}`); }
  }
});

test("account: what's kept comes back the same, and nothing damaged gets in", () => {
  const account = settle(start({ stop: 1, target: 90000 }), NOON + 1000);
  assert.deepEqual(cleanAccount(JSON.parse(JSON.stringify(account))), account);
  for (const bad of [null, 3, {}, { version: 2 }, { version: 1, began: -5, opened: 1 }]) assert.equal(cleanAccount(bad), null);
  assert.deepEqual(cleanAccount({ ...account, trades: [null, {}, { ...account.trades[0], of: "?" }, { ...account.trades[0], start: { t: 1 } }, account.trades[0], account.trades[0]] }).trades, account.trades);
});

test("account: Settings and Home say what's kept, and an old market is still spoken for", () => {
  const market = JSON.stringify({ ...createSimulation(7), day: 3 }), account = JSON.stringify(start({})), floor = JSON.stringify({ version: 1, watching: ["gold"] });
  const line = (kept) => savedWork((key) => kept[key] ?? null).find(({ program }) => program.id === "exchange")?.line;
  const [MARKET, FLOOR, ACCOUNT] = SAVED_DATA.exchange.keys;
  assert.equal(line({}), undefined);
  assert.equal(line({ [FLOOR]: JSON.stringify({ version: 1 }) }), undefined);
  assert.match(line({ [MARKET]: market }), /^The valley’s market, on day \d+$/);
  assert.equal(line({ [ACCOUNT]: account }), "Your trading account");
  assert.match(line({ [MARKET]: market, [ACCOUNT]: account, [FLOOR]: floor }), /^Your trading account, your charts and the valley’s market, on day \d+$/);
  assert.match(JSON.stringify(whatIsWaiting("day", [{ id: "exchange", category: "everyday" }], (key) => ({ [ACCOUNT]: account })[key] ?? null, "exchange")), /[Oo]ne trade open\./);
});
