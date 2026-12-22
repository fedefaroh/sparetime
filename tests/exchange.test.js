import test from "node:test";
import assert from "node:assert/strict";
import { EXCHANGE_COMPANIES, INITIAL_CASH, accountValue, advanceMarket, buyShares, createSimulation, portfolioValue, positionFor, sellShares } from "../src/lib/exchange-simulation.js";

test("Exchange starts with ten fictional companies and a virtual balance", () => {
  const state = createSimulation("test-seed");
  assert.equal(EXCHANGE_COMPANIES.length, 10);
  assert.equal(state.cash, INITIAL_CASH);
  assert.equal(accountValue(state), INITIAL_CASH);
  assert.ok(EXCHANGE_COMPANIES.every((company) => company.ticker && company.basePrice > 0));
});

test("Exchange advances deterministic market history and records events", () => {
  const first = advanceMarket(createSimulation("test-seed"), 4);
  const second = advanceMarket(createSimulation("test-seed"), 4);
  assert.deepEqual(first.prices, second.prices);
  assert.equal(first.day, 5);
  assert.ok(first.events.length > 0);
  assert.ok(Object.values(first.history).every((history) => history.length > 1));
});

test("Exchange validates simulated purchases and sales", () => {
  const id = EXCHANGE_COMPANIES[0].id;
  const bought = buyShares(createSimulation("test-seed"), id, 2);
  assert.equal(bought.error, null);
  assert.equal(positionFor(bought.state, id).shares, 2);
  assert.ok(portfolioValue(bought.state) > 0);
  const sold = sellShares(bought.state, id, 1);
  assert.equal(sold.error, null);
  assert.equal(positionFor(sold.state, id).shares, 1);
  assert.match(sellShares(sold.state, id, 5).error, /enough shares/);
});
