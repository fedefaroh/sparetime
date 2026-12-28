// Everything High Street says that depends on how the street stands: whose turn it is, what a place would mean, and what just happened. No React.
import {
  DAY,
  FLOOR,
  PLACES,
  STALL,
  TOP,
  canRefuse,
  charge,
  clockGives,
  clockPays,
  isIn,
  isLast,
  jobs,
  moneyAfter,
  newsOf,
  nextDoor,
  offerHere,
  offerPrice,
  priceOf,
  ratesAt,
  ratesEvery,
  standings,
  usual,
  wouldFall,
} from "./high-street-rules.js";
import { CLOSING, KEEPERS, NOTHING_TO_SHUT, OVER_THE_COUNTER, PLACE_WORDS, TO_AN_OFFER } from "./high-street-words.js";

export const cap = (words) => words[0].toUpperCase() + words.slice(1);
const pounds = (n) => (n < 0 ? `−£${-n}` : `£${n}`);
const list = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const HOURS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const indexOf = (id) => PLACES.findIndex((place) => place.id === id);
const nameOf = (id) => PLACES[indexOf(id)].name;

export const isSolo = (g) => g.seats.filter((seat) => seat.person).length === 1;
const isYou = (g, i) => g.seats[i].person && isSolo(g);
export const who = (g, i) => (isYou(g, i) ? "you" : g.seats[i].name);
export const Who = (g, i) => cap(who(g, i));
/** "Joan pays", "you pay". */
const does = (g, i, they, you) => `${Who(g, i)} ${isYou(g, i) ? you : they}`;

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const dayName = (hour) => DAYS[Math.floor(hour / DAY) % 7];
const hourName = (hour) => HOURS[(9 + (hour % DAY) + 11) % 12].toLowerCase();
export function clockWords(g) {
  if (isLast(g)) return g.over ? `${dayName(g.hour)} night` : `${dayName(g.hour)}, ${hourName(g.hour)} o’clock`;
  if (g.over) return "Nine o’clock";
  const minutes = 9 * 60 + (g.hour * 720) / g.hours;
  const hour = HOURS[(Math.floor(minutes / 60) + 11) % 12];
  return minutes % 60 ? `Half past ${hour.toLowerCase()}` : `${hour} o’clock`;
}
export const newsLine = (g) => (g.over ? "The street’s shut for the night." : newsOf(g).say);
export function turnTitle(g) {
  const seat = g.seats[g.turn];
  return seat.person ? (isSolo(g) ? "Your turn" : `${seat.name}, your turn`) : `${seat.name}’s turn`;
}
export function standing(g) {
  const { money, at } = g.seats[g.turn];
  if (isLast(g) && money <= 0) {
    const owed = money < 0 ? `There’s £${-money} on the slate` : "You’ve nothing in hand";
    return g.seats[g.turn].low ? `${owed}, and this is the turn to put it right. End it with nothing and ${isSolo(g) ? "you’re" : `${g.seats[g.turn].name} is`} out.` : `${owed}. Nothing can be bought until there’s money.`;
  }
  return money < 0 ? `There’s £${-money} on the slate. Nothing can be bought until it’s cleared.` : `£${money} in hand, and you’re at ${PLACES[at].name}.`;
}

/** What the clock does now, and what it does next: "" on a street that has no rates. */
export function ratesLine(g) {
  if (!isLast(g) || g.over) return "";
  const now = ratesAt(g);
  if (!now) return `No rates today. From ${dayName(DAY)} morning the clock takes £${ratesAt(g, DAY)}, and more as it goes on.`;
  let hour = g.hour;
  while (ratesAt(g, hour) === now) hour += 1;
  return `The clock takes £${now} in rates. £${ratesAt(g, hour)} from ${hourName(hour)} o’clock${hour % DAY ? "" : ` on ${dayName(hour)}`}.`;
}
/** What's said over the radio at the top of the hour, when the rates have just changed. */
export function ratesNews(g) {
  const now = ratesAt(g);
  if (!now || now === ratesAt(g, g.hour - 1)) return "";
  return g.hour === DAY ? `Rates are due from today: £${now} each time you pass the clock, and £${now} more every ${ratesEvery(g) === 2 ? "two" : "three"} hours.` : `The rates are £${now} now.`;
}
const clockDoes = (g, i) => {
  const gives = clockGives(g, i);
  return gives < 0 ? `takes £${-gives}` : `pays £${gives}`;
};
export const clockLine = (g, i) => `clock ${clockDoes(g, i)}`;
/** What somebody's purse says under the money, when there's something they should know. */
export function warning(g, i) {
  const { money, low, out } = g.seats[i];
  if (out !== null) return `out, ${dayName(out)}`;
  return low && money <= 0 ? "one turn left" : "";
}

/** What stopping at a place would mean for whoever's turn it is. */
export function meaning(g, way) {
  return stopping(g, way) + (wouldFall(g, moneyAfter(g, way)) ? ` That would put ${isSolo(g) ? "you" : g.seats[g.turn].name} out.` : "");
}
function stopping(g, { to, passes }) {
  const place = PLACES[to];
  const pays = clockGives(g, g.turn);
  const rates = ratesAt(g);
  const clock = !passes ? "" : rates ? ` The clock ${clockDoes(g, g.turn)}.` : ` Passes the clock, £${pays}.`;
  if (place.id === "clock") return rates ? `${cap(clockDoes(g, g.turn))}, with the rates.` : `Pays £${pays}.`;
  if (!place.shop) return { yard: `Do up a shop for half price.${clock}`, bus: `Get off at any shop you like.${clock}`, green: `£${STALL} from the stall.${clock}` }[place.id];
  const { owner } = g.shops[place.id];
  if (owner === null) {
    const cost = priceOf(g, place.id);
    const short = cost > g.seats[g.turn].money + (passes ? pays : 0);
    return `To let, £${cost}${short ? ", more than you have" : ""}.${clock}`;
  }
  if (owner === g.turn) return `Yours. Do it up for half price.${clock}`;
  const price = offerPrice(g, place.id);
  const could = g.shops[place.id].level < TOP && moneyAfter(g, { to, passes }) >= price ? ` You could offer £${price} for it.` : "";
  return `${does(g, owner, "charges", "charge")} you £${charge(g, place.id)}.${could}${clock}`;
}
/** What a place is, for pointing at it. */
export function about(g, at) {
  const place = PLACES[at];
  if (!place) return "";
  if (!place.shop)
    return {
      clock: g && ratesAt(g) ? `The town clock. It pays you what’s in your tills, and takes £${ratesAt(g)} in rates.` : "The town clock. Passing it pays you.",
      yard: "The builder’s yard. Doing up is half price here.",
      bus: "The bus stop. Get off at any shop.",
      green: "The green. The stall gives you £10.",
    }[place.id];
  const { owner } = g?.shops[place.id] ?? {};
  if (!g) return cap(place.name);
  return owner === null ? `${cap(place.name)}, to let for £${priceOf(g, place.id)}` : `${cap(place.name)}, ${isYou(g, owner) ? "yours" : who(g, owner)}, charges £${charge(g, place.id)}`;
}

/** Who speaks where you've stopped, what they say, and what happened getting there: { keeper, says, what }. */
export function arrival(g) {
  const i = g.turn;
  const seat = g.seats[i];
  const place = PLACES[seat.at];
  const { passed, rates, paid, to, stall } = g.out;
  const what = [];
  if (passed) what.push(isYou(g, i) ? `You pass the clock and collect £${passed}.` : `${Who(g, i)} passes the clock and collects £${passed}.`);
  if (rates) what.push(`£${rates} goes on the rates.`);
  if (paid) what.push(`${does(g, i, "pays", "pay")} ${who(g, to)} £${paid} at ${place.name}.`);
  if (paid && seat.money < 0) what.push(`£${-seat.money} is on the slate.`);
  if (stall) what.push(`£${stall} from the stall.`);
  const name = isYou(g, i) ? "you’re" : `${seat.name} is`;
  if (wouldFall(g, seat.money)) what.push(seat.money <= FLOOR ? `The slate only holds £${-FLOOR}.` : `${cap(name)} out of turns to clear it.`);
  else if (isLast(g) && seat.money <= 0 && !seat.low) what.push(`One more turn like that and ${name} out.`);
  if (!place.shop) {
    const [keeper, says] = PLACE_WORDS[place.id];
    return { keeper, says, what: what.join(" ") };
  }
  const { owner } = g.shops[place.id];
  const words = KEEPERS[place.keeper];
  return { keeper: place.keeper, says: owner === null ? words.empty : owner === i ? words.yours : words.paid, what: what.join(" ") };
}

const near = (g, at) => [at - 1, at + 1].filter((k) => PLACES[k]?.shop && g.shops[PLACES[k].id].owner === g.turn).length;
/** The jobs that can be done now, as things to press. The ones that earn their money back soonest come first. */
export function jobActs(g) {
  const { open, canOpen, up } = jobs(g);
  const acts = [];
  const { money } = g.seats[g.turn];
  const broke = (cost) => (isLast(g) && money - cost <= 0 ? " Leaves you with nothing." : "");
  if (canOpen) {
    const doors = near(g, indexOf(open));
    acts.push({ label: `Open ${nameOf(open)}, £${priceOf(g, open)}`, small: `Charges £${usual(g, open, 0, doors)}${doors ? ", next door to yours" : ""}.${broke(priceOf(g, open))}`, value: { open } });
  }
  const offer = offerHere(g);
  if (offer?.can) {
    const { id, price, owner } = offer;
    const their = who(g, owner);
    acts.push({ label: `Offer £${price} for ${nameOf(id)}`, small: `${canRefuse(g, owner) ? `${cap(their)} can say no once a day.` : `${cap(their)} can’t say no again today.`}${broke(price)}`, value: { offer: id } });
  }
  const then = (id) => usual(g, id, g.shops[id].level + 1);
  const gain = ({ id, cost }) => (then(id) - usual(g, id)) / cost;
  for (const { id, cost } of up.filter((job) => job.can).sort((a, b) => gain(b) - gain(a)))
    acts.push({ label: `Do up ${nameOf(id)}, £${cost}`, small: `Charges £${usual(g, id)} now, then £${then(id)}.${broke(cost)}`, value: { up: id }, at: indexOf(id) });
  return [...acts, { label: acts.length ? "Keep the money" : "Carry on", value: null }];
}
/** Why the shop you're at can't be opened, or bought from whoever has it. */
export function tooDear(g) {
  const { open, canOpen } = jobs(g);
  if (open) return canOpen ? "" : `It’s £${priceOf(g, open)} to open, more than you have.`;
  const offer = offerHere(g);
  if (!offer || offer.can || g.seats[g.turn].money <= 0) return "";
  return offer.safe ? "It’s been done up all it can be, so it isn’t for sale." : `It’d take £${offer.price} to buy it, more than you have.`;
}
/** An offer, put to whoever has the shop: { keeper, says, what, acts }. The acts are for when that's a person. */
export function askOwner(g) {
  const { id, price, owner } = offerHere(g);
  const them = isYou(g, owner) ? "you" : g.seats[owner].name;
  return {
    keeper: PLACES[indexOf(id)].keeper,
    says: OVER_THE_COUNTER.asked,
    what: `${does(g, g.turn, "offers", "offer")} ${them} £${price} for ${nameOf(id)}.${isSolo(g) || !g.seats[owner].person ? "" : ` It’s for ${them} to say.`}`,
    acts: [
      { label: "Not for sale", small: isLast(g) ? "Only once a day." : "Only once in the whole day.", value: false },
      { label: `Sell it for £${price}`, small: `Leaves ${them} with ${pounds(g.seats[owner].money + price)}.`, value: true },
    ],
  };
}
/** What an owner says, and what came of it: { keeper, says, what }, with `owner` when it's a neighbour talking and not the shopkeeper. `sale` is what offerHere gave before it was answered. */
export function answered(g, { id, price, owner }, sold) {
  const name = g.seats[owner].name;
  const what = sold ? `${does(g, g.turn, "buys", "buy")} ${nameOf(id)} from ${who(g, owner)} for £${price}.` : `${does(g, owner, "says", "say")} it’s not for sale.${isYou(g, owner) ? " You can’t say that again today." : ""}`;
  const words = TO_AN_OFFER[name];
  return words && !g.seats[owner].person ? { keeper: name, owner: true, says: words[sold ? "sells" : "keeps"], what } : { keeper: PLACES[indexOf(id)].keeper, says: sold ? KEEPERS[PLACES[indexOf(id)].keeper].sold : OVER_THE_COUNTER.kept, what };
}
export const doing = (g, job) => (job.open ? `${does(g, g.turn, "puts", "put")} the shutters up at ${nameOf(job.open)}.` : `Jack’s round with the ladder, doing up ${nameOf(job.up)}.`);
export function done(g, job, cost) {
  if (job.open) return `${does(g, g.turn, "opens", "open")} ${nameOf(job.open)} for £${cost}.${nextDoor(g, job.open) ? " It’s next door to another, so they both charge more." : ""}`;
  return `${does(g, g.turn, "does", "do")} up ${nameOf(job.up)} for £${cost}. It charges £${usual(g, job.up)} now.`;
}
export const walking = (g, steps) => `${does(g, g.turn, "walks", "walk")} ${steps}.`;
export const riding = (g, id) => `${does(g, g.turn, "takes", "take")} the number four to ${nameOf(id)}.`;

/** Somebody going: { heading, keeper, says, what, at }. `at` is the shop they're saying it in, if they had one. */
export function falling(g, { seat, why, shops }) {
  const best = [...shops].sort((a, b) => b.level - a.level)[0];
  const at = best ? indexOf(best.id) : undefined;
  const heading = `${does(g, seat, "is", "are")} out`;
  const reason = why === "slate" ? `£${-FLOOR} is all the slate holds` : "two turns running with nothing";
  const left = shops.length ? ` ${shops.length === 1 ? `There’s a sign up at ${nameOf(best.id)}, to let again.` : `${shops.length === 2 ? "Both" : `All ${shops.length}`} shops are to let again.`}` : "";
  return { heading, at, keeper: best ? PLACES[at].keeper : "Radio", says: best ? KEEPERS[PLACES[at].keeper].shut : NOTHING_TO_SHUT, what: best ? `${heading}: ${reason}.${left}` : `${cap(reason)}.` };
}
/** Whether anybody at the table still has a turn to take. */
export const anyoneLeft = (g) => g.seats.some((seat) => seat.person && isIn(seat));

/** Who had the best street: { heading, said, winners, table }. */
export function ending(g) {
  const table = standings(g);
  if (isLast(g)) {
    const [{ seat }] = table;
    const { person, name } = g.seats[seat];
    return { heading: `${does(g, seat, "is", "are")} the last one standing`, said: CLOSING.last[person ? (isSolo(g) ? "you" : "person") : name], winners: [seat], table };
  }
  const winners = table.filter((row) => row.worth === table[0].worth).map((row) => row.seat);
  if (winners.length > 1) return { heading: `${cap(list(winners.map((i) => who(g, i))))} share the best street`, said: CLOSING.tied, winners, table };
  const [best] = winners;
  const { person, name } = g.seats[best];
  return { heading: `${does(g, best, "has", "have")} the best street`, said: person ? CLOSING[isSolo(g) ? "you" : "person"] : CLOSING[name], winners, table };
}
