// High Street's book: every dollar that's come in or gone out, and why. The rules write it as money moves; this reads it back. No React.
import { DAY, PLACES, TOP, charge, isLast, mine, offerPrice, priceOf, upCost, usual } from "./high-street-rules.js";
import { NOTICES } from "./high-street-notices.js";
import { about, cap, clockWords, dayName, who, Who } from "./high-street-talk.js";

const nameOf = (at) => PLACES[at].name;
const theirs = (g, i) => who(g, i);
/** What each kind of line says to the person whose money it is. `at` is a place, but for a notice it's which one. */
const WORDS = {
  ends: (g, at) => `Passed ${nameOf(at)}, and emptied the tills`,
  rates: (g, at) => `Rates, at ${nameOf(at)}`,
  paid: (g, at, to) => `Stopped at ${nameOf(at)}, which is ${theirs(g, to) === "you" ? "yours" : `${theirs(g, to)}’s`}`,
  took: (g, at, to) => `${Who(g, to)} stopped at ${nameOf(at)}`,
  open: (g, at) => `Opened ${nameOf(at)}`,
  up: (g, at) => `Did up ${nameOf(at)}`,
  bought: (g, at, to) => `Bought ${nameOf(at)} from ${theirs(g, to)}`,
  sold: (g, at, to) => `Sold ${nameOf(at)} to ${theirs(g, to)}`,
  green: () => "The stall on the green",
  market: () => "A pitch at the market",
  station: () => "Everybody off the train",
  notice: (g, at) => `The noticeboard. ${NOTICES[at].say}`,
  others: (g, at, to) => `${Who(g, to)} read the noticeboard. ${NOTICES[at].say}`,
  gift: () => "The church roof money",
  wait: () => "Missed a turn at the crossing",
};
const whole = (value, from, to) => Number.isSafeInteger(value) && value >= from && value <= to;
/** A saved book, or an empty one if any of it doesn't make sense: a street can go on without. */
export function parseBook(from, { hour, seats }) {
  if (!Array.isArray(from) || from.length > 4000) return [];
  const good = (line) => {
    if (!Array.isArray(line) || line.length !== 6) return false;
    const [when, seat, sum, why, at, to] = line;
    const onBoard = why === "notice" || why === "others";
    return whole(when, 0, hour) && whole(seat, 0, seats.length - 1) && whole(sum, -1e6, 1e6) && Object.hasOwn(WORDS, why) && whole(at, 0, (onBoard ? NOTICES : PLACES).length - 1) && (whole(to, 0, seats.length - 1) || (to === null && !["paid", "took", "bought", "sold", "others"].includes(why)));
  };
  return from.every(good) ? from.map((line) => [...line]) : [];
}

const sum = (lines) => lines.reduce((total, line) => total + line[2], 0);
/** One person's page, the newest hour first: { hours: [{ hour, words, lines: [{ words, sum }] }], start }. `start` is what they had before the first line. */
export function page(g, i) {
  const lines = g.book.filter((line) => line[1] === i);
  const hours = [];
  for (const [hour, , amount, why, at, to] of lines) {
    if (hours.at(-1)?.hour !== hour) hours.push({ hour, words: clockWords({ ...g, hour, over: false }), lines: [] });
    hours.at(-1).lines.push({ words: WORDS[why](g, at, to), sum: amount });
  }
  return { hours: hours.reverse(), start: g.seats[i].money - sum(lines) };
}

const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
/** A whole day added up: { title, rows: [{ seat, came, went }], said }. */
export function daySummary(g, day) {
  const of = g.book.filter(([hour]) => !isLast(g) || Math.floor(hour / DAY) === day);
  const rows = g.seats.map((seat, i) => {
    const own = of.filter((line) => line[1] === i);
    return { seat: i, came: sum(own.filter((line) => line[2] > 0)), went: -sum(own.filter((line) => line[2] < 0)) };
  }).filter(({ seat }) => g.seats[seat].out === null || g.seats[seat].out >= day * DAY);
  const said = [];
  const calls = new Map();
  for (const [, , amount, why, at] of of) if (why === "took") {
    const shop = calls.get(at) ?? { at, sum: 0, n: 0 };
    calls.set(at, { at, sum: shop.sum + amount, n: shop.n + 1 });
  }
  const [busy] = [...calls.values()].sort((a, b) => b.sum - a.sum);
  if (busy) said.push(`${cap(nameOf(busy.at))} did best, with ${busy.n === 1 ? "one call" : `${busy.n} calls`} and $${busy.sum}.`);
  const [dear] = of.filter((line) => line[3] === "paid").sort((a, b) => a[2] - b[2]);
  if (dear && !(busy.n === 1 && busy.at === dear[4])) said.push(`The dearest stop was ${nameOf(dear[4])}, where ${who(g, dear[1])} paid $${-dear[2]}.`);
  const waits = g.seats.map((seat, i) => [i, of.filter((line) => line[1] === i && line[3] === "wait").length]).filter(([, n]) => n);
  if (waits.length) said.push(`The crossing held up ${waits.map(([i, n]) => `${who(g, i)} ${times(n)}`).join(", ")}.`);
  return { title: isLast(g) ? `${dayName(day * DAY)}, shut up for the night` : "The day, added up", rows, said };
}

const DONE = ["Opened", "Done up", "Twice", "Three times"];
/** What's been taken there, as far back as the book goes. */
const tillAt = (g, at) => { const took = g.book.filter((line) => line[3] === "took" && line[4] === at); return took.length ? `$${sum(took)} in the till, from ${took.length === 1 ? "one call" : `${took.length} calls`}.` : ""; };
export const tillLine = (g, at) => (g && tillAt(g, at)) || "Nothing in the till yet.";
/** Everything there is to know about a place: { name, keeper, line, about, prices: [[label, charge, now]] }. */
export function placePage(g, at) {
  const { id, name, shop, keeper, price } = PLACES[at];
  if (!shop) return { name: cap(name), keeper: null, line: about(g, at).replace(/^.*?\. /, ""), about: "", prices: [] };
  const { owner, level } = g?.shops[id] ?? { owner: null, level: 0 }, line = [];
  if (owner === null) line.push(g ? `To let for $${priceOf(g, id)}. Stop here on your turn and you can open it.` : `It’ll be to let for $${price} when the street opens.`);
  else {
    const yours = who(g, owner) === "you";
    line.push(`${yours ? "Yours" : `${who(g, owner)}’s`}, and it charges $${charge(g, id)}.`);
    if (level === TOP) line.push("It’s all done up, so nobody can buy it.");
    else line.push(yours ? `Doing it up${level ? " again" : ""} costs $${upCost(g, id, false)}, and to buy it from you would cost somebody $${offerPrice(g, id)}.` : `It’s $${offerPrice(g, id)} to buy.`);
    line.push(tillAt(g, at));
  }
  const street = g ?? { shops: Object.fromEntries(PLACES.filter((one) => one.shop).map((one) => [one.id, { owner: null, level: 0 }])) };
  const doors = owner === null ? 0 : [at - 1, at + 1].filter((k) => PLACES[k]?.shop && mine(g, owner).includes(PLACES[k].id)).length;
  return {
    name: cap(name),
    keeper,
    line: line.filter(Boolean).join(" "),
    about: doors ? `Next door to ${doors === 1 ? "another" : "two more"} of the same person’s, so it charges more.` : "Half as much again for each shop next door that’s the same person’s.",
    prices: DONE.map((label, k) => [label, usual(street, id, k, doors), owner !== null && k === level]),
  };
}
