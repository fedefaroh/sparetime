// The markets that run by the clock: where they are, when they're open, and what's traded there. Hours are kept in each
// city's own time, so clock changes come right by themselves. Every price is made up here; see exchange-prices.js. No React.

const HOUR = 60;
const at = (hour, minute = 0) => hour * HOUR + minute;
/** `hours` are minutes after midnight in the market's own day. A day may begin the evening before. */
export const MARKETS = Object.freeze([
  { id: "tokyo", name: "Tokyo", zone: "Asia/Tokyo", hours: [[at(9), at(11, 30)], [at(12, 30), at(15, 30)]], clock: true },
  { id: "hong-kong", name: "Hong Kong", zone: "Asia/Hong_Kong", hours: [[at(9, 30), at(12)], [at(13), at(16)]], clock: true },
  { id: "london", name: "London", zone: "Europe/London", hours: [[at(8), at(16, 30)]], clock: true },
  { id: "new-york", name: "New York", zone: "America/New_York", hours: [[at(9, 30), at(16)]], clock: true },
  { id: "world", name: "Currencies and goods", zone: "America/New_York", hours: [[at(-7), at(17)]] },
  { id: "always", name: "Coins", zone: "UTC", hours: [[0, at(24)]], always: true },
]);
const MARKET = new Map(MARKETS.map((market) => [market.id, market]));
export const marketById = (id) => MARKET.get(id) ?? null;

// `vol` is how far it goes in an ordinary day, as a part of its price; `with` is how much of that it shares with its market.
const one = (market, id, symbol, name, base, vol, places, about, more = {}) => ({ id, market, symbol, name, base, vol, places, about, with: 0.55, grows: 0.05, ...more });
const index = (market, id, symbol, name, base, vol, about) => one(market, id, symbol, name, base, vol, 2, about, { with: 1, index: true });
const pair = (id, symbol, name, base, vol, places, about, more) => one("world", id, symbol, name, base, vol, places, about, { with: 0, grows: 0, ...more });
export const INSTRUMENTS = Object.freeze([
  index("tokyo", "tokyo-index", "TOKYO", "Tokyo Index", 38420, 0.0105, "Every large company in Tokyo, taken together."),
  one("tokyo", "minato-rail", "MNTR", "Minato Rail", 3184, 0.013, 1, "Trains that apologize for being twenty seconds late."),
  one("tokyo", "hoshino-optical", "HSNO", "Hoshino Optical", 7452, 0.021, 1, "Lenses for cameras, telescopes and one very patient fish tank."),
  one("tokyo", "kitsune-games", "KTSN", "Kitsune Games", 5210, 0.028, 1, "Games with foxes in them. The foxes are never explained."),
  index("hong-kong", "hong-kong-index", "HKONG", "Hong Kong Index", 21860, 0.013, "The harbor’s largest companies, taken together."),
  one("hong-kong", "nine-lamps", "NLMP", "Nine Lamps Shipping", 84.6, 0.021, 2, "Forty ships, all of them somewhere."),
  one("hong-kong", "jade-kettle", "JKTL", "Jade Kettle Tea", 31.25, 0.017, 2, "Tea houses on the ground floor of nearly everything."),
  index("london", "london-index", "LONDN", "London Index", 8315, 0.0085, "The hundred largest companies in London, taken together."),
  one("london", "greywater", "GRYW", "Greywater & Sons", 1246, 0.014, 1, "Umbrellas, raincoats, and forecasts that sell both."),
  one("london", "marlow-biscuit", "MRLW", "Marlow Biscuit", 642.5, 0.011, 1, "A biscuit that holds together in tea. There’s a patent."),
  one("london", "pennant-air", "PNNT", "Pennant Air", 388.4, 0.024, 1, "Small planes to small islands, wind permitting."),
  index("new-york", "new-york-index", "NYORK", "New York Index", 5840, 0.0098, "Five hundred of the largest companies in New York, taken together."),
  one("new-york", "harrow-steel", "HRRW", "Harrow Steel", 118.4, 0.019, 2, "Beams, bridges and bolts. If it’s holding something up, it’s theirs."),
  one("new-york", "lumen-foundry", "LUMN", "Lumen Foundry", 246.9, 0.028, 2, "Makes the chips inside everything with a light on it."),
  one("new-york", "corner-grocer", "CRNR", "Corner Grocer", 62.15, 0.012, 2, "Four thousand shops, each claiming to be the first one."),
  one("new-york", "atlas-freight", "ATLF", "Atlas Freight", 151.8, 0.018, 2, "Trucks. A great many trucks."),
  pair("eur-usd", "EUR/USD", "Euro / US dollar", 1.0842, 0.0048, 5, "How many US dollars one euro buys."),
  pair("gbp-usd", "GBP/USD", "Pound / US dollar", 1.2718, 0.0054, 5, "How many US dollars one pound buys."),
  pair("usd-jpy", "USD/JPY", "US dollar / Yen", 151.34, 0.006, 3, "How many yen one US dollar buys. It’s busiest while Tokyo is awake.", { early: true }),
  pair("aud-usd", "AUD/USD", "Australian / US dollar", 0.6614, 0.0062, 5, "How many US dollars one Australian dollar buys.", { early: true }),
  pair("gold", "GOLD", "Gold", 2648.5, 0.0095, 2, "An ounce of gold, in US dollars.", { grows: 0.05 }),
  pair("silver", "SILVR", "Silver", 31.24, 0.017, 3, "An ounce of silver, in US dollars.", { grows: 0.04 }),
  pair("oil", "OIL", "Crude oil", 71.8, 0.021, 2, "A barrel of oil, in US dollars."),
  pair("coffee", "COFFE", "Coffee", 248.6, 0.02, 2, "A pound of green coffee, in US cents.", { grows: 0.02 }),
  one("always", "nightcoin", "NIGHT", "Nightcoin", 64200, 0.027, 1, "A coin nobody has seen. It’s traded all night, which is where it got its name.", { grows: 0.12 }),
  one("always", "ember", "EMBER", "Ember", 3140, 0.034, 2, "A smaller coin that does what Nightcoin does, only more so.", { grows: 0.1 }),
]);
const INSTRUMENT = new Map(INSTRUMENTS.map((instrument) => [instrument.id, instrument]));
export const instrumentById = (id) => INSTRUMENT.get(id) ?? null;
export const tradedOn = (market) => INSTRUMENTS.filter((instrument) => instrument.market === market);

// ---- Time in another place ----
const DAY = 86400000;
const MINUTE = 60000;
const clocks = new Map();
const clockOf = (zone) => {
  if (!clocks.has(zone)) clocks.set(zone, new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }));
  return clocks.get(zone);
};
const offsets = new Map(); // zones change their clocks on the hour, or the half
function offsetAt(zone, time) {
  if (zone === "UTC") return 0;
  const half = Math.floor(time / (30 * MINUTE)), key = `${zone}${half}`;
  if (!offsets.has(key)) {
    if (offsets.size > 20000) offsets.clear();
    const read = Object.fromEntries(clockOf(zone).formatToParts(half * 30 * MINUTE).map(({ type, value }) => [type, Number(value)]));
    offsets.set(key, Date.UTC(read.year, read.month - 1, read.day, read.hour, read.minute) - half * 30 * MINUTE);
  }
  return offsets.get(key);
}
/** The moment a clock in `zone` reads `minutes` after midnight on `day` (days since 1970). */
export function momentIn(zone, day, minutes) {
  const wall = day * DAY + minutes * MINUTE;
  return wall - offsetAt(zone, wall - offsetAt(zone, wall));
}
export const dayIn = (zone, time) => Math.floor((time + offsetAt(zone, time)) / DAY);
/** Minutes after midnight on a clock in `zone`. */
export const minuteIn = (zone, time) => Math.floor((((time + offsetAt(zone, time)) % DAY) + DAY) % DAY / MINUTE);

const weekday = (day) => (day + 4) % 7; // 1 January 1970 was a Thursday
/** Weekdays, but for New Year's Day and Christmas. The coins never stop. */
export function isTradingDay(market, day) {
  if (market.always) return true;
  if (weekday(day) === 0 || weekday(day) === 6) return false;
  const date = new Date(day * DAY), month = date.getUTCMonth(), on = date.getUTCDate();
  return !((month === 0 && on === 1) || (month === 11 && on === 25));
}
export const minutesIn = (market) => market.hours.reduce((sum, [from, to]) => sum + to - from, 0);
const spans = (market, day) => market.hours.map(([from, to]) => [momentIn(market.zone, day, from), momentIn(market.zone, day, to)]);
/** When each part of a trading day begins and ends. */
export const hoursOn = spans;

/** The last trading day that has begun by `now`. */
export function lastDay(market, now) {
  let day = dayIn(market.zone, now) + 1;
  while (!isTradingDay(market, day) || spans(market, day)[0][0] > now) day -= 1;
  return day;
}

/** { open, until } while it's open, and { open: false, until, lunch } with when it next opens. */
export function statusOf(market, now) {
  if (market.always) return { open: true, until: null };
  const today = dayIn(market.zone, now);
  for (let day = today - 1; day < today + 12; day += 1) {
    if (!isTradingDay(market, day)) continue;
    const parts = spans(market, day);
    for (const [from, to] of parts) {
      if (now < from) return { open: false, until: from, lunch: from !== parts[0][0] && now >= parts[0][1] };
      if (now < to) return { open: true, until: to };
    }
  }
  return { open: false, until: null };
}

// ---- The three sessions of a trading day, as people who trade currencies speak of them ----
export const SESSIONS = Object.freeze([
  { id: "asia", name: "Asia", zone: "Asia/Tokyo", from: at(9), to: at(18) },
  { id: "london", name: "London", zone: "Europe/London", from: at(8), to: at(17) },
  { id: "new-york", name: "New York", zone: "America/New_York", from: at(8), to: at(17) },
]);
export function inSession({ zone, from, to }, time) {
  const day = weekday(dayIn(zone, time));
  const minute = minuteIn(zone, time);
  return day !== 0 && day !== 6 && minute >= from && minute < to;
}
