// The market: ten invented companies and play money. A day ends when the bell is rung, and
// not before. Everything the market does follows from its seed and the day, so the news is
// never made up afterward: a story is printed with a question and a day it will be settled
// by, and that is the day the price moves. No React.
import { EXCHANGE_COMPANIES } from "./exchange-companies.js";

export { EXCHANGE_COMPANIES };
export const EXCHANGE_KEY = "sparetime.exchange.simulation";
export const EXCHANGE_VERSION = 1;
export const INITIAL_CASH = 10000;
export const MAX_HISTORY = 90;
export const MOST_SHARES = 1_000_000;
const TURN = 10; // each company has one story, and may pay out once, in every ten days

const COMPANY_MAP = new Map(EXCHANGE_COMPANIES.map((company) => [company.id, company]));
export const companyById = (id) => COMPANY_MAP.get(id) ?? null;
const forEach = (value) => Object.fromEntries(EXCHANGE_COMPANIES.map((company) => [company.id, value(company)]));

const cents = (value) => Math.round(value * 100) / 100;
const roundPrice = (value) => Math.max(0.25, cents(value));
const amount = (value) => Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (value) => `${value < 0 ? "−" : ""}$${amount(value)}`;

/** A number from 0 up to 1 that is always the same for the same seed and words. */
function chance(seed, words) {
  let result = (Number(seed) >>> 0) ^ 2166136261;
  for (const character of words) result = Math.imul(result ^ character.charCodeAt(0), 16777619) >>> 0;
  // Stirred again, or two days next to each other would come out nearly the same.
  result = Math.imul(result ^ (result >>> 16), 0x85ebca6b) >>> 0;
  result = Math.imul(result ^ (result >>> 13), 0xc2b2ae35) >>> 0;
  return ((result ^ (result >>> 16)) >>> 0) / 4294967296;
}
const swing = (seed, words) => chance(seed, words) * 2 - 1;
const shuffled = (seed, words, list) => list.map((item, at) => [chance(seed, `${words}:${at}`), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

// ---- The news ----
const orders = new Map(); // the companies' order through a turn, for each seed seen
const orderOf = (seed) => {
  if (!orders.has(seed)) orders.set(seed, shuffled(seed, "order", EXCHANGE_COMPANIES.map(({ id }) => id)));
  return orders.get(seed);
};
/**
 * A company's story in one turn of ten days: { companyId, start, due, source, hopeful, good, size, story }.
 * The Ledger checks what it prints and is right about seven times in ten; the rail is right half the time.
 */
function storyIn(seed, id, turn) {
  const words = `${id}:${turn}`;
  const { stories } = companyById(id);
  const start = turn * TURN + orderOf(seed).indexOf(id) + Math.floor(chance(seed, `${words}:start`) * 3);
  const source = chance(seed, `${words}:source`) < 0.62 ? "ledger" : "rail";
  const hopeful = chance(seed, `${words}:hopeful`) < 0.53;
  const right = chance(seed, `${words}:right`) < (source === "ledger" ? 0.72 : 0.5);
  const round = Math.floor(turn / stories.length); // every story once before any comes back
  const order = shuffled(seed, `${id}:stories:${round}`, stories);
  return {
    companyId: id,
    start,
    due: start + 2 + Math.floor(chance(seed, `${words}:due`) * 3),
    source,
    hopeful,
    good: hopeful === right,
    size: 0.03 + chance(seed, `${words}:size`) * 0.035,
    story: order[turn - round * stories.length],
  };
}
const storiesNear = (seed, day) => {
  const turn = Math.floor(day / TURN);
  return EXCHANGE_COMPANIES.flatMap(({ id }) => [turn - 1, turn].map((at) => storyIn(seed, id, at)));
};
/** What is still being waited for on a day, the soonest settled first. */
export const leadsOn = ({ seed }, day) => storiesNear(seed, day).filter(({ start, due }) => start <= day && day < due).sort((a, b) => a.due - b.due || b.start - a.start);
/** What was settled overnight, for a day's paper. */
export const settledOn = ({ seed }, day) => (day > 1 ? storiesNear(seed, day).filter(({ due }) => due === day) : []);

/** How often each source has been right about what was settled in the last `most` days. */
export function records(state, most = 60) {
  const found = { ledger: { right: 0, all: 0 }, rail: { right: 0, all: 0 } };
  for (let day = Math.max(2, state.day - most + 1); day <= state.day; day += 1) {
    for (const { source, hopeful, good } of settledOn(state, day)) {
      found[source].all += 1;
      if (hopeful === good) found[source].right += 1;
    }
  }
  return found;
}

/** What the news does to each company's price on a day. */
function newsOn(seed, day) {
  const moved = {};
  for (const { companyId, good, size, story } of settledOn({ seed }, day)) {
    const by = good ? size : -size;
    moved[companyId] = (moved[companyId] ?? 0) + by;
    if (story.also) moved[story.also.id] = (moved[story.also.id] ?? 0) + by * 0.35 * story.also.way;
  }
  return moved;
}

// Now and then trading ends before the closing bell. Four prices don't change, and two are
// left blank until the next morning. (See "The Market Closed Early", on the Internet.)
export function closedEarly({ seed }, day) {
  const gap = 34;
  if (day < 12 || day % gap !== 12 + Math.floor(chance(seed, "early") * 20)) return null;
  const news = newsOn(seed, day);
  const quiet = shuffled(seed, `early:${day}`, EXCHANGE_COMPANIES.map(({ id }) => id).filter((id) => !(id in news)));
  return quiet.length < 6 ? null : { blank: quiet.slice(0, 2), still: quiet.slice(2, 6) };
}
export const isBlank = (state, id) => Boolean(closedEarly(state, state.day)?.blank.includes(id));

/** Whether a company pays out on a day, and the day it next will. */
const paysOn = (company, day) => company.pays > 0 && day > 1 && day % TURN === EXCHANGE_COMPANIES.indexOf(company);
export function nextPayday({ day }, company) {
  if (!company.pays) return null;
  let next = day + 1;
  while (!paysOn(company, next)) next += 1;
  return next;
}

// ---- The book ----
export function createSimulation(seed = 0) {
  return { version: EXCHANGE_VERSION, seed, day: 1, cash: INITIAL_CASH, prices: forEach(({ basePrice }) => basePrice), history: forEach(({ basePrice }) => [basePrice]), positions: {}, watchlist: [], transactions: [], worth: [INITIAL_CASH] };
}
export const newSeed = () => Math.floor(Math.random() * 4294967295) + 1;

const isCount = (value) => Number.isSafeInteger(value) && value > 0;
const isMoney = (value) => Number.isFinite(value) && value >= 0;
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
/** Saved data → a market that makes sense, keeping everything in it that does. */
export function normalizeSimulation(value) {
  if (!isObject(value) || value.version !== EXCHANGE_VERSION || !isObject(value.prices)) return createSimulation();
  const base = createSimulation(isCount(value.seed) ? value.seed : 0);
  const prices = forEach(({ id, basePrice }) => (isMoney(value.prices[id]) && value.prices[id] >= 0.25 ? value.prices[id] : basePrice));
  const state = {
    ...base,
    day: isCount(value.day) ? value.day : 1,
    cash: isMoney(value.cash) ? value.cash : INITIAL_CASH,
    prices,
    history: forEach(({ id }) => {
      const kept = Array.isArray(value.history?.[id]) ? value.history[id].filter(isMoney).slice(-MAX_HISTORY) : [];
      return kept.at(-1) === prices[id] ? kept : [prices[id]];
    }),
    positions: Object.fromEntries(
      Object.entries(isObject(value.positions) ? value.positions : {})
        .filter(([id, held]) => COMPANY_MAP.has(id) && isCount(held?.shares))
        .map(([id, { shares, averagePrice }]) => [id, { shares, averagePrice: isMoney(averagePrice) ? averagePrice : prices[id] }]),
    ),
    watchlist: Array.isArray(value.watchlist) ? [...new Set(value.watchlist)].filter((id) => COMPANY_MAP.has(id)) : [],
    transactions: (Array.isArray(value.transactions) ? value.transactions : [])
      .filter((one) => isObject(one) && COMPANY_MAP.has(one.companyId) && ["buy", "sell", "paid"].includes(one.side) && isCount(one.day) && isCount(one.shares) && isMoney(one.price) && isMoney(one.total))
      .slice(-200),
  };
  const worth = Array.isArray(value.worth) ? value.worth.filter(isMoney).slice(-MAX_HISTORY) : [];
  return { ...state, worth: worth.length ? worth : [accountValue(state)] };
}

export const positionFor = (state, id) => state.positions[id] ?? { shares: 0, averagePrice: 0 };
export const holdings = (state) => EXCHANGE_COMPANIES.filter(({ id }) => positionFor(state, id).shares > 0);
export const portfolioValue = (state) => cents(EXCHANGE_COMPANIES.reduce((total, { id }) => total + positionFor(state, id).shares * state.prices[id], 0));
export const accountValue = (state) => cents(state.cash + portfolioValue(state));
/** What the opening money would be worth now, had it bought a little of everything on the first day. */
export const boardValue = (state) => cents((INITIAL_CASH * EXCHANGE_COMPANIES.reduce((sum, { id, basePrice }) => sum + state.prices[id] / basePrice, 0)) / EXCHANGE_COMPANIES.length);

/** { change, percent } since the day before. */
export function changeIn(state, id) {
  const before = state.history[id].at(-2) ?? state.prices[id];
  return { change: cents(state.prices[id] - before), percent: (state.prices[id] / before - 1) * 100 };
}

/** Rings the bell: the day ends, and the next morning's prices go up. */
export function advanceMarket(value, days = 1) {
  let state = value;
  for (let step = 0; step < days; step += 1) {
    const day = state.day + 1;
    const mood = swing(state.seed, `market:${day}`) * 0.008;
    const news = newsOn(state.seed, day);
    const early = closedEarly(state, day);
    const held = new Set(early ? [...early.blank, ...early.still] : []);
    const prices = forEach(({ id, trend, volatility }) => (held.has(id) ? state.prices[id] : roundPrice(state.prices[id] * (1 + trend + mood + swing(state.seed, `${id}:${day}`) * volatility * 0.7 + (news[id] ?? 0)))));
    const paid = EXCHANGE_COMPANIES.filter((company) => paysOn(company, day) && positionFor(state, company.id).shares > 0).map(({ id, pays }) => {
      const { shares } = positionFor(state, id);
      const price = Math.max(0.01, cents(prices[id] * pays));
      return { day, companyId: id, side: "paid", shares, price, total: cents(price * shares) };
    });
    state = {
      ...state,
      day,
      prices,
      cash: cents(paid.reduce((cash, { total }) => cash + total, state.cash)),
      history: forEach(({ id }) => [...state.history[id], prices[id]].slice(-MAX_HISTORY)),
      transactions: [...state.transactions, ...paid].slice(-200),
    };
    state.worth = [...state.worth, accountValue(state)].slice(-MAX_HISTORY);
  }
  return state;
}

const concerns = (state, id) => positionFor(state, id).shares > 0 || state.watchlist.includes(id);
/** Rings the bell up to `most` times, stopping at a morning with news of a company held or watched. */
export function passDays(value, most = 5) {
  let state = value;
  for (let step = 0; step < most; step += 1) {
    state = advanceMarket(state);
    const news = [...settledOn(state, state.day), ...leadsOn(state, state.day).filter(({ start }) => start === state.day)].find(({ companyId }) => concerns(state, companyId));
    if (news) return { state, stopped: news.companyId };
  }
  return { state, stopped: null };
}

/** What was typed as a number of shares, or null: whole numbers only. */
export function readShares(text) {
  const plain = String(text).trim().replaceAll(",", "");
  return /^\d{1,7}$/.test(plain) && Number(plain) > 0 && Number(plain) <= MOST_SHARES ? Number(plain) : null;
}
export const mostToBuy = (state, id) => Math.min(MOST_SHARES, Math.floor(cents(state.cash) / state.prices[id] + 1e-9));

function trade(state, companyId, quantity, side) {
  const company = companyById(companyId);
  const shares = readShares(quantity);
  if (!company || !shares) return { state, error: "Enter a whole number of shares." };
  if (isBlank(state, companyId)) return { state, error: "There is no price for this today." };
  const price = state.prices[companyId];
  const total = cents(price * shares);
  const held = positionFor(state, companyId);
  if (side === "buy" && total > state.cash) return { state, error: `That comes to ${money(total)}, and you have ${money(state.cash)}.` };
  if (side === "buy" && held.shares + shares > MOST_SHARES) return { state, error: "That’s more shares than there are." };
  if (side === "sell" && shares > held.shares) return { state, error: held.shares ? `You don’t have enough shares: only ${held.shares.toLocaleString("en-US")}.` : "You don’t have enough shares: none, so far." };
  const left = side === "buy" ? held.shares + shares : held.shares - shares;
  const positions = { ...state.positions, [companyId]: { shares: left, averagePrice: side === "buy" ? cents((held.shares * held.averagePrice + total) / left) : held.averagePrice } };
  if (!left) delete positions[companyId];
  return {
    state: {
      ...state,
      cash: cents(state.cash + (side === "buy" ? -total : total)),
      positions,
      transactions: [...state.transactions, { day: state.day, companyId, side, shares, price, total }].slice(-200),
    },
    error: null,
  };
}
export const buyShares = (state, companyId, quantity) => trade(state, companyId, quantity, "buy");
export const sellShares = (state, companyId, quantity) => trade(state, companyId, quantity, "sell");
