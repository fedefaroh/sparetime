import test from "node:test";
import assert from "node:assert/strict";
import { WHOLE, paintHouse } from "../src/lib/card-house.js";
import { dealEights } from "../src/lib/cards-eights.js";
import { CARD_TALL, NEEDS, eightsLayout, rummyLayout, solitaireLayout } from "../src/lib/cards-layout.js";
import { dealRummy } from "../src/lib/cards-rummy.js";
import { TABS, drawCarriage, planCarriage, roomOf } from "../src/lib/carriage-room.js";
import { createView } from "../src/lib/carriage-view.js";
import { dealGame, isSolitaire, tableOf } from "../src/lib/solitaire.js";

const SIZES = [[320, 568], [375, 667], [391, 806], [600, 960], [768, 1024], [844, 390], [667, 375], [940, 600], [1024, 768], [1280, 700], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const GAMES = TABS.slice(0, 5);
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const named = (list, name) => Object.fromEntries((list ?? []).map((box, i) => [`${name} ${i}`, box]));

test("The carriage: at every size everything has a place of its own, big enough to press", () => {
  for (const [w, h] of SIZES) for (const id of TABS) for (const lid of [false, true]) {
    const plan = planCarriage(w, h, { id, lid }), name = `${id}${lid ? "’s case" : ""} at ${w}×${h}`, parts = { ...named(plan.tabs, "tab"), ...named(plan.keys, "key") };
    for (const part of ["view", "felt", "says", "tally", "house", "rules", "pocket", "choice", "page"]) if (plan[part]) parts[part] = plan[part];
    for (const [part, box] of Object.entries(parts)) {
      assert.ok(box.x >= 0 && box.y >= 34 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${name}: ${part} is off the table`);
      if (/tab|key|view|choice|rules|page/.test(part)) assert.ok(Math.min(box.w, box.h) * plan.scale >= 40, `${name}: ${part} is too small to press: ${JSON.stringify(box)}`);
      for (const [other, its] of Object.entries(parts)) if (other !== part) assert.ok(apart(box, its), `${name}: ${part} is over ${other}`);
    }
    if (plan.rules) assert.ok(plan.rules.h >= 90, `${name}: no room for the rules`);
  }
});

test("The felt: every card of every game is whole on it, at every size", () => {
  const dealt = Object.fromEntries(GAMES.filter(isSolitaire).map((id) => { const game = dealGame(id); return [id, tableOf(id, game)]; }));
  const deck = Array.from({ length: 52 }, (_, card) => card), long = { hands: [deck.slice(0, 20), deck.slice(20, 40)], stock: deck.slice(40, 48), pile: deck.slice(48), result: null };
  const laid = { hands: [deck.slice(0, 11), deck.slice(11, 22)], stock: [22], pile: [23], melds: [[24, 25, 26], [27, 28, 29], [30, 31, 32], [33, 34, 35], [36, 37, 38], [39, 40, 41]], result: null };
  for (const [w, h] of SIZES) for (const id of GAMES) {
    const plan = planCarriage(w, h, { id }), room = roomOf(plan), name = `${id} at ${w}×${h}`;
    assert.ok(room.wide >= NEEDS[id].wide - 0.001 && room.tall >= NEEDS[id].least - 0.01, `${name}: the felt is too small ${JSON.stringify(room)}`);
    assert.ok(plan.card >= 30, `${name}: the cards are too small to read: ${plan.card}`);
    const layouts = isSolitaire(id) ? [solitaireLayout(id, dealt[id], 3, room)] : id === "eights" ? [eightsLayout(dealEights(), "suit", room), eightsLayout(long, "rank", room)] : [rummyLayout(dealRummy(), "suit", room), rummyLayout(laid, "suit", room)];
    for (const { cards, slots } of layouts) for (const { x, y } of [...cards, ...slots]) assert.ok(x >= -0.001 && y >= -0.001 && x + 1 <= room.wide + 0.001 && y + CARD_TALL <= room.tall + 0.001, `${name}: a card is off the felt at ${x}, ${y} of ${JSON.stringify(room)}`);
    if (!isSolitaire(id)) for (const { cards, slots } of layouts) { const mine = Math.min(...cards.filter(({ pile }) => pile === "hand").map(({ y }) => y)); for (const { y } of slots) assert.ok(y + CARD_TALL <= mine + 0.01, `${name}: the hand is over the deck`); }
  }
});

const count = (picture) => picture.reduce((many, value) => many + (value ? 1 : 0), 0);
test("The house of cards: one card more for each game won, until it's whole", () => {
  const draw = (won) => { const target = new Uint32Array(150 * 100); paintHouse(target, 150, 100, won); return target; };
  let before = draw(0);
  for (let won = 1; won <= WHOLE; won += 1) { const now = draw(won); assert.notDeepEqual(now, before, `card ${won}`); before = now; }
  assert.deepEqual(draw(WHOLE + 9), before, "and then it stands");
  assert.ok(count(before) > 1500);
});

test("The window: the valley goes by, and the blind covers it", () => {
  for (const part of ["morning", "day", "evening", "night"]) {
    const [w, h] = [320, 60], view = createView(w, h, part), at = (seconds, blind) => { const target = new Uint32Array(w * h); view.paint(target, seconds, blind); return target; };
    assert.notDeepEqual(at(0), at(1), part);
    assert.deepEqual(at(7), at(7));
    assert.deepEqual(at(3, 1).slice(w * 6, w * 40), at(9, 1).slice(w * 6, w * 40), "nothing moves behind the blind");
    const picture = drawCarriage(planCarriage(1280, 800, { id: "golf" }), part);
    assert.equal(picture.pixels.pixels.length, picture.width * picture.height);
  }
});
