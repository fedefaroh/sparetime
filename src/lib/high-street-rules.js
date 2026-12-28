// High Street: the rules. Eighteen places in a ring, fourteen of them shops. No pictures here.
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
  { id: "bus", name: "the bus stop" },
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
export const FOOD = ["honey", "bakery", "cheese", "tea"];
export const TOP = 3; // how many times a shop can be done up
export const START = 80;
export const STALL = 10;
export const TUNE = { charge: [0.3, 0.7, 1.15, 1.7], next: 0.5, take: 0.4, up: 0.4, wage: 10, late: 3 };

export function createGame({ seats, hours = 12, news = [], random = Math.random }) {
  return {
    seats: seats.map((seat, i) => ({ ...seat, money: START + i * TUNE.late, at: 0, paid: 0, got: 0 })),
    shops: Object.fromEntries(PLACES.filter((p) => p.shop).map((p) => [p.id, { owner: null, level: 0 }])),
    hours,
    hour: 0,
    turn: 0,
    news,
    dice: null,
    stage: "roll",
    half: false,
    out: {},
    random,
    over: false,
  };
}
export const newsOf = (g) => g.news[g.hour] ?? {};
const index = (id) => PLACES.findIndex((p) => p.id === id);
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
  return [...new Set(set)].sort((x, y) => x - y).map((steps) => ({ steps, to: (g.seats[g.turn].at + steps) % ROUND, passes: g.seats[g.turn].at + steps >= ROUND }));
}
/** Goes there, passing the clock if it's on the way. What happened is kept as `out`: { passed, paid, to, stall }. */
export function walk(g, steps) {
  const seat = g.seats[g.turn];
  const out = {};
  if (seat.at + steps >= ROUND) {
    out.passed = clockPays(g, g.turn);
    seat.money += out.passed;
  }
  seat.at = (seat.at + steps) % ROUND;
  return (g.out = Object.assign(out, arrive(g)));
}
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
  if (place.id === "green") {
    seat.money += STALL;
    out.stall = STALL;
  }
  if (place.shop) {
    const { owner } = g.shops[place.id];
    if (owner === g.turn)
      g.half = place.id; // here to see to it yourself
    else if (owner !== null) {
      out.paid = charge(g, place.id);
      out.to = owner;
      seat.money -= out.paid;
      g.seats[owner].money += out.paid;
      seat.paid += out.paid;
      g.seats[owner].got += out.paid;
    }
  }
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
  return { open, canOpen: open !== null && priceOf(g, open) <= seat.money, up };
}
export function openShop(g) {
  const { open, canOpen } = jobs(g);
  if (g.stage !== "job" || !canOpen) return false;
  g.seats[g.turn].money -= priceOf(g, open);
  g.shops[open].owner = g.turn;
  g.stage = "done";
  return true;
}
export function doUp(g, id) {
  const job = jobs(g).up.find((j) => j.id === id);
  if (g.stage !== "job" || !job?.can) return false;
  g.seats[g.turn].money -= job.cost;
  g.shops[id].level += 1;
  g.stage = "done";
  return true;
}
/** The next person, and the next hour once everybody's been. True when the street shuts. */
export function next(g) {
  g.half = false;
  g.out = {};
  g.dice = null;
  g.stage = "roll";
  g.turn += 1;
  if (g.turn < g.seats.length) return false;
  g.turn = 0;
  g.hour += 1;
  if (g.hour >= g.hours) {
    g.over = true;
    g.stage = "over";
    return true;
  }
  const { gift } = newsOf(g);
  if (gift)
    g.seats.forEach((seat) => {
      seat.money += gift;
    });
  return false;
}
export function standings(g) {
  return g.seats.map((seat, i) => ({ seat: i, money: seat.money, shops: mine(g, i).length, worth: worth(g, i) })).sort((a, b) => b.worth - a.worth);
}

// How the neighbours play. Each looks at every way to walk and the job at the end of it, and has a leaning.
export const LEANINGS = {
  Joan: { up: 1.15, open: 0.95, door: 1, care: 1, slip: 9 }, // looks after what's already there
  Amos: { up: 0.7, open: 1.3, door: 0.4, care: 1.3, slip: 14 }, // buys anything with a door
  Peg: { up: 0.95, open: 1, door: 2, care: 0.7, slip: 11 }, // wants a row
};
const visits = (g) => (g.hours - g.hour) * (g.seats.length - 1) * 0.05;
const clocks = (g) => (g.hours - g.hour) * 0.33;
const earns = (g, id, level, doors) => usual(g, id, level, doors) * (visits(g) + TUNE.take * clocks(g));
function bestJob(g, who, at, money, lean, half) {
  let best = { value: 0, job: null };
  const place = PLACES[at];
  const try_ = (value, job) => {
    if (value > best.value) best = { value, job };
  };
  if (place.shop && g.shops[place.id].owner === null && priceOf(g, place.id) <= money) {
    const near = [at - 1, at + 1].filter((k) => PLACES[k]?.shop && g.shops[PLACES[k].id].owner === who).length;
    try_((earns(g, place.id, 0, near) + PLACES[at].price * 0.25 + near * 8 * lean.door + (PLACES[at].price - priceOf(g, place.id))) * lean.open, { open: place.id });
  }
  for (const id of mine(g, who)) {
    const { level } = g.shops[id];
    if (level >= TOP) continue;
    const cost = upCost(g, id, half === true || half === id);
    if (cost > money) continue;
    const d = nextDoor(g, id);
    try_((earns(g, id, level + 1, d) - earns(g, id, level, d)) * lean.up - cost, { up: id, cost });
  }
  return best;
}
function endValue(g, who, at, lean) {
  const place = PLACES[at];
  let money = g.seats[who].money;
  let value = 0;
  let half = place.id === "yard";
  if (place.id === "green") {
    money += STALL;
    value += STALL;
  }
  if (place.shop) {
    const { owner } = g.shops[place.id];
    if (owner === who) half = place.id;
    else if (owner !== null) {
      const c = charge(g, place.id);
      money -= c;
      value -= c * lean.care * (1 + 1 / g.seats.length);
    }
  }
  return { ...bestJob(g, who, at, money, lean, half), base: value };
}
/** Which way to walk. */
export function chooseWay(g, lean = LEANINGS.Joan, slip = lean.slip) {
  let best = null;
  for (const way of ways(g)) {
    const seen = way.to === 9 ? chooseStop(g, lean, slip).score : (({ value, base }) => value + base)(endValue(g, g.turn, way.to, lean));
    const score = seen + (way.passes ? clockPays(g, g.turn) : 0) + way.steps * 1.2 + (g.random() - 0.5) * slip * 2;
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
export const chooseJob = (g, lean = LEANINGS.Joan) => bestJob(g, g.turn, g.seats[g.turn].at, g.seats[g.turn].money, lean, g.half).job;
