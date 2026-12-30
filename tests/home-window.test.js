import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DAY_PARTS, GREETINGS, dayPart } from "../src/lib/day-part.js";
import { THINGS, drawThings } from "../scripts/art/cabinet.mjs";
import { CLOSE, WORDMARK } from "../src/lib/home-lettering.js";
import { ROW, createRoom, drawRows, planOf } from "../src/lib/home-room.js";
import { createHome, drawHome, sceneSize } from "../src/lib/home-scene.js";
import { HELLOS, LONGEST, helloAt } from "../src/lib/home-hello.js";
import { LONGEST_LINE, whatIsWaiting } from "../src/lib/home-waiting.js";
import { libraryPrograms } from "../src/lib/machine.js";
import { FROM, heightFor, shrink } from "../src/lib/whole-picture.js";
import { DEFAULT_FOLDED, groupPrograms, inGroups, parseFolded } from "../src/lib/program-groups.js";
import { orderPrograms } from "../src/lib/program-order.js";
import { CHESS_KEY, newGame, play, resign, saveText } from "../src/lib/chess-logic.js";
import { NOTES_KEY } from "../src/lib/notes-store.js";
import { MOTHLIGHT_RECORDS_KEY } from "../src/lib/mothlight-records.js";
import { NIGHTS } from "../src/lib/mothlight-nights.js";
import { PENALTIES_KEY } from "../src/lib/penalties-records.js";
import { SIGNAL_LOG_KEY, logText, EMPTY_LOG } from "../src/lib/signal-log.js";
import * as ttt from "../src/lib/ttt-logic.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const ids = (list) => list.map((program) => program.id);
const EVERYTHING = libraryPrograms({ installed: new Set(["signal-room", "mothlight", "photo-booth", "pattern-maker", "falcon", "hangman", "dice", "chess", "roundhouse", "exchange"]) });
const SIZES = [[1068, 700], [2300, 1300], [768, 430], [375, 340], [320, 240], [420, 280]];

// ---------- The view ----------

test("home: the hour chooses the light", () => {
  const at = (hour) => dayPart(new Date(2026, 11, 25, hour));
  assert.deepEqual([4, 5, 10, 11, 16, 17, 20, 21, 0].map(at), ["night", "morning", "morning", "day", "day", "evening", "evening", "night", "night"]);
  for (const part of DAY_PARTS) assert.ok(GREETINGS[part]);
});

test("home: the view behind a small program fills any space, with the cabinet under its sill", () => {
  for (const [w, h] of SIZES) {
    const size = sceneSize(w, h);
    assert.ok(size.width * size.scale >= w && size.height * size.scale >= h, `${w}x${h} is covered`);
    assert.ok(size.sill > 0 && size.sill + 24 <= size.height, `${w}x${h} leaves room`);
  }
});

test("home: it is the same place every time, in a different light each part of the day", () => {
  const size = sceneSize(1068, 700);
  const seen = DAY_PARTS.map((part) => {
    const once = Buffer.from(drawHome(size, part).picture.pixels);
    assert.ok(once.equals(Buffer.from(drawHome(size, part).picture.pixels)), part);
    return once.toString("base64");
  });
  assert.equal(new Set(seen).size, DAY_PARTS.length);
});

test("home: rain falls only outdoors; with reduced motion nothing moves at all", () => {
  for (const [w, h] of SIZES) {
    const size = sceneSize(w, h);
    const { picture, steam } = drawHome(size, "evening");
    const home = createHome(size, "evening");
    const [a, b] = [new Uint32Array(home.width * home.height), new Uint32Array(home.width * home.height)];
    home.frame(a, 0);
    home.frame(b, 3);
    assert.ok(a.some((value, i) => value !== b[i]), "it moves");
    a.forEach((value, i) => {
      if (value === b[i] || picture.open[i]) return;
      const [x, y] = [i % home.width, Math.floor(i / home.width)];
      assert.ok(Math.abs(x - steam.x) <= 3 && y <= steam.y && y > steam.y - 10, `only the steam moves indoors (${x}, ${y})`);
    });
    home.frame(a, 1, true);
    home.frame(b, 9, true);
    assert.deepEqual(a, b);
  }
});

test("home: every gray in the view is neutral", () => {
  const home = createHome(sceneSize(375, 340), "night");
  const frame = new Uint32Array(home.width * home.height);
  home.frame(frame, 5);
  assert.ok(frame.every((v) => (v & 255) === ((v >>> 8) & 255) && (v & 255) === ((v >>> 16) & 255) && v >>> 24 === 255));
});

// ---------- The room ----------

const ROOMS = [[2560, 1300], [1920, 1080], [1920, 970], [1440, 789], [1280, 800], [1280, 700], [1024, 768], [768, 1024], [844, 390], [390, 844], [390, 700], [360, 720], [320, 640]];
const DAY = new Date(2026, 11, 29, 21, 5);
const roomAt = (w, h, more = {}, part = "night") => createRoom(planOf(w, h, 16), part, { lamp: true, date: DAY, ...more });
const inside = ([x, y, w, h], room) => x >= 0 && y >= 0 && x + w <= room.width && y + h <= room.height;
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

test("room: everything has a place of its own, inside the room, at every size", () => {
  for (const [w, h] of ROOMS) {
    const plan = planOf(w, h, 16);
    const room = roomAt(w, h);
    const parts = { hello: plan.hello, key: plan.key, ...(plan.where ? { where: plan.where } : null), tabs: plan.tabs, shelf: plan.shelf, first: plan.drawers[0], second: plan.drawers[1] };
    const all = Object.entries(parts);
    all.forEach(([a, p], i) => {
      assert.ok(inside([p.x, p.y, p.w, p.h], room), `${w}x${h}: ${a} is inside`);
      all.slice(i + 1).forEach(([b, q]) => assert.ok(apart(p, q), `${w}x${h}: ${a} and ${b}`));
    });
    assert.ok(plan.shelf.h * plan.scale >= ROW, `${w}x${h}: a whole shelf shows`);
    for (const p of [plan.key, plan.tabs, ...plan.drawers]) assert.ok(p.h * plan.scale >= 40, `${w}x${h}: big enough to press`);
  }
});

test("a program's picture is always shown whole, four across to three down, with every old pixel in it", () => {
  for (const w of [40, 80, 120, 160]) assert.ok(Math.abs(w / heightFor(w) - 4 / 3) < 0.03, String(w));
  const edges = new Float32Array(FROM.width * FROM.height).fill(13);
  edges.forEach((_, i) => { if (i % FROM.width === 0 || i % FROM.width === FROM.width - 1) edges[i] = 247; });
  const small = shrink(edges, 80);
  assert.ok(small[0] > 13 && small[79] > 13, "both edges are still there");
  assert.equal(small[40], 13);
});

test("room: the radio's keys, and what stands on the wall and the sill, are inside the room and clear of the radio", () => {
  for (const [w, h] of ROOMS) {
    for (const tuner of [false, true]) {
      const room = roomAt(w, h, { tuner });
      for (const [id, spot] of Object.entries(room.spots)) if (spot) assert.ok(inside(spot, room), `${w}x${h}: ${id}`);
      assert.equal(Boolean(room.spots.tuner), tuner);
      if (!tuner) continue;
      const [a, b] = [room.spots.radio, room.spots.tuner].map(([x, y, wide, high]) => ({ x, y, w: wide, h: high }));
      assert.ok(apart(a, b), `${w}x${h}`);
    }
  }
});

test("room: the same every time, in its own light each part of the day, and every gray neutral", () => {
  const seen = DAY_PARTS.map((part) => {
    const once = Buffer.from(roomAt(1280, 800, {}, part).picture.pixels);
    assert.ok(once.equals(Buffer.from(roomAt(1280, 800, {}, part).picture.pixels)), part);
    return once.toString("base64");
  });
  assert.equal(new Set(seen).size, DAY_PARTS.length);
  const room = roomAt(390, 844);
  const frame = new Uint32Array(room.width * room.height);
  room.frame(frame, 5, { now: DAY });
  assert.ok(frame.every((v) => (v & 255) === ((v >>> 8) & 255) && (v & 255) === ((v >>> 16) & 255) && v >>> 24 === 255));
});

test("room: what is theirs shows: a drawing in the frame, a note for today, the lamp, the blind and the radio", () => {
  const picture = (more) => Buffer.from(roomAt(1280, 800, more).picture.pixels).toString("base64");
  const plain = picture();
  assert.notEqual(picture({ drawing: Array.from({ length: 1024 }, (_, i) => i % 2) }), plain);
  assert.notEqual(picture({ noted: true }), plain);
  assert.notEqual(picture({ lamp: false }), plain);
  const room = roomAt(1280, 800);
  const at = (moment, more) => {
    const target = new Uint32Array(room.width * room.height);
    room.frame(target, moment, { now: DAY, ...more });
    return Buffer.from(target.buffer).toString("base64");
  };
  const off = at(7, { still: true });
  assert.equal(at(90, { still: true }), off, "with reduced motion nothing moves by itself");
  assert.notEqual(at(7), at(12), "otherwise the rain falls");
  const low = at(7, { still: true, radio: { on: true, place: 0, level: 0.3 } });
  assert.notEqual(low, off);
  assert.notEqual(at(7, { still: true, radio: { on: true, place: 1, level: 0.3 } }), low, "the needle follows the station");
  assert.notEqual(at(7, { still: true, blind: 1 }), off);
});

test("room: the clock has hands, keeps the time and ticks; on a phone it hangs under the calendar", () => {
  for (const [w, h] of [[638, 866], [390, 844], [390, 664], [320, 640], [1280, 800]]) {
    const room = roomAt(w, h);
    const [x, y, wide, high] = room.spots.clock;
    if (w < 700) {
      assert.ok(y >= room.spots.calendar[1] + room.spots.calendar[3], `${w}x${h}`);
      assert.equal(room.spots.picture, undefined);
    }
    const face = (now, still = false) => {
      const target = new Uint32Array(room.width * room.height);
      room.frame(target, 7, { now, still });
      return Array.from({ length: high }, (_, j) => target.subarray((y + j) * room.width + x, (y + j) * room.width + x + wide).join()).join();
    };
    const at = (hour, minute, second) => new Date(2026, 11, 29, hour, minute, second, 500);
    const every = new Set(Array.from({ length: 60 }, (_, second) => face(at(10, 8, second))));
    assert.ok(every.size >= 40, `${w}x${h}: ${every.size} places for the second hand`);
    assert.notEqual(face(at(10, 8, 0)), face(at(10, 38, 0)));
    assert.notEqual(face(at(10, 0, 0)), face(at(4, 0, 0)));
    assert.equal(face(at(10, 8, 3), true), face(at(10, 8, 40), true), "with reduced motion it doesn't tick");
  }
});

test("room: the wood is wood: many grays, and no board of a shelf the same as the next", () => {
  for (const part of DAY_PARTS) {
    const { width, pixels } = drawRows(384, 6, part);
    assert.ok(new Set(pixels).size > 30, part);
    const row = (n) => Buffer.from(pixels.subarray(n * ROW * width, (n + 1) * ROW * width));
    assert.ok(!row(0).equals(row(1)) && !row(1).equals(row(2)), part);
  }
});

test("room: the S of the name is the same turned upside down, with no line through it", () => {
  for (const { pixels, base } of [WORDMARK, CLOSE]) {
    const s = pixels.filter(([x]) => x < 19);
    const rows = [...new Set(s.map(([, y]) => y))].sort((a, b) => a - b);
    const [top, foot] = [rows[0], rows.at(-1)];
    assert.equal(foot, base - 1);
    const has = new Set(s.map(String));
    for (const [x, y] of s) assert.ok(has.has(String([18 - x, top + foot - y])), `${x}, ${y}`);
  }
});

test("room: each thing left on the shelves is shown whole, and hidden from screen readers", () => {
  const css = read("src/index.css");
  const { from } = drawThings();
  for (const [id, [wide]] of Object.entries(THINGS)) assert.ok(css.includes(`[data-thing="${id}"] { --wide: ${wide * 2}px; --from: ${from[id] * 2}px; }`), id);
  assert.match(read("src/components/sparetime/home/HomeShelf.jsx"), /aria-hidden="true" className="st-left"/);
});

test("home: Settings and the App Store never take the place of where you were", () => {
  assert.match(read("src/components/sparetime/Desktop.jsx"), /p\.id === activeId && p\.category !== "system"\)\) rememberLast\(activeId\)/);
});

test("room: what's on the wall only opens programs that are on this computer", () => {
  const room = read("src/components/sparetime/home/HomeRoom.jsx");
  assert.match(room, /const program = find\(id\);\s+return thing\(spot, words, program && /);
  assert.match(room, /\{hasRadio \? thing\("radio"/);
  assert.match(room, /isProgramLaunchable\(id\)/);
});

// ---------- What home says ----------

test("home: the greeting suits the hour, changes from day to day, and stays put while you're there", () => {
  for (const [hour, part] of [[8, "morning"], [14, "day"], [19, "evening"], [23, "night"]]) {
    const said = Array.from({ length: 28 }, (_, day) => helloAt(new Date(2026, 1, 1 + day, hour)));
    assert.ok(new Set(said.map(({ line }) => line)).size >= 9, part);
    for (let i = 1; i < said.length; i += 1) assert.notEqual(said[i].line, said[i - 1].line, `${part}, day ${i}`);
    assert.deepEqual(helloAt(new Date(2026, 1, 3, hour, 1)), helloAt(new Date(2026, 1, 3, hour, 59)));
    for (const [hello, line] of HELLOS[part]) assert.ok(hello.length <= 18 && line.length <= LONGEST, line);
  }
});

test("home: after midnight it's still the same night, and a day of its own has its own words", () => {
  assert.deepEqual(helloAt(new Date(2026, 1, 3, 23)), helloAt(new Date(2026, 1, 4, 2)));
  assert.equal(helloAt(new Date(2026, 11, 31, 19)).hello, "Last one of the year.");
  assert.equal(helloAt(new Date(2027, 0, 1, 2)).hello, "Last one of the year.");
  assert.equal(helloAt(new Date(2027, 0, 1, 9)).hello, "Happy New Year.");
});

test("home: a name goes before the full stop or the question mark", () => {
  for (let day = 1; day < 29; day += 1) for (const hour of [8, 14, 19, 23]) {
    const { hello, plain } = helloAt(new Date(2026, 1, day, hour), "Ada");
    assert.equal(hello, plain.includes(",") ? plain : `${plain.slice(0, -1)}, Ada${plain.at(-1)}`);
  }
});

test("home: the cabinet reaches the bottom of the screen, with no strip of words under it", () => {
  assert.doesNotMatch(read("src/components/sparetime/home/HomeRoom.jsx"), /st-room-says|setHint/);
  assert.doesNotMatch(read("src/components/sparetime/home/HomeDoor.jsx"), /WholePicture/);
});

// ---------- Where you were ----------

const saved = (entries) => (key) => entries[key] ?? null;
const chessWith = (opponent, ...moves) => moves.reduce(play, newGame(opponent));

test("home: with nothing saved, nothing is waiting", () => {
  for (const part of DAY_PARTS) assert.equal(whatIsWaiting(part, EVERYTHING, saved({})), null);
  const broken = () => "{not json";
  for (const part of DAY_PARTS) assert.equal(whatIsWaiting(part, EVERYTHING, broken), null);
});

test("home: a chess game waits only while it is unfinished, and says whose move it is", () => {
  const line = (game) => whatIsWaiting("day", EVERYTHING, saved({ [CHESS_KEY]: saveText(game) }));
  const you = { side: "b", level: "easy" }; // the computer plays Black
  assert.equal(line(newGame(you)), null, "no move made yet");
  assert.match(line(chessWith(you, "e2e4", "e7e5")).line, /^It’s your move/);
  assert.doesNotMatch(line(chessWith(you, "e2e4")).line, /your move/);
  assert.doesNotMatch(line(chessWith(null, "e2e4")).line, /your move/, "a friend's game is nobody's in particular");
  assert.equal(line(resign(chessWith(you, "e2e4", "e7e5"), "w")), null);
});

test("home: each saved thing gives its own line", () => {
  const note = { id: "a", title: "", body: "milk", updatedAt: 1, deletedAt: null };
  const notes = (list) => JSON.stringify({ version: 1, notes: list, selectedId: null });
  const flights = (done) => JSON.stringify({ version: 1, nights: Object.fromEntries(NIGHTS.slice(0, done).map((n) => [n.id, { lights: n.lights.length, bright: 0 }])) });
  const only = (key, text) => whatIsWaiting("evening", EVERYTHING, saved({ [key]: text }));
  assert.equal(only(NOTES_KEY, notes([note])).program.id, "notes");
  assert.equal(only(NOTES_KEY, notes([{ ...note, deletedAt: 5 }])), null);
  assert.equal(only(NOTES_KEY, notes([{ ...note, body: " " }])), null);
  assert.equal(only(MOTHLIGHT_RECORDS_KEY, flights(2)).program.id, "mothlight");
  assert.equal(only(MOTHLIGHT_RECORDS_KEY, flights(NIGHTS.length)), null, "every night finished");
  assert.equal(whatIsWaiting("evening", [{ id: "sports-ground" }], saved({ [PENALTIES_KEY]: JSON.stringify({ version: 1, balls: { yard: 3 } }) })).line, "Penalties are next.");
  assert.equal(only(SIGNAL_LOG_KEY, logText({ ...EMPTY_LOG, step: 2 })).line, "One case, still open.");
  assert.equal(only(ttt.TTT_KEY, ttt.saveText(ttt.play(ttt.newGame("friend"), 4))).program.id, "tic-tac-toe");
  assert.equal(only(ttt.TTT_KEY, ttt.saveText([0, 3, 1, 4, 2].reduce(ttt.play, ttt.newGame("friend")))), null, "a finished round");
});

test("home: the last program opened comes first, never a system program, and only one on this computer can wait", () => {
  const game = saved({ [CHESS_KEY]: saveText(chessWith(null, "e2e4")) });
  const guest = libraryPrograms();
  assert.equal(whatIsWaiting("day", guest, game), null, "chess is not installed");
  assert.deepEqual([whatIsWaiting("day", guest, game, "clock")].map(({ program, line }) => [program.id, line]), [["clock", ""]]);
  assert.equal(whatIsWaiting("day", EVERYTHING, game, "clock").program.id, "clock", "the last one opened comes first");
  assert.equal(whatIsWaiting("day", EVERYTHING, game).program.id, "chess");
  for (const id of ["settings", "more-programs", "chess", "nonsense"]) assert.equal(whatIsWaiting("day", guest, saved({}), id), null, id);
});

test("home: how each program was left is said from what is saved, short enough for the narrowest door", () => {
  const was = (id, key, value) => whatIsWaiting("day", [{ id, category: "play" }], saved({ [key]: typeof value === "string" ? value : JSON.stringify(value) }), id).line;
  const cases = [
    ["clock", "sparetime.clock", { timers: [{ status: "running" }] }, "A timer’s running."],
    ["calculator", "sparetime.calculator", { tape: [{}] }, "Your sums are kept."],
    ["internet", "sparetime.internet", { kept: ["a", "b"] }, "Two pages kept."],
    ["exchange", "sparetime.exchange.simulation", { day: 12 }, "Day 12 on the floor."],
    ["pixel-draw", "sparetime.pixeldraw.v1", "1".padEnd(1024, "0"), "Your drawing’s here."],
    ["music-box", "sparetime.music-box", { strips: [{ holes: [1] }, { holes: [] }] }, "One strip punched."],
    ["falcon", "sparetime.falcon.high-score", "42", "Your best is 42."],
    ["dice", "sparetime.dice.games", { playing: { pig: { over: false } } }, "A game half played."],
    ["cards", "sparetime.cards", { games: { klondike: { moves: [1] }, golf: null } }, "The cards are dealt."],
    ["lamplight", "sparetime.lamplight", { houses: { a: { lit: true }, b: { lit: false } } }, "One house lit."],
    ["windowsill", "sparetime.windowsill", { pots: [{}, null, {}] }, "Two pots growing."],
    ["night-drive", "sparetime.night-drive.left", { version: 1 }, "Your car’s parked."],
    ["high-street", "sparetime.high-street", { game: { stage: "roll", turn: 0, seats: [{ person: true }] } }, "Your roll."],
    ["plot", "sparetime.plot", '{"day":3}', "The gate’s open."],
    ["radio", "sparetime.radio", "{}", "On your last station."],
  ];
  for (const [id, key, value, line] of cases) {
    assert.equal(was(id, key, value), line, id);
    for (const broken of ["{", "null", "[]", "7", '{"timers":7,"tape":{},"kept":1,"playing":[],"games":null,"houses":5,"pots":{},"nights":[null],"strips":[null]}']) assert.doesNotThrow(() => was(id, key, broken), `${id} ${broken}`);
  }
  const lines = [...read("src/lib/home-waiting.js").matchAll(/"([A-Z][^"]*[.])"/g)].map(([, line]) => line);
  assert.ok(lines.length > 20);
  for (const line of lines) assert.ok(line.length <= LONGEST_LINE, `${line} (${line.length})`);
});

test("home: those words agree with the apps' own saves", async () => {
  const [cards, eights, street, rules, lamps, dice, desk, box, post, sill, clock, web, floor, plot, drive, radio, calendar] = await Promise.all(["cards-saved", "cards-eights", "high-street-saved", "high-street-rules", "lamplight-saved", "dice-games", "calculator-desk", "music-box-saved", "night-post-saved", "windowsill", "clock-core", "internet-store", "exchange-simulation", "plot-saved", "night-drive-nights", "radio-stations", "calendar-store"].map((name) => import(`../src/lib/${name}.js`)));
  const text = read("src/lib/home-waiting.js");
  for (const key of [cards.CARDS_KEY, street.HIGH_STREET_KEY, lamps.LAMPLIGHT_KEY, dice.GAMES_KEY, desk.CALCULATOR_KEY, box.MUSIC_BOX_KEY, post.NIGHT_POST_KEY, sill.WINDOWSILL_KEY, clock.CLOCK_KEY, web.INTERNET_KEY, floor.EXCHANGE_KEY, plot.PLOT_KEY, drive.NIGHT_DRIVE_LEFT_KEY, radio.RADIO_KEY]) assert.ok(text.includes(`"${key}"`), key);
  const was = (id, key, value) => whatIsWaiting("day", [{ id, category: "play" }], saved({ [key]: typeof value === "string" ? value : JSON.stringify(value) }), id).line;
  const quiet = "";
  const fresh = cards.emptyCards();
  assert.equal(was("cards", cards.CARDS_KEY, fresh), quiet);
  assert.equal(was("cards", cards.CARDS_KEY, cards.readyFor(fresh, "klondike")), quiet, "dealt, but not begun");
  assert.equal(was("cards", cards.CARDS_KEY, cards.keepGame(fresh, "eights", eights.dealEights())), "The cards are dealt.");
  const game = rules.createGame({ seats: street.seatsFor({ people: 1, near: street.DEFAULT_SET.near }) });
  const all = { ...street.parseStreet(null), game };
  assert.equal(was("high-street", street.HIGH_STREET_KEY, street.streetText(all)), "Your roll.");
  assert.equal(was("high-street", street.HIGH_STREET_KEY, street.streetText({ ...all, game: null })), quiet);
  assert.equal(was("dice", dice.GAMES_KEY, dice.emptyGames()), quiet);
  assert.equal(was("dice", dice.GAMES_KEY, dice.startGame(dice.emptyGames(), "box", "alone")), "A game half played.");
  assert.equal(was("music-box", box.MUSIC_BOX_KEY, box.addStrip(box.emptyBox()).box), quiet, "a clean strip");
  assert.equal(was("lamplight", lamps.LAMPLIGHT_KEY, lamps.emptyValley()), quiet);
  const today = new Date();
  const note = { id: "a", day: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`, text: "x", createdAt: 1, updatedAt: 1 };
  assert.equal(was("calendar", calendar.CALENDAR_KEY, calendar.calendarText([note])), "A note for today.");
});

// ---------- The Program Library ----------

test("library: groups keep their places with System last; a person's order works inside them", () => {
  assert.deepEqual(groupPrograms(EVERYTHING).map(({ id }) => id), ["everyday", "make", "play", "listen", "system"]);
  assert.deepEqual(ids(inGroups(EVERYTHING)), ids(EVERYTHING), "the default order is already grouped");
  const mine = ids(inGroups(orderPrograms(EVERYTHING, ["settings", "chess", "clock", "notes"])));
  assert.deepEqual(mine.slice(0, 2), ["clock", "notes"]);
  assert.equal(mine[mine.indexOf("pattern-maker") + 1], "chess");
  assert.deepEqual(mine.slice(-2), ["settings", "more-programs"]);
  assert.equal(new Set(mine).size, EVERYTHING.length, "nothing lost");
});

test("library: folded groups are remembered; damaged text gives the default; System never folds", () => {
  assert.deepEqual(parseFolded(null), DEFAULT_FOLDED);
  assert.deepEqual(parseFolded("{"), DEFAULT_FOLDED);
  assert.deepEqual(parseFolded("[]"), []);
  assert.deepEqual(parseFolded('["system","make","bogus"]'), ["make"]);
});

// ---------- Sound and motion ----------

test("sound: silent when switched off, and never a reason to fail", async () => {
  const { setSounds, wakeSound, openSound, closeSound, paneSound } = await import("../src/lib/system-sounds.js");
  let made = 0;
  globalThis.window = { AudioContext: class { constructor() { made += 1; throw new Error("no audio"); } } };
  setSounds({ on: false });
  openSound();
  assert.equal(wakeSound(), null);
  assert.equal(made, 0, "off never touches audio");
  setSounds({ on: true });
  assert.doesNotThrow(() => { openSound(); closeSound(); paneSound(0); });
  assert.ok(made > 0);
  delete globalThis.window;
});

test("settings: system sounds and reduced motion can be changed there", () => {
  assert.match(read("src/components/sparetime/programs/SettingsProgram.jsx"), /<SoundMotionSettings \/>/);
  const section = read("src/components/sparetime/settings/SoundMotionSettings.jsx");
  assert.match(section, /setSystemSounds\(event\.target\.checked\)/);
  assert.match(section, /setReduceMotion\(value\)/);
  assert.match(read("src/components/sparetime/PreferencesProvider.jsx"), /"sparetime\.system-sounds"/);
});

test("1B text: no text-[10px] or text-[11px] remains in Sparetime components", () => {
  const offenders = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/text-\[1[01]px\]/.test(readFileSync(path, "utf8"))) offenders.push(path);
    }
  };
  walk(fileURLToPath(new URL("../src/components/sparetime", import.meta.url)));
  assert.deepEqual(offenders, []);
});

test("home: the room has the radio on its sill, so there are never two radio controls at once", () => {
  assert.match(read("src/components/sparetime/Desktop.jsx"), /bar=\{own \? null : <SystemBar hint=\{hint\} hideRadio=\{activeId === "radio"\}/);
});
