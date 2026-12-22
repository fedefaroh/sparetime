export const EXCHANGE_VERSION = 1;
export const INITIAL_CASH = 10000;
export const MAX_HISTORY = 90;

export const EXCHANGE_COMPANIES = Object.freeze([
  { id: "tern-street-press", name: "Tern Street Press", ticker: "TSP", sector: "Publishing", description: "Thoughtful books, journals and small-run printed works.", basePrice: 42.8, volatility: 0.018, trend: 0.0015, eventThemes: ["A new journal issue exceeds expectations.", "A printing delay affects a major release.", "A regional bookstore partnership expands distribution."] },
  { id: "northline-transit", name: "Northline Transit", ticker: "NLT", sector: "Transportation", description: "Rail, bus and freight routes connecting small cities and neighborhoods.", basePrice: 27.4, volatility: 0.026, trend: 0.001, eventThemes: ["A new night route opens.", "A bridge repair delays freight.", "A municipal contract is renewed."] },
  { id: "quiet-current", name: "Quiet Current Utilities", ticker: "QCU", sector: "Utilities", description: "Local power, lighting and small-scale energy systems.", basePrice: 38.9, volatility: 0.012, trend: 0.0008, eventThemes: ["A new storage facility comes online.", "Efficiency improvements reduce operating costs.", "A long-term service contract is signed."] },
  { id: "lantern-circuit", name: "Lantern Circuit", ticker: "LCT", sector: "Technology", description: "Small personal devices, household electronics and experimental interfaces.", basePrice: 56.1, volatility: 0.043, trend: 0.0018, eventThemes: ["A new device receives strong early demand.", "A prototype fails during testing.", "A manufacturing partner is secured."] },
  { id: "bramble-thread", name: "Bramble & Thread", ticker: "BTH", sector: "Fashion", description: "Understated clothing, outerwear and accessories with a recognizable style.", basePrice: 21.75, volatility: 0.034, trend: 0.001, eventThemes: ["A seasonal collection sells out.", "Fabric costs rise.", "A quiet product becomes a style trend."] },
  { id: "hearthline", name: "Hearthline Provisioners", ticker: "HLP", sector: "Food", description: "Pantry goods, prepared foods and practical household supplies.", basePrice: 18.6, volatility: 0.019, trend: 0.0011, eventThemes: ["A product line expands into new stores.", "Ingredient shortages raise costs.", "A distribution center opens."] },
  { id: "static-field", name: "Static Field Broadcasting", ticker: "SFB", sector: "Media", description: "Radio programs, short films, documentaries and experimental broadcasts.", basePrice: 33.2, volatility: 0.048, trend: 0.0005, eventThemes: ["A broadcast becomes unexpectedly popular.", "A major program is delayed.", "A new distribution agreement is signed."] },
  { id: "ashline-works", name: "Ashline Works", ticker: "ALW", sector: "Manufacturing", description: "Tools, workshop equipment, storage systems and durable machinery.", basePrice: 64.3, volatility: 0.024, trend: 0.0013, eventThemes: ["A major factory order is received.", "A new production method improves margins.", "A warehouse expansion is completed."] },
  { id: "blue-hour", name: "Blue Hour Leisure", ticker: "BHL", sector: "Leisure", description: "Recreational products, small venues and entertainment experiences.", basePrice: 16.4, volatility: 0.051, trend: 0.0004, eventThemes: ["A new recreational experience becomes popular.", "A venue opening is delayed.", "Seasonal attendance exceeds expectations."] },
  { id: "paper-kite", name: "Paper Kite Systems", ticker: "PKS", sector: "Software", description: "Organizational software and communication tools for small teams.", basePrice: 48.5, volatility: 0.041, trend: 0.0017, eventThemes: ["A new platform feature attracts users.", "A service outage damages confidence.", "A major organizational contract is signed."] },
]);

const COMPANY_MAP = new Map(EXCHANGE_COMPANIES.map((company) => [company.id, company]));

function hash(seed, value) {
  let result = Number(seed) >>> 0;
  for (const character of String(value)) result = Math.imul(result ^ character.charCodeAt(0), 16777619) >>> 0;
  return result;
}

function noise(seed, value) {
  return ((hash(seed, value) / 4294967295) * 2) - 1;
}

function roundPrice(value) {
  return Math.max(0.25, Math.round(value * 100) / 100);
}

function emptyHistory() {
  return Object.fromEntries(EXCHANGE_COMPANIES.map((company) => [company.id, [company.basePrice]]));
}

function emptyPrices() {
  return Object.fromEntries(EXCHANGE_COMPANIES.map((company) => [company.id, company.basePrice]));
}

export function createSimulation(seed = "sparetime-exchange") {
  return {
    version: EXCHANGE_VERSION,
    seed,
    day: 1,
    cash: INITIAL_CASH,
    prices: emptyPrices(),
    history: emptyHistory(),
    positions: {},
    watchlist: [],
    transactions: [],
    events: [],
    paused: false,
  };
}

export function normalizeSimulation(value) {
  if (!value || value.version !== EXCHANGE_VERSION || typeof value.prices !== "object") return createSimulation();
  const base = createSimulation(value.seed || "sparetime-exchange");
  return {
    ...base,
    ...value,
    prices: { ...base.prices, ...value.prices },
    history: { ...base.history, ...value.history },
    positions: value.positions && typeof value.positions === "object" ? value.positions : {},
    watchlist: Array.isArray(value.watchlist) ? value.watchlist.filter((id) => COMPANY_MAP.has(id)) : [],
    transactions: Array.isArray(value.transactions) ? value.transactions.slice(-200) : [],
    events: Array.isArray(value.events) ? value.events.slice(-40) : [],
  };
}

function eventFor(company, day, seed) {
  if (day % 4 !== 0) return null;
  const index = hash(seed, `${company.id}:${day}:event`) % company.eventThemes.length;
  const positive = noise(seed, `${company.id}:${day}:impact`) >= -0.15;
  return {
    day,
    companyId: company.id,
    title: positive ? "A favorable report arrives." : "A difficult report arrives.",
    body: company.eventThemes[index],
    impact: positive ? 0.018 : -0.022,
  };
}

export function advanceMarket(value, steps = 1) {
  let state = normalizeSimulation(value);
  for (let step = 0; step < Math.max(0, Math.floor(steps)); step += 1) {
    const day = state.day + 1;
    const sentiment = noise(state.seed, `market:${day}`) * 0.012;
    const prices = { ...state.prices };
    const nextHistory = { ...state.history };
    const newEvents = [];
    for (const company of EXCHANGE_COMPANIES) {
      const event = eventFor(company, day, state.seed);
      const movement = company.trend + sentiment + noise(state.seed, `${company.id}:${day}`) * company.volatility + (event?.impact ?? 0);
      prices[company.id] = roundPrice(state.prices[company.id] * (1 + movement));
      nextHistory[company.id] = [...(state.history[company.id] ?? []), prices[company.id]].slice(-MAX_HISTORY);
      if (event) newEvents.push(event);
    }
    state = { ...state, day, prices, history: nextHistory, events: [...state.events, ...newEvents].slice(-40) };
  }
  return state;
}

export function companyById(id) {
  return COMPANY_MAP.get(id) ?? null;
}

export function positionFor(state, companyId) {
  return state.positions[companyId] ?? { shares: 0, averagePrice: 0 };
}

export function portfolioValue(state) {
  return EXCHANGE_COMPANIES.reduce((total, company) => total + positionFor(state, company.id).shares * state.prices[company.id], 0);
}

export function accountValue(state) {
  return state.cash + portfolioValue(state);
}

function trade(state, companyId, quantity, side) {
  const company = companyById(companyId);
  const amount = Math.floor(Number(quantity));
  if (!company || !Number.isFinite(amount) || amount <= 0) return { state, error: "Enter a whole number of shares." };
  const price = state.prices[companyId];
  const current = positionFor(state, companyId);
  if (side === "buy" && price * amount > state.cash) return { state, error: "There is not enough simulated cash for that purchase." };
  if (side === "sell" && amount > current.shares) return { state, error: "You do not hold enough shares to sell that amount." };
  const nextShares = side === "buy" ? current.shares + amount : current.shares - amount;
  const nextAverage = side === "buy" ? ((current.shares * current.averagePrice) + (amount * price)) / nextShares : (nextShares ? current.averagePrice : 0);
  const transaction = { day: state.day, companyId, side, shares: amount, price, total: roundPrice(price * amount) };
  return {
    state: {
      ...state,
      cash: roundPrice(state.cash + (side === "buy" ? -price * amount : price * amount)),
      positions: { ...state.positions, [companyId]: { shares: nextShares, averagePrice: roundPrice(nextAverage) } },
      transactions: [...state.transactions, transaction].slice(-200),
    },
    error: null,
  };
}

export const buyShares = (state, companyId, quantity) => trade(state, companyId, quantity, "buy");
export const sellShares = (state, companyId, quantity) => trade(state, companyId, quantity, "sell");
