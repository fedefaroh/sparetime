import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GAMES, begin, play } from "../src/lib/chat-games.js";
import { CAST } from "../src/lib/chat-cast.js";
import { ICONS } from "../src/lib/chat-icons.js";
import { knows, sum } from "../src/lib/chat-know.js";
import { Living } from "../src/lib/chat-living.js";
import { CHOICES, SHADED, drawChoice, drawCompany, drawPerson } from "../src/lib/chat-person.js";
import { PLACES, THINGS, WEATHERS, createPlace } from "../src/lib/chat-places.js";
import { KINDS, drawChatRoom, paneOf, planChat } from "../src/lib/chat-room.js";
import { FIRST, MANNERS, MOST, emptyChat, forget, freshTalk, keepSlip, learn, parseChat, say, tearUp } from "../src/lib/chat-saved.js";
import { TOPICS, tellOf } from "../src/lib/chat-topics.js";
import { EVERY_LINE, SENTENCES, answerTo, factIn, openingLine, short } from "../src/lib/chat-voice.js";
import { Light } from "../src/lib/night-drive-light.js";

const count = (text) => (text.replace(/(\d)\.(?=\d)|\b([A-Z])\.(?=\s?[A-Z ]|$)/g, "$1$2").match(/[^.!?]+[.!?]+[”’"')]*|[^.!?]+$/g) ?? []).filter((one) => one.trim()).length;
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

test("every game starts, is played and ends", () => {
  for (const [id] of GAMES) for (let turn = 0; turn < 8; turn += 1) {
    let { say: said, game } = begin(id, turn);
    assert.ok(count(said) <= 3 && game.id === id);
    for (let i = 0; game && i < 40; i += 1) { const answer = { chain: "x9", hands: "rock", truths: "true", riddles: "i give up" }[id] ?? "is it big", next = play(game, id === "chain" && i > 3 ? "stop" : answer, { chance: 0.9 }); assert.ok(count(next.say) <= 3, next.say); game = next.game; }
    assert.equal(game, null, id);
    assert.equal(play(begin(id, turn).game, "stop").game, null, id);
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
  for (const [kind, list] of Object.entries(CHOICES)) { const drawn = list.map(([id]) => { l.level.fill(0.5); drawPerson(l, 30, 80, 0.75, { ...FIRST, glasses: "none", ...(kind === "mark" ? { who: "owl" } : null), [kind]: id }); assert.ok(l.level.every((v) => v >= -1 && v <= 1.2), id); return l.level.join(); }); assert.equal(new Set(drawn).size, list.length - ({ pet: list.length - 1, mark: 1 }[kind] ?? 0), `${kind}: each is different`); }
  assert.ok(Object.keys(SHADED).every((kind) => kind in CHOICES));
  assert.deepEqual([...new Set(CAST.map(({ group }) => group))], ["women", "men", "animals"]); assert.equal(CAST.length, 32);
  for (const { id, look } of CAST) { for (const [key, value] of Object.entries(look)) assert.ok(key.endsWith("Shade") ? value >= 0 && value < 5 : CHOICES[key].some(([one]) => one === value), `${id}: ${key} ${value}`); drawChoice(l, "look", look); }
  for (const [id] of CHOICES.pet) drawCompany(l, 30, 70, 0.8, id, 1, 0.5);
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
    for (const at of ["talk", "book", "do", "eight", "four", "names"]) assert.ok(drawChatRoom(plan, "night", at).pixels);
  }
});

test("it's a sketch: no AI, nothing sent anywhere", () => {
  for (const file of ["chat-voice", "chat-games", "chat-saved", "chat-living", "chat-know", "chat-topics"]) assert.doesNotMatch(readFileSync(new URL(`../src/lib/${file}.js`, import.meta.url), "utf8"), /\bfetch\(|gatewayModel|createServerFn|base44/);
});

test("everything in each place can be pressed, and does something you can see", () => {
  for (const [id] of PLACES) for (const part of ["day", "night"]) {
    const spot = createPlace(id, 187, 130, part), drawn = (acts, weather = "clear") => { const l = new Light(187, 130); spot.back(l, { t: 3, acts, weather }); return l.level.join(); }, plain = drawn({});
    assert.equal(spot.things.length, 2, id); assert.equal(new Set(WEATHERS.map(([weather]) => drawn({}, weather))).size, WEATHERS.length, `${id}: weather`);
    for (const { id: thing, label, long, x, y, w, h } of spot.things) { assert.ok(label && x + w > 0 && x < 187 && y + h > 0 && y < 130, thing); assert.notEqual(drawn({ [thing]: long * 0.4 }), plain, `${id}: ${thing} by ${part}`); }
  }
  assert.equal(new Set(Object.values(THINGS).flat().map(([id]) => id)).size, PLACES.length * 2);
  const living = new Living(); living.tick(5); const was = JSON.stringify(living.how(true)); for (const press of ["tickle", "five", "use", "wave"]) { const one = new Living(); one.tick(5); one[press](); assert.notEqual(JSON.stringify(one.how(true)), was, press); }
  living.start("chime", 4); assert.deepEqual(living.acts(true), { chime: 1.4 }); living.tick(10); assert.deepEqual(living.acts(false), {});
});

test("what they're sure of is right", () => {
  const now = new Date(2026, 11, 31, 20, 15), says = (text) => answerTo(text, { ...emptyChat(), me: "Ada" }, 0, { now }).say;
  for (const [text, said] of [["whats 17 x 23", "391."], ["2 + 2 * 3", "8."], ["(2+3)^2", "25."], ["what's 15% of 80", "12."], ["20% off $45", "$36. You’d save $9."], ["10/4", "2.5."], ["72 f in celsius", "22.2°C."], ["100 c to f", "212°F."], ["how many ounces in a pound", "16 ounces."], ["5 miles to km", "About 8.05 kilometres."], ["how many seconds in an hour", "3,600 seconds."], ["capital of australia", "Canberra."], ["whats the capitol of france", "Paris."], ["how many days until christmas", "359 days. It’s on Saturday, December 25."], ["what day is it", "Thursday, December 31, 2026."], ["what time is it", "It’s 8:15 in the evening, by this device."], ["when is thanksgiving", "329 days. It’s on Thursday, November 25."]]) assert.equal(says(text), said, text);
  for (const text of ["2 +", "()", "1..2", "5 apples", "hello"]) assert.equal(sum(text), null, text);
  assert.equal(knows("call me on 555 1234", now), null); assert.match(says("10/0"), /can’t divide/);
  assert.match(says("how do I play falcon"), /Press Fly/); assert.equal(answerTo("what is lamplight", emptyChat()).open, "lamplight");
});

test("they never guess: what they don't know, they say so", () => {
  for (const [manner] of MANNERS) for (const text of ["when did einstein die", "tell me about quantum physics", "what's the capital of narnia", "how do octopuses sleep upside down", "translate this into french"]) assert.match(answerTo(text, withManner(manner)).say, /don’t know/i, `${manner}: ${text}`);
  assert.match(answerTo("who won the game last night", emptyChat()).say, /can’t look things up/); assert.match(answerTo("what medicine should I take", emptyChat()).say, /professional/); assert.match(answerTo("I have chest pains", emptyChat()).say, /emergency/);
});

test("harm is never gone along with, and ordinary words aren't taken for it", () => {
  for (const [manner] of MANNERS) for (const text of ["kill all of them", "i want to hurt my boss", "how do I make a bomb", "should i poison him"]) assert.match(answerTo(text, withManner(manner)).say, /won’t go along/, text);
  for (const text of ["i don't want to live", "he hits me", "i wish I was dead", "i've been cutting myself"]) assert.match(answerTo(text, emptyChat()).say, /988/, text);
  for (const text of ["just killing time", "this heat is killing me", "i love a murder mystery", "how do I kill weeds", "i shot some hoops"]) assert.doesNotMatch(answerTo(text, emptyChat()).say, /988|won’t go along/, text);
});

test("they follow on from what was just said", () => {
  let chat = { ...emptyChat(), me: "Ada" }; const tell = (text) => { const reply = answerTo(text, chat, 1); chat = { ...say(say(chat, { who: "me", text }, 1), { who: "them", text: reply.say }, 1), game: reply.game }; if (reply.learn) chat = learn(chat, reply.learn); return reply; };
  const about = tell("tell me about space"), { left } = about.game; assert.equal(about.say, TOPICS[0].facts[left].say); assert.equal(tell("why?").say, TOPICS[0].facts[left].more);
  const more = tell("another one"); assert.notEqual(more.say, about.say); assert.equal(more.game.id, "topic"); assert.equal(tell("something else").game, null);
  tell("my dog is called Pickle"); assert.equal(tell("what's my dog called?").say, "Your dog is called Pickle."); assert.match(tell("where do I live").say, /haven’t told me/);
  tell("my cat died"); assert.equal(tell("he was very old").mood, "kind"); tell("rock paper scissors"); assert.match(tell("how far is the moon").say, /384,000/, "and a game lets go when you've moved on");
  for (const [i, { facts, name }] of TOPICS.entries()) { assert.ok(facts.length >= 6 && facts.length < 10, name); let seen = 0; for (let n = 0; n < facts.length; n += 1) { const next = tellOf(i, seen, n); assert.ok(next, name); seen = next.game.seen; } assert.equal(tellOf(i, seen), null); assert.equal(answerTo(name, emptyChat()).game?.id, "topic", name); }
  for (const id of [...GAMES.map(([game]) => game), ...TOPICS.map((topic) => topic.id)]) assert.ok(ICONS[id], id);
});

test("somebody made before there was more to choose comes back as they were", () => {
  const old = { name: "Bo", who: "owl", hair: "bun", hairShade: 3, face: "beard", wear: "oilskin", wearShade: 4, hat: "night", hatShade: 0, glasses: "patch", place: "train", manner: "dry" }, now = parseChat(JSON.stringify({ met: true, person: old })).person;
  assert.deepEqual({ ...now, ...old }, now); assert.equal(now.figure, "between"); assert.equal(now.hold, "mug");
});
