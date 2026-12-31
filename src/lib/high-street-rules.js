// High Street: the rules. Thirty-six places in a ring: High Street and Station Road, with the railway between them. No pictures here.
import { NOTICES } from "./high-street-notices.js";
const shop = (id, name, short, price, keeper) => ({ id, name, short, price, keeper, shop: true });
export const PLACES = [
  { id: "clock", name: "the town clock" },
  shop("barber", "the barber’s", "BARBER", 20, "Sid"),
  shop("honey", "the honey shop", "HONEY", 20, "Hal"),
  shop("iron", "the ironmonger’s", "IRON", 24, "Jack"),
  { id: "yard", name: "the builder’s yard" },
  shop("bakery", "the bakery", "BAKERY", 28, "Otto"),
  shop("post", "the post office", "POST", 28, "Ines"),
  shop("radio", "the radio mender’s", "RADIOS", 32, "Tomas"),
  shop("cheese", "the cheese shop", "CHEESE", 32, "Nell"),
  { id: "crossing", name: "the crossing" },
  shop("wash", "the laundry", "WASHING", 22, "Nora"),
  shop("wool", "the wool shop", "WOOL", 22, "Una"),
  shop("chips", "the chip shop", "CHIPS", 26, "Wen"),
  { id: "office", name: "the letting office" },
  shop("bikes", "the bicycle shop", "BIKES", 26, "Sam"),
  shop("flowers", "the flower shop", "FLOWERS", 30, "Ada"),
  shop("sweets", "the sweet shop", "SWEETS", 30, "Edie"),
  shop("pets", "the pet shop", "PETS", 34, "Dot"),
  { id: "bus", name: "the bus stop" },
  shop("toys", "the toy shop", "TOYS", 34, "Ivor"),
  { id: "notice", name: "the noticeboard" },
  shop("shoes", "the cobbler’s", "SHOES", 36, "Rowan"),
  shop("tailor", "the tailor’s", "TAILOR", 38, "Greta"),
  { id: "market", name: "the market" },
  shop("photos", "the photographer’s", "PHOTOS", 40, "Theo"),
  shop("music", "the music shop", "MUSIC", 44, "Dora"),
  shop("inn", "the Railway Inn", "THE INN", 56, "Bram"),
  { id: "station", name: "the station" },
  shop("hats", "the hat shop", "HATS", 36, "Odile"),
  shop("finch", "Finch’s secondhand", "FINCH", 36, "Ottoline"),
  shop("books", "the bookshop", "BOOKS", 40, "Felix"),
  { id: "green", name: "the green" },
  shop("chemist", "the chemist’s", "CHEMIST", 40, "Ida"),
  shop("clocks", "the clock mender’s", "CLOCKS", 44, "Vera"),
  shop("tea", "the tea rooms", "TEA", 48, "Rosa"),
  shop("regal", "the picture house", "REGAL", 52, "Clare"),
];
export const ROUND = PLACES.length;
export const FOOD = ["honey", "bakery", "cheese", "tea", "chips", "sweets"];
export const TOP = 3; // how many times a shop can be done up
export const START = 80;
export const STALL = 10;
export const PITCH = 4; // what the market makes for every shop you have
export const BAGS = 10; // for carrying somebody's, at the station, when you've no shop to send them to
const indexIn = (id) => PLACES.findIndex((p) => p.id === id);
export const FAR = indexIn("bus"); // the other end of town, which pays like the clock does
export const TUNE = { charge: [0.3, 0.7, 1.15, 1.7], next: 0.5, take: 0.4, up: 0.4, wage: 10, late: 3, offer: 1.25 };

/**
 * There are two ways to play. "nine" is one day, and the best street when it shuts. "last" goes on, a day after a day,
 * until there's one person left: out at once with FLOOR on the slate, or at the end of a second turn running with nothing.
 * In "last", `hours` is only how fast the rates climb.
 */
export const DAY = 12; // rounds from nine till nine, when there's more than one day
export const FLOOR = -50;
const RATES = 25;
const AHEAD = 10; // how far a neighbour looks when there's no end in sight

export function createGame({ seats, mode = "nine", hours = 12, news = [], random = Math.random }) {
  return {
    mode,
    seats: seats.map((seat, i) => ({ ...seat, money: START + i * TUNE.late, at: 0, paid: 0, got: 0, low: false, out: null, kept: null, wait: false })),
    shops: Object.fromEntries(PLACES.filter((p) => p.shop).map((p) => [p.id, { owner: null, level: 0 }])),
    hours,
    hour: 0,
    turn: 0,
    news,
    dice: null,
    stage: "roll",
    half: false,
    out: {},
    book: [],
    fell: null,
    waited: [],
    random,
    over: false,
  };
}
/** Every dollar goes through here, and into the book with why: [hour, seat, sum, why, at, to]. high-street-book.js reads it back. */
function move(g, who, sum, why, at = g.seats[who].at, to = null) {
  if (!sum) return;
  g.seats[who].money += sum;
  g.book.push([g.hour, who, sum, why, at, to]);
}
export const newsOf = (g) => g.news[g.hour % g.news.length] ?? {};
export const isLast = (g) => g.mode === "last";
export const isIn = (seat) => seat.out === null;
/** How far through the day it is, 0 at nine in the morning and 1 at nine at night. */
export const dayOf = (g) => (g.over ? 1 : isLast(g) ? (g.hour % DAY) / DAY : Math.min(1, g.hour / g.hours));
/** How many rounds it is between one rise in the rates and the next. */
export const ratesEvery = (g) => (g.hours > 12 ? 3 : 2);
/** What the clock takes from whoever passes it. There aren't any on the first day. */
export const ratesAt = (g, hour = g.hour) => (isLast(g) && hour >= DAY ? RATES * (Math.floor((hour - DAY) / ratesEvery(g)) + 1) : 0);
const index = indexIn;
/** Shops next door that belong to the same person. The yard, the green and the lanes come between. */
export function nextDoor(g, id) {
  const owner = g.shops[id].owner;
  if (owner === null) return 0;
  const i = index(id);
  return [i - 1, i + 1].filter((k) => PLACES[k]?.shop && g.shops[PLACES[k].id].owner === owner).length;
}
/** What it costs to stop there, before the hour's news. */
export function usual(g, id, level = g.shops[id].level, doors = nextDoor(g, id)) {
  return Math.round(PLACES[index(id)].price * TUNE.charge[level] * (1 + TUNE.next * doors));
}
export function charge(g, id) {
  const { quiet, twice } = newsOf(g);
  return Math.round(usual(g, id) * (quiet ? 0.5 : 1) * (twice?.includes(id) ? 2 : 1));
}
export const takings = (g, id) => Math.max(1, Math.round(usual(g, id) * TUNE.take));
export const priceOf = (g, id) => Math.max(5, PLACES[index(id)].price - (newsOf(g).cheap ? 8 : 0));
export const upCost = (g, id, half = g.half) => Math.round(PLACES[index(id)].price * TUNE.up * (half || newsOf(g).paint ? 0.5 : 1));
export const mine = (g, who) => PLACES.filter((p) => p.shop && g.shops[p.id].owner === who).map((p) => p.id);
/** What passing the clock pays. */
export const clockPays = (g, who) => (TUNE.wage + mine(g, who).reduce((sum, id) => sum + takings(g, id), 0)) * (newsOf(g).chimes ? 2 : 1);
/** What passing an end of town comes to, once the rates are paid. Often less than nothing. */
export const clockGives = (g, who) => clockPays(g, who) - ratesAt(g);
/** Which end of town is reached or passed on the way: "clock", "bus" or null. */
export const passing = (from, steps) => (from + steps >= ROUND ? "clock" : from < FAR && from + steps >= FAR ? "bus" : null);
/** The train's in, and everybody off it wants the best shop you have. */
export const trainPays = (g, who) => Math.max(BAGS, ...mine(g, who).map((id) => Math.round(usual(g, id) * 0.6)));
export const marketPays = (g, who) => mine(g, who).length * PITCH;
/** Money, and every shop at what it cost to open. Doing up isn't counted. */
export const worth = (g, who) => g.seats[who].money + mine(g, who).reduce((sum, id) => sum + PLACES[index(id)].price, 0);

export function roll(g) {
  g.dice = [1 + Math.floor(g.random() * 6), 1 + Math.floor(g.random() * 6)];
  g.stage = "walk";
  return g.dice;
}
/** Walk one, or the other, or both: [{ steps, to }]. */
export function ways(g) {
  const [a, b] = g.dice;
  const set = newsOf(g).short ? [a, b] : [a, b, a + b];
  return [...new Set(set)].sort((x, y) => x - y).map((steps) => ({ steps, to: (g.seats[g.turn].at + steps) % ROUND, passes: passing(g.seats[g.turn].at, steps) }));
}
function collect(g, out, at) {
  out.passed = clockPays(g, g.turn);
  move(g, g.turn, out.passed, "ends", at);
  const rates = ratesAt(g);
  if (rates) {
    out.rates = rates;
    move(g, g.turn, -rates, "rates", at);
  }
}
/** Goes there, passing the clock if it's on the way. What happened is kept as `out`: { passed, rates, paid, to, stall }. */
export function walk(g, steps) {
  const seat = g.seats[g.turn];
  const out = {};
  const end = passing(seat.at, steps);
  if (end) collect(g, out, index(end));
  seat.at = (seat.at + steps) % ROUND;
  return (g.out = Object.assign(out, arrive(g)));
}
/** What a place that isn't a shop gives whoever stops there. */
export const gives = (g, who, id) => (id === "green" ? STALL : id === "market" ? marketPays(g, who) : id === "station" ? trainPays(g, who) : 0);
/** What somebody would have after walking there, before any job. */
export function moneyAfter(g, { to, passes }) {
  const place = PLACES[to];
  const { owner } = g.shops[place.id] ?? { owner: null };
  const pays = owner !== null && owner !== g.turn ? charge(g, place.id) : 0;
  return g.seats[g.turn].money + (passes ? clockGives(g, g.turn) : 0) + gives(g, g.turn, place.id) - pays;
}
/** Whether ending a turn with this much would put them out. */
export const wouldFall = (g, money, seat = g.seats[g.turn]) => isLast(g) && (money <= FLOOR || (money <= 0 && seat.low));
/** The bus: off at any shop. It doesn't go past the clock. */
export function ride(g, id) {
  g.seats[g.turn].at = index(id);
  return (g.out = arrive(g));
}
function arrive(g) {
  const seat = g.seats[g.turn];
  const place = PLACES[seat.at];
  const out = {};
  g.half = place.id === "yard";
  g.stage = "job";
  if (place.id === "bus") g.stage = "bus";
  const given = gives(g, g.turn, place.id);
  if (given) {
    move(g, g.turn, given, place.id);
    out.stall = given;
  }
  if (place.id === "crossing") seat.wait = true;
  if (place.id === "notice") return pinned(g, out);
  if (place.shop) {
    const { owner } = g.shops[place.id];
    if (owner === g.turn)
      g.half = place.id; // here to see to it yourself
    else if (owner !== null) {
      out.paid = charge(g, place.id);
      out.to = owner;
      move(g, g.turn, -out.paid, "paid", seat.at, owner);
      move(g, owner, out.paid, "took", seat.at, g.turn);
      seat.paid += out.paid;
      g.seats[owner].got += out.paid;
    }
  }
  return out;
}
/** Takes the top notice off the board and does what it says. */
function pinned(g, out) {
  const seat = g.seats[g.turn];
  out.notice = Math.floor(g.random() * NOTICES.length);
  const { money = 0, each = 0, all = 0, half, to } = NOTICES[out.notice];
  const others = g.seats.map((_, i) => i).filter((i) => i !== g.turn && isIn(g.seats[i]));
  out.sum = money + each * mine(g, g.turn).length + all * others.length;
  move(g, g.turn, out.sum, "notice", out.notice);
  for (const i of others) move(g, i, -all, "others", out.notice, g.turn);
  if (half) g.half = true;
  if (!to) return out;
  seat.at = index(to);
  if (to === "clock") collect(g, out, 0);
  else Object.assign(out, arrive(g));
  return out;
}
const halfHere = (g, id) => g.half === true || g.half === id;
/** What can be done now. One job a turn, and then the stage is "done": { open: id | null, up: [{ id, cost }] }. */
export function jobs(g) {
  const seat = g.seats[g.turn];
  const place = PLACES[seat.at];
  const open = place.shop && g.shops[place.id].owner === null ? place.id : null;
  const up = mine(g, g.turn)
    .filter((id) => g.shops[id].level < TOP)
    .map((id) => ({ id, cost: upCost(g, id, halfHere(g, id)), can: false }))
    .map((job) => ({ ...job, can: job.cost <= seat.money }));
  const any = place.id === "office" ? PLACES.filter((p) => p.shop && g.shops[p.id].owner === null && priceOf(g, p.id) <= seat.money).map((p) => p.id) : [];
  return { open, any, canOpen: open !== null && priceOf(g, open) <= seat.money, up };
}
/** The one you're standing at, or from the letting office, any that's to let. */
export function openShop(g, id) {
  const { open: here, any, canOpen } = jobs(g);
  const open = here ?? id;
  if (g.stage !== "job" || !(here ? canOpen : any.includes(open))) return false;
  move(g, g.turn, -priceOf(g, open), "open", index(open));
  g.shops[open].owner = g.turn;
  g.stage = "done";
  return true;
}
export function doUp(g, id) {
  const job = jobs(g).up.find((j) => j.id === id);
  if (g.stage !== "job" || !job?.can) return false;
  move(g, g.turn, -job.cost, "up", index(id));
  g.shops[id].level += 1;
  g.stage = "done";
  return true;
}
/** At the end of a turn: out, or warned, or neither. Whoever goes leaves their shops to let. It's kept as `fell`: { seat, why, shops }. */
function reckon(g) {
  const seat = g.seats[g.turn];
  if (!wouldFall(g, seat.money, seat)) {
    seat.low = isLast(g) && seat.money <= 0;
    return;
  }
  const shops = mine(g, g.turn).map((id) => ({ id, ...g.shops[id] }));
  g.fell = { seat: g.turn, why: seat.money <= FLOOR ? "slate" : "round", shops };
  seat.out = g.hour;
  seat.low = false;
  for (const { id } of shops) g.shops[id] = { owner: null, level: 0 };
}
/** Which day it is, counting from 0. Till Nine is only the one. */
export const dayNumber = (g) => (isLast(g) ? Math.floor(g.hour / DAY) : 0);
/** What it takes to buy a shop from whoever has it: a quarter more than they’ve put into it. */
export const offerPrice = (g, id) => Math.round(PLACES[index(id)].price * (1 + TUNE.up * g.shops[id].level) * TUNE.offer);
/** Everybody can say "not for sale" once a day. After that, whoever has the money has the shop. */
export const canRefuse = (g, who) => g.seats[who].kept !== dayNumber(g);
/** An offer that could be made where you're standing: { id, price, owner, can, safe }, or null. `safe` is a shop with nothing left to do to it, which can't be bought. */
export function offerHere(g) {
  const seat = g.seats[g.turn];
  const { id, shop: isShop } = PLACES[seat.at];
  const { owner, level } = (isShop && g.shops[id]) || { owner: null };
  if (owner === null || owner === g.turn) return null;
  const price = offerPrice(g, id);
  return { id, price, owner, safe: level >= TOP, can: level < TOP && price <= seat.money };
}
function sell(g) {
  const { id, price, owner } = offerHere(g);
  move(g, g.turn, -price, "bought", index(id), owner);
  move(g, owner, price, "sold", index(id), g.turn);
  g.shops[id].owner = g.turn;
  g.stage = "done";
}
/** Making an offer is the job, whatever comes of it. If the owner can still refuse, the stage is "offer" until they've answered; if not, it's sold. */
export function makeOffer(g) {
  if (g.stage !== "job" || !offerHere(g)?.can) return false;
  if (canRefuse(g, offerHere(g).owner)) g.stage = "offer";
  else sell(g);
  return true;
}
export function answerOffer(g, sells) {
  if (g.stage !== "offer") return false;
  if (sells) sell(g);
  else {
    g.seats[offerHere(g).owner].kept = dayNumber(g);
    g.stage = "done";
  }
  return true;
}
/** The next person, and the next hour once everybody's been. True when it's all over. */
export function next(g) {
  g.fell = null;
  g.waited = [];
  reckon(g);
  g.half = false;
  g.out = {};
  g.dice = null;
  g.stage = "roll";
  const shut = () => {
    g.over = true;
    g.stage = "over";
    return true;
  };
  if (isLast(g) && g.seats.filter(isIn).length < 2) {
    g.turn = g.seats.findIndex(isIn);
    return shut();
  }
  // Whoever was at the crossing misses this one, and the gates are up again.
  const waits = () => {
    const seat = g.seats[g.turn];
    if (!seat.wait) return false;
    seat.wait = false;
    if (isIn(seat)) {
      g.waited.push(g.turn);
      g.book.push([g.hour, g.turn, 0, "wait", index("crossing"), null]);
    }
    return true;
  };
  do {
    g.turn += 1;
    if (g.turn < g.seats.length) continue; // on to the test below
    g.turn = 0;
    g.hour += 1;
    if (!isLast(g) && g.hour >= g.hours) return shut();
    const { gift } = newsOf(g);
    if (gift) g.seats.forEach((seat, i) => isIn(seat) && move(g, i, gift, "gift", 0));
    // Till Nine keeps the whole day. When there's no end in sight, it's today and yesterday.
    if (isLast(g) && g.hour % DAY === 0) g.book = g.book.filter(([hour]) => hour >= g.hour - DAY);
  } while (!isIn(g.seats[g.turn]) || waits());
  // Somebody stopping at your shop is as good as passing the clock.
  if (g.seats[g.turn].money > 0) g.seats[g.turn].low = false;
  return false;
}
/** Best first. When it's the last one standing, that's whoever lasted longest. */
export function standings(g) {
  return g.seats.map((seat, i) => ({ seat: i, money: seat.money, shops: mine(g, i).length, worth: worth(g, i), out: seat.out })).sort((a, b) => (isLast(g) ? (b.out ?? Infinity) - (a.out ?? Infinity) || b.seat - a.seat : b.worth - a.worth));
}

// How the neighbours play. Each looks at every way to walk and the job at the end of it, and has a leaning.
// `keep` is what they won't spend below when having nothing would put them out,
// and `holds` is what they'd say no for: Joan for whichever she's done most to, and Peg for a row. Amos likes the money.
export const LEANINGS = {
  Joan: { up: 1.15, open: 0.95, door: 1, care: 1, slip: 9, keep: 15, holds: "best" }, // looks after what's already there
  Amos: { up: 0.7, open: 1.3, door: 0.4, care: 1.3, slip: 14, keep: 25 }, // buys anything with a door
  Peg: { up: 0.95, open: 1, door: 2, care: 0.7, slip: 11, keep: 25, holds: "row" }, // wants a row
};
const WAITING = 24; // about what a missed turn is worth
const ahead = (g) => (isLast(g) ? AHEAD : g.hours - g.hour);
const visits = (g) => ahead(g) * (g.seats.filter(isIn).length - 1) * 0.05;
const clocks = (g) => ahead(g) * 0.33;
const earns = (g, id, level, doors) => usual(g, id, level, doors) * (visits(g) + TUNE.take * clocks(g));
function bestJob(g, who, at, money, lean, half) {
  let best = { value: 0, job: null };
  const place = PLACES[at];
  const purse = isLast(g) ? money - (lean.keep ?? 15) : money;
  const try_ = (value, job) => {
    if (value > best.value) best = { value, job };
  };
  for (const one of place.id === "office" ? PLACES : [place]) {
    if (!one.shop || g.shops[one.id].owner !== null || priceOf(g, one.id) > purse) continue;
    const near = [index(one.id) - 1, index(one.id) + 1].filter((k) => PLACES[k]?.shop && g.shops[PLACES[k].id].owner === who).length;
    try_((earns(g, one.id, 0, near) + one.price * 0.25 + near * 8 * lean.door + (one.price - priceOf(g, one.id))) * lean.open, { open: one.id });
  }
  const theirs = place.shop ? g.shops[place.id] : { owner: null };
  if (theirs.owner !== null && theirs.owner !== who && theirs.level < TOP) {
    const price = offerPrice(g, place.id);
    const near = [at - 1, at + 1].filter((k) => PLACES[k]?.shop && g.shops[PLACES[k].id].owner === who).length;
    // Till Nine counts what a shop cost to open. In the other, it's worth paying over the odds to be the one who's paid.
    const worthIt = earns(g, place.id, theirs.level, near) + (isLast(g) ? price * 0.5 : place.price) + near * 8 * lean.door - price;
    if (price <= purse) try_(worthIt * (canRefuse(g, theirs.owner) ? 0.7 : 1), { offer: place.id });
  }
  for (const id of mine(g, who)) {
    const { level } = g.shops[id];
    if (level >= TOP) continue;
    const cost = upCost(g, id, half === true || half === id);
    if (cost > purse) continue;
    const d = nextDoor(g, id);
    try_((earns(g, id, level + 1, d) - earns(g, id, level, d)) * lean.up - cost, { up: id, cost });
  }
  return best;
}
function endValue(g, who, at, lean, passes = false) {
  const place = PLACES[at];
  let money = g.seats[who].money + (isLast(g) && passes ? clockGives(g, who) : 0);
  let value = 0;
  let half = place.id === "yard";
  const given = gives(g, who, place.id);
  money += given;
  value += given - (place.id === "crossing" ? WAITING : 0) + (place.id === "notice" ? 4 : 0);
  if (place.shop) {
    const { owner } = g.shops[place.id];
    if (owner === who) half = place.id;
    else if (owner !== null) {
      const c = charge(g, place.id);
      money -= c;
      value -= c * lean.care * (1 + 1 / g.seats.length);
    }
  }
  if (wouldFall(g, money, g.seats[who])) value -= 500;
  return { ...bestJob(g, who, at, money, lean, half), base: value };
}
/** Which way to walk. */
export function chooseWay(g, lean = LEANINGS.Joan, slip = lean.slip) {
  let best = null;
  for (const way of ways(g)) {
    const seen = way.to === FAR ? chooseStop(g, lean, slip).score : (({ value, base }) => value + base)(endValue(g, g.turn, way.to, lean, way.passes));
    const score = seen + (way.passes ? clockGives(g, g.turn) : 0) + way.steps * 1.2 + (g.random() - 0.5) * slip * 2;
    if (!best || score > best.score) best = { ...way, score };
  }
  return best;
}
export function chooseStop(g, lean = LEANINGS.Joan, slip = lean.slip) {
  let best = null;
  PLACES.forEach((place, at) => {
    if (!place.shop) return;
    const { value, base } = endValue(g, g.turn, at, lean);
    const score = value + base + (g.random() - 0.5) * slip;
    if (!best || score > best.score) best = { id: place.id, score };
  });
  return best;
}
/** Whether a neighbour sells what's been offered for. Nobody short of money says no. */
export function chooseSell(g) {
  const { id, owner } = offerHere(g);
  const { money, name } = g.seats[owner];
  const { holds } = LEANINGS[name] ?? {};
  if (money <= 0) return true;
  if (holds === "row") return nextDoor(g, id) === 0;
  if (holds === "best") return mine(g, owner).some((other) => g.shops[other].level > g.shops[id].level);
  return true;
}
/** The rest of it, played straight through by whoever's left, for when nobody at the table is still in. */
export function playOut(g) {
  while (!g.over) {
    const lean = LEANINGS[g.seats[g.turn].name];
    if (g.stage === "roll") roll(g);
    if (g.stage === "walk") walk(g, chooseWay(g, lean).steps);
    if (g.stage === "bus") ride(g, chooseStop(g, lean).id);
    const job = g.stage === "job" ? chooseJob(g, lean) : null;
    if (job?.open) openShop(g, job.open);
    else if (job?.up) doUp(g, job.up);
    else if (job?.offer) makeOffer(g);
    if (g.stage === "offer") answerOffer(g, chooseSell(g));
    next(g);
  }
}
export const chooseJob = (g, lean = LEANINGS.Joan) => bestJob(g, g.turn, g.seats[g.turn].at, g.seats[g.turn].money, lean, g.half).job;
