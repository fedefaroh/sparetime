import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DAY_PARTS, GREETINGS, dayPart } from "../src/lib/day-part.js";
import { THINGS, drawThings } from "../scripts/art/cabinet.mjs";
import { NAME } from "../src/lib/home-cabinet.js";
import { createHome, drawHome, nameIn, sceneSize } from "../src/lib/home-scene.js";
import { whatIsWaiting } from "../src/lib/home-waiting.js";
import { libraryPrograms } from "../src/lib/machine.js";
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

test("home: the view fills any space and leaves room for the words under the sill", () => {
  for (const [w, h] of SIZES) {
    const size = sceneSize(w, h);
    assert.ok(size.width * size.scale >= w && size.height * size.scale >= h, `${w}x${h} is covered`);
    assert.ok(h - size.sill * size.scale >= (size.small ? 130 : 145), `${w}x${h} leaves room`);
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

test("home: the name stands on its shelf in every size of window, clear of the sill, with only the p below", () => {
  for (const { wide, base, rows } of Object.values(NAME)) {
    assert.ok(rows.flat().every(([from, long]) => from >= 0 && from + long <= wide));
    assert.ok(rows.slice(base).every((runs) => runs.length === 1));
  }
  for (const [w, h] of SIZES) {
    for (const row of [false, true]) {
      const size = sceneSize(w, h, row);
      const { picture } = drawHome(size, "night");
      const white = (y) => picture.pixels.subarray(y * size.width, (y + 1) * size.width).filter((tone) => tone === 247).length;
      assert.ok(white(size.ledge - 2) > 60, `${w}x${h}: letters on the shelf`);
      assert.ok(white(size.ledge) < 12, `${w}x${h}: only the p hangs over it`);
      if (!size.small) assert.ok(nameIn(size).room >= 180, `${w}x${h}: room for the note beside it`);
      if (h > 260) assert.ok(size.ledge - 26 > size.sill || (size.small && size.ledge - 16 > size.sill), `${w}x${h}: clear of the sill`);
    }
  }
});

test("home: each thing on the shelves is shown whole, and hidden from screen readers", () => {
  const css = read("src/index.css");
  const { from } = drawThings();
  for (const [id, [wide]] of Object.entries(THINGS)) assert.ok(css.includes(`[data-thing="${id}"] { --wide: ${wide * 2}px; --from: ${from[id] * 2}px; }`), id);
  assert.match(read("src/components/sparetime/HomeShelf.jsx"), /<li aria-hidden="true" className="st-shelf-things">/);
});

// ---------- The one quiet line ----------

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
  assert.match(line(chessWith(you, "e2e4", "e7e5")).line, /It’s your move/);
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
  assert.equal(whatIsWaiting("evening", [{ id: "sports-ground" }], saved({ [PENALTIES_KEY]: JSON.stringify({ version: 1, balls: { yard: 3 } }) })).line, "The wet field is next, for penalties.");
  assert.equal(only(SIGNAL_LOG_KEY, logText({ ...EMPTY_LOG, step: 2 })).line, "The Missing Noon isn’t solved yet in Signal Room.");
  assert.equal(only(ttt.TTT_KEY, ttt.saveText(ttt.play(ttt.newGame("friend"), 4))).program.id, "tic-tac-toe");
  assert.equal(only(ttt.TTT_KEY, ttt.saveText([0, 3, 1, 4, 2].reduce(ttt.play, ttt.newGame("friend")))), null, "a finished round");
});

test("home: only a program on this computer can wait; otherwise the last one opened, never a system program", () => {
  const game = saved({ [CHESS_KEY]: saveText(chessWith(null, "e2e4")) });
  const guest = libraryPrograms();
  assert.equal(whatIsWaiting("day", guest, game), null, "chess is not installed");
  assert.equal(whatIsWaiting("day", guest, game, "clock").line, "You were last in Clock.");
  assert.equal(whatIsWaiting("day", EVERYTHING, game, "clock").program.id, "chess");
  for (const id of ["settings", "more-programs", "chess", "nonsense"]) assert.equal(whatIsWaiting("day", guest, saved({}), id), null, id);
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

test("home: the radio on the sill lights up when it plays, its needle follows the station, and it stands in every size of window", () => {
  for (const [w, h] of SIZES) {
    for (const row of [false, true]) {
      const size = sceneSize(w, h, row);
      if (size.small && row) assert.ok(h - size.sill * size.scale >= Math.min(190, h * 0.6), `${w}x${h} has room for the row`);
      const home = createHome(size, "night");
      const draw = (radio, still = true) => {
        const target = new Uint32Array(home.width * home.height);
        home.frame(target, 7, still, radio);
        return Buffer.from(target.buffer).toString("base64");
      };
      const off = draw({ on: false, place: 0, level: 0 });
      assert.notEqual(draw({ on: true, place: 0, level: 0.3 }), off);
      assert.notEqual(draw({ on: true, place: 0, level: 0.3 }), draw({ on: true, place: 1, level: 0.3 }));
      assert.equal(draw(null), off, "nothing said is off");
    }
  }
  const desktop = read("src/components/sparetime/Desktop.jsx");
  assert.match(desktop, /hideRadio=\{!activeId \|\| activeId === "radio"\}/, "never two radio controls at once");
});
