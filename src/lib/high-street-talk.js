// Everything High Street says that depends on how the street stands: whose turn it is, what a place would mean, and what just happened. No React.
import { PLACES, charge, clockPays, jobs, newsOf, nextDoor, priceOf, standings, usual } from "./high-street-rules.js";
import { CLOSING, KEEPERS, PLACE_WORDS } from "./high-street-words.js";

export const cap = (words) => words[0].toUpperCase() + words.slice(1);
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

export function clockWords(g) {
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
  return money < 0 ? `There’s £${-money} on the slate. Nothing can be bought until it’s cleared.` : `£${money} in hand, and you’re at ${PLACES[at].name}.`;
}

/** What stopping at a place would mean for whoever's turn it is. */
export function meaning(g, { to, passes }) {
  const place = PLACES[to];
  const pays = clockPays(g, g.turn);
  const clock = passes ? ` Passes the clock, £${pays}.` : "";
  if (place.id === "clock") return `Pays £${pays}.`;
  if (!place.shop) return { yard: `Do up a shop for half price.${clock}`, bus: `Get off at any shop you like.${clock}`, green: `£10 from the stall.${clock}` }[place.id];
  const { owner } = g.shops[place.id];
  if (owner === null) {
    const cost = priceOf(g, place.id);
    const short = cost > g.seats[g.turn].money + (passes ? pays : 0);
    return `To let, £${cost}${short ? ", more than you have" : ""}.${clock}`;
  }
  return owner === g.turn ? `Yours. Do it up for half price.${clock}` : `${does(g, owner, "charges", "charge")} you £${charge(g, place.id)}.${clock}`;
}
/** What a place is, for pointing at it. */
export function about(g, at) {
  const place = PLACES[at];
  if (!place) return "";
  if (!place.shop) return { clock: "The town clock. Passing it pays you.", yard: "The builder’s yard. Doing up is half price here.", bus: "The bus stop. Get off at any shop.", green: "The green. The stall gives you £10." }[place.id];
  const { owner } = g?.shops[place.id] ?? {};
  if (!g) return cap(place.name);
  return owner === null ? `${cap(place.name)}, to let for £${priceOf(g, place.id)}` : `${cap(place.name)}, ${isYou(g, owner) ? "yours" : who(g, owner)}, charges £${charge(g, place.id)}`;
}

/** Who speaks where you've stopped, what they say, and what happened getting there: { keeper, says, what }. */
export function arrival(g) {
  const i = g.turn;
  const seat = g.seats[i];
  const place = PLACES[seat.at];
  const { passed, paid, to, stall } = g.out;
  const what = [];
  if (passed) what.push(isYou(g, i) ? `You pass the clock and collect £${passed}.` : `${Who(g, i)} passes the clock and collects £${passed}.`);
  if (paid) what.push(`${does(g, i, "pays", "pay")} ${who(g, to)} £${paid} at ${place.name}.`);
  if (paid && seat.money < 0) what.push(`£${-seat.money} is on the slate.`);
  if (stall) what.push(`£${stall} from the stall.`);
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
  if (canOpen) {
    const doors = near(g, indexOf(open));
    acts.push({ label: `Open ${nameOf(open)}, £${priceOf(g, open)}`, small: `Charges £${usual(g, open, 0, doors)}${doors ? ", next door to yours" : ""}.`, value: { open } });
  }
  const then = (id) => usual(g, id, g.shops[id].level + 1);
  const gain = ({ id, cost }) => (then(id) - usual(g, id)) / cost;
  for (const { id, cost } of up.filter((job) => job.can).sort((a, b) => gain(b) - gain(a))) acts.push({ label: `Do up ${nameOf(id)}, £${cost}`, small: `Charges £${usual(g, id)} now, then £${then(id)}.`, value: { up: id }, at: indexOf(id) });
  return [...acts, { label: acts.length ? "Keep the money" : "Carry on", value: null }];
}
/** Why the shop you're at can't be opened, when that's only the money. */
export function tooDear(g) {
  const { open, canOpen } = jobs(g);
  return open && !canOpen ? `It’s £${priceOf(g, open)} to open, more than you have.` : "";
}
export const doing = (g, job) => (job.open ? `${does(g, g.turn, "puts", "put")} the shutters up at ${nameOf(job.open)}.` : `Jack’s round with the ladder, doing up ${nameOf(job.up)}.`);
export function done(g, job, cost) {
  if (job.open) return `${does(g, g.turn, "opens", "open")} ${nameOf(job.open)} for £${cost}.${nextDoor(g, job.open) ? " It’s next door to another, so they both charge more." : ""}`;
  return `${does(g, g.turn, "does", "do")} up ${nameOf(job.up)} for £${cost}. It charges £${usual(g, job.up)} now.`;
}
export const walking = (g, steps) => `${does(g, g.turn, "walks", "walk")} ${steps}.`;
export const riding = (g, id) => `${does(g, g.turn, "takes", "take")} the number four to ${nameOf(id)}.`;

/** Who had the best street: { heading, said, winners, table }. */
export function ending(g) {
  const table = standings(g);
  const winners = table.filter((row) => row.worth === table[0].worth).map((row) => row.seat);
  if (winners.length > 1) return { heading: `${cap(list(winners.map((i) => who(g, i))))} share the best street`, said: CLOSING.tied, winners, table };
  const [best] = winners;
  const { person, name } = g.seats[best];
  return { heading: `${does(g, best, "has", "have")} the best street`, said: person ? CLOSING[isSolo(g) ? "you" : "person"] : CLOSING[name], winners, table };
}
