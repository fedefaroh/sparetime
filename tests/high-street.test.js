import test from "node:test";
import assert from "node:assert/strict";
import { GOODS, HIGH, WIDE, along, chimneys, drawPeople, drawTown, face, placeAt, spot } from "../src/lib/high-street-draw.js";
import { daySummary, page, placePage } from "../src/lib/high-street-book.js";
import { LESSONS, drawBill, drawStop } from "../src/lib/high-street-how.js";
import { BIG, SMALL, makeNews, newsAt, newsNumber } from "../src/lib/high-street-news.js";
import { drawPlace, drawRoom } from "../src/lib/high-street-rooms.js";
import { DAY, FLOOR, LEANINGS, PLACES, ROUND, START, TOP, answerOffer, canRefuse, charge, clockGives, chooseJob, chooseSell, chooseStop, chooseWay, clockPays, createGame, dayOf, doUp, isIn, jobs, makeOffer, mine, next, offerHere, offerPrice, openShop, playOut, priceOf, ratesAt, ride, roll, standings, usual, walk, ways, worth } from "../src/lib/high-street-rules.js";
import { NOTICES } from "../src/lib/high-street-notices.js";
import { HIGH_STREET_KEY, isUnderWay, newsFor, parseStreet, resultsLine, seatsFor, setLine, streetText, withNeighbour, withPeople, withResult } from "../src/lib/high-street-saved.js";
import { BRIEFLY, answered, arrival, askOwner, check, clockWords, done, ending, falling, jobActs, meaning, ratesLine, ratesNews, standing, tooDear, turnTitle, warning } from "../src/lib/high-street-talk.js";
import { CLOSING, KEEPERS, NEIGHBOURS, PLACE_WORDS, TO_AN_OFFER } from "../src/lib/high-street-words.js";
import { Light } from "../src/lib/night-drive-light.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";
import { savedWork } from "../src/lib/saved-work.js";

const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const at = (id) => PLACES.findIndex((place) => place.id === id);
const SHOPS = PLACES.filter((place) => place.shop);
const alone = { mode: "nine", people: 1, near: NEIGHBOURS, hours: 12 };
const last = { ...alone, mode: "last" };
const street = (set = alone, seed = 4) => createGame({ mode: set.mode, seats: seatsFor(set), hours: set.hours, news: makeNews(newsFor(set), seeded(seed)), random: seeded(seed) });
const quiet = (seats = 2) => createGame({ seats: Array.from({ length: seats }, (_, i) => ({ person: i === 0, name: i ? NEIGHBOURS[i - 1] : "You" })), news: [] });

/** One turn, played well. `see` is called after every step of it. */
function turn(g, see = () => {}) {
  const lean = LEANINGS[g.seats[g.turn].name] ?? LEANINGS.Joan;
  see();
  roll(g);
  see();
  walk(g, chooseWay(g, lean).steps);
  see();
  if (g.stage === "bus") {
    ride(g, chooseStop(g, lean).id);
    see();
  }
  const job = chooseJob(g, lean);
  if (job?.open) openShop(g, job.open);
  else if (job?.up) doUp(g, job.up);
  else if (job?.offer) makeOffer(g);
  see();
  if (g.stage === "offer") {
    answerOffer(g, chooseSell(g));
    see();
  }
  next(g);
}

test("the town: thirty-six places in a ring, twenty-seven of them shops, each with somebody to keep it", () => {
  assert.equal(ROUND, 36);
  assert.equal(SHOPS.length, 27);
  assert.equal(new Set(SHOPS.map((place) => place.keeper)).size, 27);
  for (const { id, keeper } of SHOPS) {
    assert.ok(GOODS[id], id);
    for (const when of ["empty", "opened", "yours", "paid", "done", "shut", "sold"]) assert.ok(KEEPERS[keeper][when], `${keeper} ${when}`);
  }
  for (const place of PLACES.filter((one) => !one.shop)) assert.equal(PLACE_WORDS[place.id].length, 2, place.id);
  for (const who of ["you", "person", "tied", ...NEIGHBOURS]) assert.ok(CLOSING[who].length, who);
});

test("walking: one dice, the other or both, and past the clock you're paid", () => {
  const g = quiet();
  g.dice = [2, 5];
  assert.deepEqual(ways(g).map(({ steps }) => steps), [2, 5, 7]);
  g.dice = [3, 3];
  assert.deepEqual(ways(g).map(({ steps }) => steps), [3, 6]);
  g.seats[0].at = 34;
  g.stage = "walk";
  assert.deepEqual(ways(g).map(({ to, passes }) => [to, passes]), [[1, "clock"], [4, "clock"]]);
  walk(g, 6);
  assert.equal(g.out.passed, 10);
  assert.equal(g.seats[0].money, START + 10);
  // The other end of town pays as well, and stopping there counts as passing it.
  g.seats[0].at = at("bus") - 3;
  assert.deepEqual(ways(g).map(({ passes }) => passes), ["bus", "bus"]);
  walk(g, 3);
  assert.deepEqual([g.out.passed, g.stage], [10, "bus"]);
});

test("one job a turn, whichever it is", () => {
  const g = quiet();
  g.seats[0].at = 1;
  g.stage = "job";
  assert.ok(openShop(g));
  assert.equal(g.seats[0].money, START - 20);
  assert.equal(doUp(g, "barber"), false, "that was the job");
  assert.equal(openShop(g), false);
  next(g);
  next(g);
  g.stage = "job";
  assert.ok(doUp(g, "barber"));
  assert.equal(doUp(g, "barber"), false);
  g.stage = "job";
  g.shops.barber.level = TOP;
  assert.equal(doUp(g, "barber"), false, "there's nothing left to do to it");
});

test("next door charges more, and what you can't pay goes on the slate", () => {
  const g = quiet();
  g.shops.barber.owner = 1;
  const before = usual(g, "barber");
  g.shops.honey.owner = 1;
  assert.equal(usual(g, "barber"), Math.round(20 * 0.3 * 1.5));
  assert.ok(usual(g, "barber") > before);
  Object.assign(g.seats[0], { money: 3 });
  g.dice = [1, 4];
  walk(g, 1);
  assert.equal(g.seats[0].money, 3 - g.out.paid);
  assert.ok(g.seats[0].money < 0 && !g.over);
  assert.deepEqual([g.out.to, g.seats[1].money], [1, START + 3 + g.out.paid]);
  g.seats[0].at = 3;
  assert.equal(jobs(g).canOpen, false, "nothing's bought on the slate");
  assert.match(standing(g), /on the slate/);
});

test("the news changes the hour it's in, and nothing after it", () => {
  const g = quiet();
  const say = (n) => { g.news = [n]; };
  g.shops.hats = { owner: 1, level: 1 };
  const [plain, pays, price] = [charge(g, "hats"), clockPays(g, 1), priceOf(g, "tea")];
  say(BIG.find((n) => n.quiet));
  assert.equal(charge(g, "hats"), Math.round(plain / 2));
  say(BIG.find((n) => n.twice?.includes("hats")));
  assert.equal(charge(g, "hats"), plain * 2);
  say(BIG.find((n) => n.chimes));
  assert.equal(clockPays(g, 1), pays * 2);
  say(BIG.find((n) => n.cheap));
  assert.equal(priceOf(g, "tea"), price - 8);
  say(BIG.find((n) => n.short));
  g.dice = [2, 3];
  assert.equal(ways(g).length, 2);
  g.hour = 1;
  assert.equal(charge(g, "hats"), plain);
  for (const { twice = [] } of BIG) for (const id of twice) assert.ok(SHOPS.some((place) => place.id === id), id);
});

test("news is saved by number, and every number comes back as the same news", () => {
  for (const news of [...BIG, ...makeNews(24, seeded(1))]) assert.equal(newsAt(newsNumber(news)), news);
  for (const number of [-1, BIG.length, 99, 100 + SMALL.length, "x", null]) assert.equal(newsAt(number), undefined, String(number));
});

test("many whole days: the money adds up, every line makes sense, and nobody's put out", () => {
  const winners = { You: 0, Joan: 0, Amos: 0, Peg: 0 };
  for (let day = 0; day < 240; day += 1) {
    const g = street({ ...alone, hours: day % 8 ? 12 : 24 }, day + 1);
    const began = g.seats.map((seat) => seat.money);
    let turns = 0;
    while (!g.over) {
      const before = g.seats.reduce((sum, seat) => sum + seat.money, 0);
      const i = g.turn;
      turn(g, () => {
        const words = [turnTitle(g), standing(g), clockWords(g), arrival(g).what, arrival(g).says, ...jobActs(g).flatMap((act) => [act.label, act.small ?? ""]), ...(g.stage === "walk" ? ways(g).map((way) => meaning(g, way)) : [])].join(" ");
        if (/undefined|NaN|null|\$-/.test(words)) assert.fail(words);
      });
      turns += 1 + g.waited.length;
      assert.ok(Number.isFinite(before) && g.seats[i].at >= 0 && g.seats[i].at < ROUND);
    }
    assert.ok(turns >= g.hours * 4 - 4 && turns <= g.hours * 4, `${turns}`);
    // The book has every dollar in it: it adds up to exactly what everybody has, and every line of it reads.
    g.seats.forEach((_, i) => {
      const { hours, start } = page(g, i);
      assert.equal(start, began[i], `day ${day}, ${g.seats[i].name}`);
      assert.doesNotMatch(hours.flatMap(({ words, lines }) => [words, ...lines.map((line) => line.words)]).join(" "), /undefined|NaN|null|\$-/);
    });
    const { rows, said: added } = daySummary(g, 0);
    rows.forEach(({ seat, came, went }) => assert.equal(began[seat] + came - went, g.seats[seat].money));
    assert.doesNotMatch(added.join(" "), /undefined|NaN|null|\$-/);
    const { winners: best, heading, said, table } = ending(g);
    assert.ok(heading && said.length && table[0].worth >= table.at(-1).worth);
    for (const i of best) winners[g.seats[i].name] += 1 / best.length;
    assert.equal(worth(g, 0), g.seats[0].money + mine(g, 0).reduce((sum, id) => sum + PLACES.find((place) => place.id === id).price, 0));
  }
  for (const [name, wins] of Object.entries(winners)) assert.ok(wins / 240 > 0.12 && wins / 240 < 0.42, `${name} ${wins}`);
});

test("leaving at any moment: the street comes back exactly as it was, and nothing can be had twice", () => {
  const all = new Set();
  for (const set of [alone, { mode: "nine", people: 3, near: ["Peg"], hours: 24 }, { mode: "nine", people: 4, near: [], hours: 12 }, last, { ...last, people: 2, near: ["Amos"], hours: 24 }]) {
    const g = street(set, 9);
    const seen = new Set();
    const check = () => {
      seen.add(g.stage);
      const back = parseStreet(streetText({ set, game: g, played: 2, best: 1, lasted: 3, stood: 1 }));
      const plain = ({ random, counted, fell, waited, ...rest }) => ({ ...rest, seats: rest.seats.map(({ name, figure, person, money, at, low, out, kept, wait }) => ({ name, figure, person, money, at, low, out, kept, wait })) });
      assert.ok(back.game, g.stage);
      assert.deepEqual(plain(back.game), plain(g));
      assert.deepEqual([back.played, back.best, back.lasted, back.stood, back.set], [2, 1, 3, 1, set]);
    };
    while (!g.over) turn(g, check);
    check();
    for (const stage of ["bus", "done", "job", "over", "roll", "walk"]) assert.ok(seen.has(stage), stage);
    for (const stage of seen) all.add(stage);
  }
  assert.ok(all.has("offer"), "and while an offer's being thought about");
});

test("a damaged street is put away, and the rest is kept", () => {
  const g = street();
  roll(g);
  const good = JSON.parse(streetText({ set: alone, game: g, played: 3, best: 1 }));
  const broken = [{ stage: "job", dice: null }, { stage: "bus" }, { stage: "toString" }, { hours: 13 }, { hour: 12 }, { turn: 4 }, { news: [] }, { news: good.game.news.map(() => 50) }, { seats: [good.game.seats[0]] }, { seats: good.game.seats.map((seat) => ({ ...seat, money: null })) }, { seats: good.game.seats.map((seat) => ({ ...seat, at: ROUND })) }, { seats: good.game.seats.map((seat) => ({ ...seat, person: false, name: "Joan" })) }, { shops: { tea: { owner: 7, level: 1 } } }, { shops: { tea: { owner: 1, level: 9 } } }, { out: { paid: 5, to: 9 } }];
  for (const change of broken) {
    const back = parseStreet(JSON.stringify({ ...good, game: { ...good.game, ...change } }));
    assert.equal(back.game, null, JSON.stringify(change));
    assert.equal(back.played, 3);
  }
  assert.ok(parseStreet(JSON.stringify(good)).game);
  for (const raw of [null, "", "{", "[]", "null", '{"version":9}', '{"version":1,"set":{"people":9,"near":"Joan","hours":5},"played":-1,"best":4,"game":[]}']) assert.deepEqual(parseStreet(raw), { set: { ...alone }, game: null, played: 0, best: 0, lasted: 0, stood: 0 }, String(raw));
});

test("who plays: never one alone, and never more than four", () => {
  let set = alone;
  for (const [name, left] of [["Joan", 2], ["Amos", 1], ["Peg", 1]]) {
    set = withNeighbour(set, name);
    assert.equal(set.near.length, left);
  }
  for (const people of [4, 3, 2, 1]) {
    set = withPeople({ ...alone }, people);
    assert.ok(people + set.near.length <= 4 && people + set.near.length > 1);
    for (const name of NEIGHBOURS) assert.ok(people + withNeighbour(set, name).near.length <= 4 || people === 4);
  }
  assert.deepEqual(seatsFor({ people: 2, near: ["Peg"] }).map(({ name }) => name), ["Stripes", "Checks", "Peg"]);
  assert.equal(turnTitle(street({ people: 2, near: ["Peg"], hours: 12 })), "Stripes, your turn");
});

test("a finished street is counted once, and yours only when you play alone", () => {
  const g = street();
  while (!g.over) turn(g);
  g.seats[0].money = 5000;
  let all = withResult({ ...parseStreet(null) }, g);
  assert.deepEqual([all.played, all.best], [1, 1]);
  all = withResult(parseStreet(streetText(all)), parseStreet(streetText(all)).game);
  assert.deepEqual([all.played, all.best], [1, 1], "looking at the end again");
  assert.equal(resultsLine(all), "The street’s been open once. You had the best of it once.");
  assert.equal(resultsLine(parseStreet(null)), "");
  assert.equal(ending(g).heading, "You have the best street");
  assert.equal(isUnderWay(g), false);
  const four = street({ people: 4, near: [], hours: 12 });
  while (!four.over) turn(four);
  all = withResult(parseStreet(null), four);
  assert.deepEqual([all.played, all.best], [1, 0]);
});

test("Your work says what's kept, and a reset clears it", () => {
  const line = (all) => savedWork((key) => (key === HIGH_STREET_KEY ? streetText(all) : null), [HIGH_STREET_KEY]).find(({ program }) => program.id === "high-street")?.line;
  assert.match(line({ set: alone, game: street(), played: 2, best: 0 }), /street in progress.*2 streets finished/i);
  assert.deepEqual(SAVED_DATA["high-street"].keys, [HIGH_STREET_KEY]);
});

test("the picture: every place can be pressed, and it draws in every light and weather, and with every shop however it's done", () => {
  for (let at = 0; at < ROUND; at += 1) {
    const [x, y, w, h] = spot(at).box;
    assert.equal(placeAt(x + w / 2, y + h / 2), at);
    const here = along(at);
    assert.ok(here.x > 0 && here.x < WIDE && here.y > 0 && here.y <= HIGH);
  }
  const g = street();
  SHOPS.forEach(({ id }, i) => { g.shops[id] = i % 5 ? { owner: i % 4, level: i % 4 } : { owner: null, level: 0 }; });
  for (const sky of ["clear", "rain", "fog", "snow"]) for (const day of [0, 0.5, 0.7, 1]) {
    const p = drawTown(g, day, sky, (id) => id === "tea");
    drawPeople(p, { people: g.seats.map((seat, i) => ({ seat: i, name: seat.figure, far: i * 4.5, moving: i === 1, turn: i === 0 })), ways: [{ at: 3, label: "3", on: true }], time: 2, sky, day, bus: 300, calm: false, smoke: chimneys(g), painter: { x: 200, y: 140, age: 0.4 }, tags: [{ x: 100, y: 60, words: "+$12", age: 0.2 }] });
    assert.ok(p.level.every(Number.isFinite), `${sky} ${day}`);
  }
  for (const { id, shop } of PLACES) for (const day of [0, 1]) {
    if (id === "clock") continue;
    const rooms = shop ? [{ owner: null, level: 0 }, { owner: 0, level: 0 }, { owner: 3, level: TOP }].map((one) => drawRoom(id, one, day)) : [drawPlace(id, day)];
    for (const p of rooms) assert.ok(p.level.every(Number.isFinite) && p.level.some((v) => v > 0.6), id);
  }
  for (const { keeper } of SHOPS) assert.ok(face(keeper) instanceof Light);
});

test("standings and what was just done read as they should", () => {
  const g = quiet();
  g.seats[0].at = 2;
  g.stage = "job";
  g.shops.barber.owner = 0;
  assert.equal(jobActs(g)[0].small, "Charges $9, next door to yours.");
  openShop(g);
  assert.equal(done(g, { open: "honey" }, 20), "You open the honey shop for $20. It’s next door to another, so they both charge more.");
  assert.equal(standings(g)[0].seat, 0);
});

const pair = (hours = 12) => createGame({ mode: "last", hours, seats: [{ person: true, name: "You" }, { person: false, name: "Joan" }, { person: false, name: "Amos" }], news: [] });

test("Last One Standing: out at $50 on the slate, or at the end of a second turn running with nothing", () => {
  const g = pair();
  g.shops.tea = { owner: 0, level: 2 };
  g.seats[0].money = FLOOR + 1;
  next(g);
  assert.deepEqual([g.seats[0].out, g.seats[0].low, warning(g, 0), g.fell], [null, true, "one turn left", null]);
  next(g);
  next(g);
  assert.equal(g.turn, 0);
  assert.match(standing(g), /this is the turn to put it right/);
  next(g);
  assert.deepEqual([g.seats[0].out, g.fell.why, g.shops.tea], [1, "round", { owner: null, level: 0 }]);
  assert.equal(falling(g, g.fell).what, "You are out: two turns running with nothing. There’s a sign up at the tea rooms, to let again.");
  next(g);
  next(g);
  assert.equal(g.turn, 1, "whoever's out is passed over");
  assert.equal(g.hour, 2);
  g.seats[1].money = FLOOR;
  assert.ok(next(g), "and that leaves one");
  assert.deepEqual([g.over, g.turn, g.fell.why, ending(g).heading], [true, 2, "slate", "Amos is the last one standing"]);
  assert.deepEqual(standings(g).map(({ seat }) => seat), [2, 1, 0]);

  const saved = pair();
  saved.seats[0].money = 0;
  next(saved);
  assert.ok(saved.seats[0].low, "nothing is nothing, on the slate or not");
  saved.seats[0].money = 6; // Joan stopped by
  next(saved);
  next(saved);
  assert.equal(saved.seats[0].low, false, "being paid in between puts it right");
});

test("Till Nine still never puts anybody out, and has no rates", () => {
  const g = quiet();
  g.seats[0].money = -400;
  for (let i = 0; i < 12; i += 1) next(g);
  assert.ok(g.seats.every(isIn) && !g.seats[0].low);
  assert.deepEqual([ratesAt(g, 40), ratesLine(g), clockGives(g, 0)], [0, "", 10]);
});

test("the rates start on the second morning, go up all the time, and are always said first", () => {
  const g = pair();
  assert.deepEqual([0, DAY - 1, DAY, DAY + 1, DAY + 2, DAY * 2].map((hour) => ratesAt(g, hour)), [0, 0, 25, 25, 50, 175]);
  assert.deepEqual([DAY, DAY + 2, DAY + 3].map((hour) => ratesAt(pair(24), hour)), [25, 25, 50]);
  assert.equal(ratesLine(g), "No rates today. From Tuesday morning each end of town takes $25, and more as it goes on.");
  g.hour = DAY;
  assert.deepEqual([clockWords(g), dayOf(g)], ["Tuesday, nine o’clock", 0]);
  assert.equal(ratesNews(g), "Rates are due from today: $25 each time you pass either end of town, and $25 more every two hours.");
  assert.equal(ratesLine(g), "Each end of town takes $25 in rates. $50 from eleven o’clock.");
  assert.equal(ratesLine({ ...g, hour: DAY * 2 - 1 }), "Each end of town takes $150 in rates. $175 from nine o’clock on Wednesday.");
  Object.assign(g.seats[0], { at: 34, money: 5, low: true });
  g.dice = [2, 6];
  const [short, long] = ways(g);
  assert.equal(meaning(g, short), "Takes $15, with the rates. That would put you out.");
  assert.equal(meaning(g, long), "Do up a shop for half price. The clock takes $15. That would put you out.");
  walk(g, 2);
  assert.deepEqual([g.out.passed, g.out.rates, g.seats[0].money], [10, 25, -10]);
  assert.match(arrival(g).what, /collect \$10\. \$25 goes on the rates\. .*out of turns/);
});

test("many whole streets of it: every one ends, with one left, everybody gets a chance, and the words hold up", () => {
  const wins = { You: 0, Joan: 0, Amos: 0, Peg: 0 };
  let rounds = 0;
  for (let n = 0; n < 240; n += 1) {
    const g = street({ ...last, hours: n % 6 ? 12 : 24 }, n + 1);
    while (!g.over) {
      const outs = g.seats.filter((seat) => !isIn(seat)).length;
      turn(g, () => {
        const words = [turnTitle(g), standing(g), clockWords(g), ratesLine(g), ratesNews(g), arrival(g).what, ...jobActs(g).flatMap((act) => [act.label, act.small ?? ""]), ...(g.stage === "walk" ? ways(g).map((way) => meaning(g, way)) : [])].join(" ");
        if (/undefined|NaN|null|\$-/.test(words)) assert.fail(words);
        assert.ok(isIn(g.seats[g.turn]));
      });
      assert.equal(g.seats.filter((seat) => !isIn(seat)).length, outs + (g.fell ? 1 : 0));
      if (g.fell) {
        const { heading, keeper, says, what } = falling(g, g.fell);
        assert.doesNotMatch([heading, keeper, says, what].join(" "), /undefined|NaN|null/);
      }
      for (const { owner } of Object.values(g.shops)) assert.ok(owner === null || isIn(g.seats[owner]));
      assert.ok(g.hour < 220, "it has to end");
    }
    const { winners, said, table } = ending(g);
    assert.deepEqual([winners, table.length, g.seats.filter(isIn).length], [[g.turn], 4, 1]);
    assert.ok(said.length);
    wins[g.seats[g.turn].name] += 1;
    if (n % 6) rounds += g.hour / 200;
  }
  assert.ok(rounds > 26 && rounds < 42, `about 35 rounds, not ${rounds}`);
  for (const [name, n] of Object.entries(wins)) assert.ok(n / 240 > 0.12 && n / 240 < 0.42, `${name} ${n}`);
});

test("Last One Standing: the rest can be played out, results are kept apart, and a damaged one is put away", () => {
  const g = street(last, 3);
  g.seats[0].money = FLOOR;
  next(g);
  assert.ok(g.fell && !g.over);
  playOut(g);
  assert.ok(g.over && g.turn > 0);
  let all = withResult(parseStreet(null), g);
  assert.deepEqual([all.played, all.best, all.lasted, all.stood], [0, 0, 1, 0]);
  assert.equal(resultsLine({ ...all, set: last }), "It’s come down to one once.");
  assert.equal(resultsLine({ ...all, set: alone }), "");
  const mineToo = street(last, 5);
  for (const seat of mineToo.seats.slice(1)) seat.money = FLOOR;
  while (!mineToo.over) next(mineToo);
  all = withResult(all, mineToo);
  assert.equal(resultsLine({ ...all, set: last }), "It’s come down to one twice. You were the last one standing once.");
  assert.equal(ending(mineToo).heading, "You are the last one standing");

  const going = street(last, 8);
  for (const seat of going.seats.slice(0, 1)) seat.money = FLOOR;
  next(going);
  const good = JSON.parse(streetText({ set: last, game: going, played: 0, best: 0, lasted: 0, stood: 0 }));
  assert.ok(parseStreet(JSON.stringify(good)).game);
  const everyone = (out) => good.game.seats.map((seat) => ({ ...seat, out }));
  for (const change of [{ turn: 0 }, { seats: everyone(0) }, { stage: "over" }, { news: good.game.news.slice(1) }, { shops: { tea: { owner: 0, level: 1 } } }]) assert.equal(parseStreet(JSON.stringify({ ...good, game: { ...good.game, ...change } })).game, null, JSON.stringify(change).slice(0, 80));
});

/** You, in Joan's tea rooms, with money. */
const inTheTeaRooms = (mode = "nine", level = 1) => {
  const g = mode === "last" ? pair() : quiet(3);
  g.shops.tea = { owner: 1, level };
  Object.assign(g.seats[0], { at: at("tea"), money: 200 });
  g.dice = [1, 2];
  g.stage = "job";
  return g;
};

test("an offer: a set price, the money goes across, and it's the turn's one job", () => {
  const g = inTheTeaRooms();
  const price = Math.round(48 * 1.4 * 1.25);
  assert.deepEqual(offerHere(g), { id: "tea", price, owner: 1, safe: false, can: true });
  assert.equal(jobActs(g)[0].label, `Offer $${price} for the tea rooms`);
  assert.equal(jobActs(g)[0].small, "Joan can say no once a day.");
  assert.ok(makeOffer(g));
  assert.equal(g.stage, "offer");
  assert.equal(makeOffer(g), false);
  assert.equal(askOwner(g).what, `You offer Joan $${price} for the tea rooms.`);
  const sale = offerHere(g);
  assert.ok(answerOffer(g, true));
  assert.deepEqual([g.seats[0].money, g.seats[1].money, g.shops.tea, g.stage], [200 - price, START + 3 + price, { owner: 0, level: 1 }, "done"]);
  assert.equal(answered(g, sale, true).what, `You buy the tea rooms from Joan for $${price}.`);
  assert.equal(openShop(g) || doUp(g, "tea") || makeOffer(g), false, "that was the job");
});

test("not for sale: once a day, and it's the next day before it can be said again", () => {
  const g = inTheTeaRooms("last");
  makeOffer(g);
  const sale = offerHere(g);
  answerOffer(g, false);
  assert.deepEqual([g.shops.tea.owner, g.seats[0].money, g.stage, canRefuse(g, 1)], [1, 200, "done", false]);
  assert.equal(answered(g, sale, false).what, "Joan says it’s not for sale.");
  g.stage = "job";
  assert.match(jobActs(g)[0].small, /can’t say no again today/);
  const back = parseStreet(streetText({ ...parseStreet(null), game: { ...g, news: makeNews(24) } })).game;
  assert.equal(canRefuse(back, 1), false, "leaving and coming back doesn't give it back");
  makeOffer(g);
  assert.deepEqual([g.shops.tea.owner, g.stage], [0, "done"], "so it's sold there and then");
  g.hour = DAY;
  assert.ok(canRefuse(g, 1));
  const nine = inTheTeaRooms();
  makeOffer(nine);
  answerOffer(nine, false);
  nine.hour = 11;
  assert.equal(canRefuse(nine, 1), false, "Till Nine is all one day");
});

test("what can't be bought: a shop done up all it can be, one you can't pay for, and your own", () => {
  const safe = inTheTeaRooms("nine", TOP);
  assert.equal(makeOffer(safe), false);
  assert.match(tooDear(safe), /isn’t for sale/);
  const poor = inTheTeaRooms();
  poor.seats[0].money = offerPrice(poor, "tea") - 1;
  assert.equal(makeOffer(poor), false);
  assert.match(tooDear(poor), /more than you have/);
  const own = inTheTeaRooms();
  own.shops.tea.owner = 0;
  assert.deepEqual([offerHere(own), makeOffer(own)], [null, false]);
  const damaged = JSON.parse(streetText({ ...parseStreet(null), game: { ...safe, stage: "offer", news: makeNews(12), hours: 12 } }));
  assert.equal(parseStreet(JSON.stringify(damaged)).game, null);
});

test("the neighbours sell in character, and nobody short of money says no", () => {
  const g = inTheTeaRooms();
  const says = (name, change = () => {}) => {
    const one = inTheTeaRooms();
    one.seats[1].name = name;
    change(one);
    return chooseSell(one);
  };
  const row = (one) => { one.shops.regal = { owner: 1, level: 0 }; };
  const better = (one) => { one.shops.hats = { owner: 1, level: 2 }; };
  assert.deepEqual([says("Joan"), says("Joan", better), says("Peg"), says("Peg", row), says("Amos", row)], [false, true, true, false, true]);
  assert.ok(says("Joan", (one) => { one.seats[1].money = 0; }));
  for (const name of NEIGHBOURS) assert.ok(TO_AN_OFFER[name].sells && TO_AN_OFFER[name].keeps);
  // Put to a person, it's theirs to answer.
  g.seats[0] = { ...g.seats[0], person: false, name: "Peg" };
  g.seats[1] = { ...g.seats[1], person: true, name: "You" };
  makeOffer(g);
  const { what, acts } = askOwner(g);
  assert.match(what, /^Peg offers you \$84 for the tea rooms\.$/);
  assert.deepEqual(acts.map(({ value }) => value), [false, true]);
  const sale = offerHere(g);
  answerOffer(g, false);
  assert.equal(answered(g, sale, false).what, "You say it’s not for sale. You can’t say that again today.");
});

test("waiting at the crossing: the next turn is missed, once, and leaving doesn't get out of it", () => {
  const g = quiet(3);
  g.seats[0].at = at("crossing") - 3;
  g.dice = [3, 4];
  g.stage = "walk";
  assert.match(meaning(g, ways(g)[0]), /miss your next turn/);
  walk(g, 3);
  assert.deepEqual([g.seats[0].wait, warning(g, 0)], [true, "at the crossing"]);
  assert.match(arrival(g).what, /You miss the next turn, and only that one/);
  next(g);
  const back = parseStreet(streetText({ ...parseStreet(null), game: { ...street(), seats: street().seats.map((seat, i) => ({ ...seat, wait: i === 0 })) } })).game;
  assert.deepEqual(back.seats.map(({ wait }) => wait), [true, false, false, false]);
  next(g);
  next(g);
  assert.deepEqual([g.turn, g.waited, g.seats[0].wait, g.hour], [1, [0], false, 1]);
  next(g);
  next(g);
  assert.deepEqual([g.turn, g.waited], [0, []], "and only the once");
});

test("everybody at the crossing at once: the street still goes on", () => {
  const g = quiet(2);
  for (const seat of g.seats) seat.wait = true;
  next(g);
  assert.deepEqual([g.turn, g.waited, g.seats.some(({ wait }) => wait)], [1, [1, 0], false]);
});

test("Station Road's own places: the market, the station, the letting office", () => {
  const g = quiet();
  const go = (id) => { Object.assign(g.seats[0], { at: at(id) - 1, money: 200 }); g.turn = 0; g.stage = "walk"; walk(g, 1); return g.seats[0].money - 200; };
  assert.deepEqual([go("market"), go("station")], [0, 10], "nothing to sell, and somebody's bags to carry");
  g.shops.tea = { owner: 0, level: 3 };
  g.shops.wool = { owner: 0, level: 0 };
  assert.deepEqual([go("market"), go("station")], [8, Math.round(usual(g, "tea") * 0.6)]);
  go("office");
  assert.equal(openShop(g, "tea"), false, "that one isn't to let");
  assert.ok(jobActs(g).some(({ label }) => label === "Open the Railway Inn, $56"));
  assert.ok(openShop(g, "inn"));
  assert.deepEqual([g.shops.inn.owner, g.seats[0].money, g.stage], [0, 144, "done"]);
  go("yard");
  assert.equal(openShop(g, "hats"), false, "only from the letting office");
});

test("every notice does what it says, and the money it moves goes somewhere", () => {
  NOTICES.forEach((notice, i) => {
    const g = quiet(3);
    g.shops.tea.owner = 0;
    g.seats[0].at = at("notice") - 1;
    g.random = () => (i + 0.5) / NOTICES.length;
    g.stage = "walk";
    const [mine0, theirs] = [g.seats[0].money, g.seats[1].money];
    walk(g, 1);
    assert.equal(g.out.notice, i);
    assert.equal(PLACES[g.seats[0].at].id, notice.to ?? "notice");
    assert.equal(g.seats[0].money - mine0, g.out.sum + (g.out.passed ?? 0) + (g.out.stall ?? 0));
    assert.equal(g.seats[1].money - theirs, 0 - (notice.all ?? 0));
    assert.equal(g.half, Boolean(notice.half));
    assert.doesNotMatch(`${arrival(g).what} ${arrival(g).says}`, /undefined|NaN/);
  });
});

test("a street from the first board: everybody's outside the same place, and Station Road's to let", () => {
  const FIRST = ["clock", "barber", "honey", "iron", "yard", "bakery", "post", "radio", "cheese", "bus", "hats", "finch", "books", "green", "chemist", "clocks", "tea", "regal"];
  const g = street();
  Object.assign(g.shops, { tea: { owner: 0, level: 2 }, barber: { owner: 1, level: 1 } });
  const old = JSON.parse(streetText({ set: alone, game: g, played: 3, best: 1, lasted: 2, stood: 1 }));
  old.version = 1;
  delete old.game.book;
  for (const { id } of SHOPS) if (!FIRST.includes(id)) delete old.game.shops[id];
  FIRST.forEach((id, i) => {
    old.game.seats.forEach((seat) => { seat.at = i; });
    const back = parseStreet(JSON.stringify(old));
    assert.ok(back.game, id);
    assert.ok(back.game.seats.every((seat) => PLACES[seat.at].id === id), id);
    assert.deepEqual([back.game.shops.tea, back.game.shops.barber, back.game.shops.inn], [{ owner: 0, level: 2 }, { owner: 1, level: 1 }, { owner: null, level: 0 }]);
    assert.deepEqual([back.played, back.best, back.lasted, back.stood, back.game.book], [3, 1, 2, 1, []]);
  });
  // It can be finished, and once it's saved again it isn't carried twice.
  const back = parseStreet(JSON.stringify(old)).game;
  const again = parseStreet(streetText({ ...parseStreet(null), game: back })).game;
  assert.deepEqual(again.seats.map(({ at }) => at), back.seats.map(({ at }) => at));
  while (!again.over) turn(again);
  old.game.seats[0].at = 18;
  assert.equal(parseStreet(JSON.stringify(old)).game, null, "there was no such place");
});

test("the book: both sides of a payment, a damaged one left out, and the last day kept", () => {
  const g = inTheTeaRooms();
  g.seats[0].at = at("tea") - 1;
  g.stage = "walk";
  walk(g, 1);
  const [mine0, theirs] = [page(g, 0), page(g, 1)];
  assert.deepEqual(mine0.hours[0].lines, [{ words: "Stopped at the tea rooms, which is Joan’s", sum: -g.out.paid }]);
  assert.deepEqual(theirs.hours[0].lines, [{ words: "You stopped at the tea rooms", sum: g.out.paid }]);
  assert.match(daySummary(g, 0).said.join(" "), /^The tea rooms did best, with one call and \$\d+\.$/);
  assert.match(placePage(g, at("tea")).line, new RegExp(`\\$${g.out.paid} in the till, from one call\\.$`));
  const waited = quiet();
  waited.seats[1].wait = true;
  next(waited);
  assert.deepEqual(page(waited, 1).hours[0].lines, [{ words: "Missed a turn at the crossing", sum: 0 }]);
  assert.match(daySummary(waited, 0).said[0], /The crossing held up Joan once/);

  const kept = street(last, 6);
  while (kept.hour < DAY * 2 && !kept.over) turn(kept);
  assert.ok(kept.over || kept.book.every(([hour]) => hour >= DAY));
  const good = JSON.parse(streetText({ ...parseStreet(null), set: last, game: kept }));
  assert.deepEqual(parseStreet(JSON.stringify(good)).game.book, kept.book);
  for (const line of [[0, 9, 5, "open", 1, null], [0, 0, 5, "toString", 1, null], [0, 0, 5, "paid", 1, null], [0, 0, "5", "open", 1, null], [0, 0, 5, "notice", 30, null], null]) {
    const { game } = parseStreet(JSON.stringify({ ...good, game: { ...good.game, book: [line] } }));
    assert.deepEqual([Boolean(game), game.book], [true, []], "the street goes on without it");
  }
});

test("asking before anything's paid for: the price, what's left, and nothing spent by asking", () => {
  const g = quiet();
  Object.assign(g.seats[0], { at: at("bakery"), money: 80 });
  g.stage = "job";
  const open = check(g, { open: "bakery" });
  assert.deepEqual([open.ask, open.what], ["Open the bakery for $28?", "You’ve $80, and that leaves $52. It’ll charge $8."]);
  assert.deepEqual(open.acts.map(({ value }) => value), [true, false]);
  assert.deepEqual([g.seats[0].money, g.stage, g.book.length], [80, "job", 0]);
  g.shops.tea = { owner: 0, level: 1 };
  assert.match(check(g, { up: "tea" }).ask, /^Do up the tea rooms for \$\d+\?$/);
  const offer = inTheTeaRooms("last");
  offer.seats[0].money = offerPrice(offer, "tea");
  assert.match(check(offer, { offer: "tea" }).what, /if it’s yes that leaves \$0\. .* one more to put it right/);
});

test("how to play, and every place's own page", () => {
  for (const mode of ["nine", "last"]) {
    const lessons = LESSONS(mode);
    assert.equal(lessons.length, 6);
    for (const { title, words, see, draw } of lessons) {
      assert.ok(title && words && see);
      assert.ok(draw().level.every(Number.isFinite), title);
    }
  }
  for (const picture of [drawBill("nine"), drawBill("last"), ...PLACES.filter(({ shop }) => !shop).map(({ id }) => drawStop(id))]) assert.ok(picture.level.every(Number.isFinite));
  const g = inTheTeaRooms();
  PLACES.forEach((place, i) => {
    for (const street of [g, null]) {
      const { name, line, about, prices } = placePage(street, i);
      assert.ok(name && line && (place.shop ? about && prices.length === TOP + 1 : BRIEFLY[place.id]), place.id);
      assert.doesNotMatch(JSON.stringify([about, line, prices]), /undefined|NaN|null/);
    }
  });
  assert.equal(setLine(alone), "Till Nine, 12 rounds: you, Joan, Amos and Peg.");
  assert.equal(setLine({ ...last, people: 2, near: [], hours: 24 }), "Last One Standing, about 75 rounds: two of you.");
});
