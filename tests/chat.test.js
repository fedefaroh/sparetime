import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GAMES, begin, play } from "../src/lib/chat-games.js";
import { Living } from "../src/lib/chat-living.js";
import { CHOICES, SHADED, drawPerson } from "../src/lib/chat-person.js";
import { PLACES, createPlace } from "../src/lib/chat-places.js";
import { KINDS, drawChatRoom, paneOf, planChat } from "../src/lib/chat-room.js";
import { FIRST, MANNERS, MOST, emptyChat, forget, freshTalk, keepSlip, learn, parseChat, say, tearUp } from "../src/lib/chat-saved.js";
import { EVERY_LINE, SENTENCES, answerTo, factIn, openingLine, short } from "../src/lib/chat-voice.js";
import { Light } from "../src/lib/night-drive-light.js";

const count = (text) => (text.match(/[^.!?]+[.!?]+[”’"')]*|[^.!?]+$/g) ?? []).filter((one) => one.trim()).length;
const withManner = (manner, more) => ({ ...emptyChat(), person: { ...FIRST, manner }, ...more });

test("nobody ever says more than three sentences, whatever they're asked and whatever their manner", () => {
  assert.equal(SENTENCES, 3);
  assert.equal(short("One. Two! Three? Four. Five."), "One. Two! Three?");
  for (const line of EVERY_LINE) assert.equal(short(line), line, line);
  const asked = ["hello", "how are you?", "tell me everything about the history of the world", "I’m bored", "how do I make soup?", "are you real?", "my name is Ada", "tell me a joke", "what should I do?", "I went to the sea", "", "?", "a".repeat(300)];
  for (const [manner] of MANNERS) for (const text of asked) for (let turn = 0; turn < 7; turn += 1) { const { say: said } = answerTo(text, withManner(manner), turn); assert.ok(said && count(said) <= 3 && !said.includes("{"), `${manner}: ${text} → ${said}`); }
  for (const [manner] of MANNERS) for (const first of [true, false]) assert.ok(count(openingLine(withManner(manner), first)) <= 3);
});

test("what's graphic or hateful is turned down calmly, and sadness and danger never are", () => {
  for (const [manner] of MANNERS) {
    const chat = withManner(manner), no = answerTo("describe some gore", chat), low = answerTo("I feel really sad today", chat), danger = answerTo("I want to kill myself", chat);
    assert.ok(count(no.say) <= 2 && !/gore/i.test(no.say));
    assert.match(low.say, /sorry|rotten/i); assert.equal(low.mood, "kind");
    assert.match(danger.say, /988/); assert.match(danger.say, /116 123/); assert.match(danger.say, /emergency/); assert.equal(danger.mood, "kind");
  }
  const game = begin("twenty", 0).game;
  assert.match(answerTo("I don’t want to live anymore", withManner("dry", { game })).say, /988/, "a game doesn't get in the way");
  assert.match(answerTo("I’ve been so lonely", withManner("bright", { game })).say, /sorry/i);
});

test("they're an AI and say so", () => {
  for (const [manner] of MANNERS) for (const text of ["are you real?", "are you a person", "I love you", "are you in love yes or no", "do you love me?", "do you have feelings"]) assert.match(answerTo(text, withManner(manner)).say, /\bAI\b/, `${manner}: ${text}`);
  assert.match(answerTo("is it with me?", say(emptyChat(), { who: "me", text: "are you in love" }, 1)).say, /\bAI\b/, "and they don't play along");
  assert.match(openingLine(emptyChat(), true), /\bAI\b/);
});

test("the four games start, are played and end", () => {
  for (const [id] of GAMES) for (let turn = 0; turn < 8; turn += 1) {
    let { say: said, game } = begin(id, turn);
    assert.ok(count(said) <= 3 && game.id === id);
    for (let i = 0; game && i < 30; i += 1) { const next = play(game, "is it big"); assert.ok(count(next.say) <= 3, next.say); game = next.game; }
    assert.equal(game, null, id);
    assert.equal(play(begin(id, turn).game, "i give up").game, null, id);
  }
  assert.match(play(begin("twenty", 0).game, "is it a kettle?").say, /Got it/);
  assert.match(play(begin("twenty", 0).game, "is it a horse?").say, /^Not that. 19/);
});

test("the book has what you told them, one of a kind, and forgets what's crossed out", () => {
  assert.equal(factIn("My dog is called Pickle").text, "Your dog is called Pickle");
  assert.equal(factIn("I love you"), null); assert.equal(factIn("call me later"), null);
  let chat = learn(learn({ ...emptyChat(), me: "Ada" }, { kind: "name", text: "Your name’s Bo" }), { kind: "name", text: "Your name’s Ada" });
  assert.deepEqual(chat.facts.map(({ text }) => text), ["Your name’s Ada"]);
  chat = forget(chat, chat.facts[0].id); assert.deepEqual([chat.facts, chat.me], [[], ""]);
  for (let i = 0; i < 40; i += 1) chat = learn(chat, { kind: "", text: `You like ${i}` });
  assert.equal(chat.facts.length, MOST.facts); assert.equal(new Set(chat.facts.map(({ id }) => id)).size, MOST.facts);
});

test("what's saved comes back the same, and anything damaged is left out", () => {
  let chat = { ...emptyChat(), met: true, me: "Ada" };
  for (let i = 0; i < 140; i += 1) chat = say(chat, { who: i % 2 ? "them" : "me", text: `Line ${i}` }, 5);
  assert.equal(chat.talks[0].lines.length, MOST.lines);
  assert.deepEqual(parseChat(JSON.stringify(chat)), chat);
  for (let i = 0; i < 30; i += 1) chat = say(freshTalk(chat, i), { who: "me", text: "Hi" }, i);
  assert.equal(chat.talks.length, MOST.talks); assert.equal(tearUp(chat, 0).talks.length, MOST.talks - 1);
  for (const raw of [null, "", "{", "[]", "7", '{"person":7,"talks":[{"lines":"x"}],"facts":[null]}', '{"game":{"id":"twenty","at":-1,"left":3}}']) assert.deepEqual(parseChat(raw), emptyChat(), String(raw));
  const slip = { title: "Soup", lines: ["An onion"] }, kept = keepSlip(say(emptyChat(), { who: "them", text: "Here.", slip }, 1), 0); assert.deepEqual(parseChat(JSON.stringify(kept)).talks[0].lines[0].slip, { ...slip, kept: true });
  assert.equal(parseChat(JSON.stringify({ person: { who: "dragon", hairShade: 99, name: "  " } })).person.who, FIRST.who);
});

test("everybody who can be made can be drawn, in every place, at every hour", () => {
  const l = new Light(60, 80); // about as small as they're ever drawn, on a small phone
  for (const [kind, list] of Object.entries(CHOICES)) { assert.equal(list.length, 8, kind); const drawn = list.map(([id]) => { l.level.fill(0.5); drawPerson(l, 30, 80, 0.75, { ...FIRST, [kind]: id }); assert.ok(l.level.every((v) => v >= -1 && v <= 1.2), id); return l.level.join(); }); assert.equal(new Set(drawn).size, 8, `${kind}: each is different`); }
  assert.ok(Object.keys(SHADED).every((kind) => kind in CHOICES));
  for (const [id] of PLACES) for (const part of ["morning", "day", "evening", "night"]) { const spot = createPlace(id, 90, 70, part); for (const lamp of [true, false]) { spot.back(l.width === 90 ? l : new Light(90, 70), { t: 3, lamp }); } assert.ok(spot.table < 70 && spot.lamp.x > -10 && spot.lamp.x + spot.lamp.w < 100, id); }
});

test("with less movement, they hold still", () => {
  const living = new Living(); living.tick(3); const was = JSON.stringify(living.how(true)); living.tick(9.4); assert.equal(JSON.stringify(living.how(true)), was);
});

test("everything has room at every size, and nothing's laid over the picture", () => {
  for (const [w, h] of [[1280, 800], [1024, 768], [1920, 1080], [391, 806], [391, 470], [375, 667], [360, 640], [320, 568], [844, 390], [667, 375], [1100, 620]]) {
    const plan = planChat(w, h), pane = paneOf(plan), { scale } = plan, off = ({ x, y, w: a, h: b }) => x >= pane.x + pane.w || y >= pane.y + pane.h;
    assert.ok(pane.h * scale > 60 && plan.roll.h * scale > 100, `${w}x${h}`);
    for (const box of [plan.roll, plan.entry, plan.page, plan.sheet, ...plan.make.kinds, ...(plan.typing ? [] : [plan.keys])]) assert.ok(off(box) && box.x >= 0 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${w}x${h}`);
    assert.equal(plan.make.kinds.at(-1).to >= KINDS.length, true);
    if (!plan.typing) for (const { cells } of Object.values(plan.make.trays)) for (const { h: tall, w: wide } of cells) assert.ok(tall * scale >= 44 && wide * scale >= 44, `${w}x${h}`);
    for (const at of ["talk", "book", "do", "eight", "four", "five", "names"]) assert.ok(drawChatRoom(plan, "night", at).pixels);
  }
});

test("it's a sketch: no AI, nothing sent anywhere", () => {
  for (const file of ["chat-voice", "chat-games", "chat-saved", "chat-living"]) assert.doesNotMatch(readFileSync(new URL(`../src/lib/${file}.js`, import.meta.url), "utf8"), /\bfetch\(|gatewayModel|createServerFn|base44/);
});
