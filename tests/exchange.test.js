import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { drawFloor } from "../src/lib/exchange-draw.js";
import { EXCHANGE_COMPANIES, INITIAL_CASH, accountValue, advanceMarket, boardValue, buyShares, changeIn, closedEarly, createSimulation, isBlank, leadsOn, money, mostToBuy, nextPayday, normalizeSimulation, passDays, portfolioValue, positionFor, readShares, records, sellShares, settledOn } from "../src/lib/exchange-simulation.js";

const SEEDS = [0, 1, 77, 4211, 987654321];
const id = EXCHANGE_COMPANIES[0].id;

test("exchange: begins with ten invented companies, play money, and something in the paper", () => {
  for (const seed of SEEDS) {
    const state = createSimulation(seed);
    assert.equal(accountValue(state), INITIAL_CASH);
    assert.equal(boardValue(state), INITIAL_CASH);
    assert.ok(leadsOn(state, 1).length > 0, String(seed));
  }
  assert.equal(EXCHANGE_COMPANIES.length, 10);
  for (const { stories, basePrice, ticker } of EXCHANGE_COMPANIES) {
    assert.ok(ticker && basePrice > 0);
    assert.equal(stories.length, 4);
    for (const { lead, good, bad, also } of stories) {
      for (const words of [lead, good, bad]) assert.ok(words.length > 10 && !/['"]/.test(words), words);
      if (also) assert.ok(EXCHANGE_COMPANIES.some((company) => company.id === also.id), also.id);
    }
  }
});

test("exchange: the same seed is the same market, however its days go by", () => {
  const whole = advanceMarket(createSimulation(77), 30);
  let bit = createSimulation(77);
  for (let i = 0; i < 30; i += 1) bit = normalizeSimulation(JSON.parse(JSON.stringify(advanceMarket(bit))));
  assert.deepEqual(bit, whole);
  assert.notDeepEqual(advanceMarket(createSimulation(78), 30).prices, whole.prices);
});

test("exchange: every story printed is settled on the day it said, once, and moves the price its way", () => {
  let [right, all] = [0, 0];
  for (const seed of SEEDS) {
    let state = createSimulation(seed);
    for (let day = 1; day < 120; day += 1) {
      for (const lead of leadsOn(state, day)) {
        assert.ok(lead.due > day && lead.due - lead.start >= 2 && lead.due - lead.start <= 4);
        assert.equal(settledOn(state, lead.due).filter((item) => item.companyId === lead.companyId).length, 1);
      }
      state = advanceMarket(state);
      for (const { companyId, good } of settledOn(state, state.day)) {
        assert.equal(leadsOn(state, state.day).filter((lead) => lead.companyId === companyId).length, 0);
        all += 1;
        if (changeIn(state, companyId).change > 0 === good) right += 1;
      }
    }
  }
  assert.ok(right / all > 0.85, `${right} of ${all}`);
});

test("exchange: the Ledger is worth reading, and the rail is not", () => {
  const sum = { ledger: [0, 0], rail: [0, 0] };
  for (let seed = 1; seed < 120; seed += 1) {
    const found = records({ ...createSimulation(seed * 31), day: 60 });
    for (const source of ["ledger", "rail"]) { sum[source][0] += found[source].right; sum[source][1] += found[source].all; }
  }
  const [ledger, rail] = [sum.ledger, sum.rail].map(([good, all]) => good / all);
  assert.ok(ledger > 0.68 && ledger < 0.76, String(ledger));
  assert.ok(rail > 0.45 && rail < 0.55, String(rail));
});

test("exchange: one day is not like the one before it", () => {
  let [together, alone] = [0, 0];
  for (const seed of SEEDS) {
    const line = advanceMarket(createSimulation(seed), 85).history["blue-hour"];
    const moves = line.slice(1).map((price, at) => price / line[at] - 1);
    moves.forEach((move, at) => { alone += move * move; if (at) together += move * moves[at - 1]; });
  }
  assert.ok(Math.abs(together / alone) < 0.2, String(together / alone));
});

test("exchange: buying and selling take whole shares, real prices and only money you have", () => {
  const start = createSimulation(1);
  const { state, error } = buyShares(start, id, "10");
  assert.equal(error, null);
  assert.equal(state.cash, 9572);
  assert.equal(accountValue(state), INITIAL_CASH);
  assert.equal(portfolioValue(state), 428);
  for (const text of ["", "0", "-3", "1.5", "ten", "1e3", "99999999"]) {
    assert.equal(readShares(text), null, text);
    assert.match(buyShares(start, id, text).error, /whole number/);
  }
  assert.equal(readShares(" 1,200 "), 1200);
  assert.match(buyShares(start, id, 234).error, /\$10,015\.20, and you have \$10,000\.00/);
  assert.match(sellShares(state, id, 11).error, /enough shares/);
  const sold = sellShares(state, id, 10).state;
  assert.equal(sold.cash, INITIAL_CASH);
  assert.deepEqual(sold.positions, {});
  const all = buyShares(start, id, mostToBuy(start, id));
  assert.equal(all.error, null);
  assert.ok(all.state.cash < start.prices[id] && all.state.cash >= 0);
});

test("exchange: money left over is really left over, down to nothing", () => {
  const state = { ...createSimulation(1), cash: 42.8 };
  assert.equal(mostToBuy(state, id), 1);
  assert.equal(buyShares(state, id, 1).state.cash, 0);
});

test("exchange: some companies pay for being held, on the day they said", () => {
  let state = buyShares(createSimulation(1), id, 100).state;
  const day = nextPayday(state, EXCHANGE_COMPANIES[0]);
  while (state.day < day) state = advanceMarket(state);
  const [paid] = state.transactions.filter(({ side }) => side === "paid");
  assert.deepEqual([paid.day, paid.shares, paid.companyId], [day, 100, id]);
  assert.ok(Math.abs(state.cash - (INITIAL_CASH - 4280 + paid.total)) < 0.005);
  assert.equal(nextPayday(state, EXCHANGE_COMPANIES.find(({ pays }) => !pays)), null);
});

test("exchange: some days trading ends early, with four prices unchanged and two left blank", () => {
  let seen = 0;
  for (const seed of SEEDS) {
    let state = createSimulation(seed);
    for (let day = 2; day <= 150; day += 1) {
      state = advanceMarket(state);
      const early = closedEarly(state, day);
      if (!early) continue;
      seen += 1;
      assert.equal(new Set([...early.blank, ...early.still]).size, 6);
      for (const one of [...early.blank, ...early.still]) assert.equal(changeIn(state, one).change, 0);
      assert.ok(isBlank(state, early.blank[0]) && !isBlank(state, early.still[0]));
      assert.match(buyShares(state, early.blank[0], 1).error, /no price/);
      assert.ok(!closedEarly(state, day + 1));
    }
  }
  assert.ok(seen >= SEEDS.length);
});

test("exchange: letting days pass stops for news of what is held or watched, and never runs past five", () => {
  const start = createSimulation(77);
  assert.equal(passDays(start).state.day, 6);
  assert.equal(passDays(start).stopped, null);
  const watched = passDays({ ...start, watchlist: EXCHANGE_COMPANIES.map((company) => company.id) });
  assert.ok(watched.stopped && watched.state.day < 6);
});

test("exchange: a market saved before the trading floor carries on, with everything in it", () => {
  const old = { version: 1, seed: "sparetime-exchange", day: 640, cash: 812.5, prices: { [id]: 95.1 }, history: { [id]: [90, 95.1] }, positions: { [id]: { shares: 12, averagePrice: 44 }, gone: { shares: 4 } }, watchlist: [id, "gone"], transactions: [{ day: 3, companyId: id, side: "buy", shares: 12, price: 44, total: 528 }], events: [{ day: 4 }], paused: true };
  const state = normalizeSimulation(old);
  assert.deepEqual([state.day, state.cash, state.prices[id], state.watchlist], [640, 812.5, 95.1, [id]]);
  assert.deepEqual(state.positions, { [id]: { shares: 12, averagePrice: 44 } });
  assert.equal(state.transactions.length, 1);
  assert.deepEqual(state.worth, [accountValue(state)]);
  assert.equal(advanceMarket(state).day, 641);
});

test("exchange: nothing damaged gets in", () => {
  for (const value of [null, 4, [], {}, { version: 2 }, { version: 1, prices: 3 }]) assert.deepEqual(normalizeSimulation(value), createSimulation());
  const state = normalizeSimulation({ version: 1, prices: { [id]: "x" }, cash: -4, day: 1.5, positions: [], history: { [id]: "no" }, transactions: [null, { side: "steal" }], watchlist: 4, worth: ["a"] });
  assert.deepEqual(state, createSimulation());
});

test("exchange: long markets stay whole: 90 days of lines, real prices, money to the cent", () => {
  const state = advanceMarket(buyShares(createSimulation(4211), id, 50).state, 1500);
  assert.equal(state.worth.length, 90);
  assert.ok(state.transactions.length <= 200);
  for (const { id: one } of EXCHANGE_COMPANIES) {
    assert.equal(state.history[one].length, 90);
    assert.ok(state.prices[one] >= 0.25 && Number.isFinite(state.prices[one]));
  }
  assert.ok(Math.abs(state.cash * 100 - Math.round(state.cash * 100)) < 1e-4);
  assert.ok(JSON.stringify(state).length < 60000);
});

test("exchange: money is written the way people write it", () => {
  assert.deepEqual([10000, 0.5, -1234.5].map(money), ["$10,000.00", "$0.50", "−$1,234.50"]);
});

test("exchange: the floor draws for a new market, a long one, and a swinging bell; and it has no clock of its own", () => {
  const ctx = { fillStyle: "", fillRect: (...box) => assert.ok(box.every(Number.isFinite)) };
  const palette = { ink: "#000", soft: "#444", faint: "#888", surface: "#fff" };
  for (const state of [createSimulation(1), advanceMarket(createSimulation(1), 40)]) {
    for (const since of [null, 0, 900, 99999]) drawFloor(ctx, palette, { day: state.day, lines: EXCHANGE_COMPANIES.map((company) => state.history[company.id].slice(-14)), since }, 12);
  }
  for (const file of ["lib/exchange-store.js", "lib/exchange-simulation.js", "components/sparetime/programs/ExchangeProgram.jsx"]) assert.ok(!/setInterval|setTimeout/.test(readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8")), file);
});
