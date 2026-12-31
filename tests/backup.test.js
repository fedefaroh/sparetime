import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { MAX_FILE_BYTES, SETTINGS_KEYS, backupData, backupFilename, backupText, readBackup, restoreBackup, reviewBackup } from "../src/lib/backup.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const NOTES = "sparetime.notes.v1";
const DRAWING = "sparetime.pixeldraw.v1";
const drawing = (first) => `${first}${"0".repeat(1023)}`;
const note = (id, title, updatedAt = 1, deletedAt = null) => ({ id, title, body: "", updatedAt, deletedAt });
const notebook = (...notes) => JSON.stringify({ version: 1, notes, selectedId: notes[0]?.id ?? null });

function device(start = {}, { room = Infinity } = {}) {
  const map = new Map(Object.entries(start));
  return {
    map,
    keys: () => [...map.keys()],
    getItem: (key) => map.get(key) ?? null,
    removeItem: (key) => map.delete(key),
    setItem(key, text) {
      const used = [...map].reduce((sum, [other, value]) => sum + (other === key ? 0 : value.length), 0);
      if (used + text.length > room) throw new Error("QuotaExceededError");
      map.set(key, text);
    },
  };
}
const fileOf = (dev) => backupText(backupData(dev.getItem, dev.keys()), new Date(2026, 11, 25, 9));
const review = (file, dev) => Object.fromEntries(reviewBackup(file.data, dev.getItem, dev.keys()).map((item) => [item.id, item]));

const FULL = {
  [NOTES]: notebook(note("a", "One"), note("b", "Two")),
  "sparetime.notes.backup.17": "old text",
  [DRAWING]: drawing("1"),
  "sparetime.falcon.high-score": "12",
  "sparetime.hangman.stats": '{"wins":2,"losses":1}',
  "sparetime.name": "Ada",
  "sparetime.appearance": "dark",
};

test("backup: a full trip to an empty device brings everything back exactly", () => {
  const file = readBackup(fileOf(device(FULL)));
  const empty = device();
  const items = review(file, empty);
  assert.deepEqual(Object.values(items).map(({ id, state }) => [id, state]), [["notes", "new"], ["pixel-draw", "new"], ["falcon", "new"], ["hangman", "new"], ["settings", "new"]]);
  assert.equal(restoreBackup(file.data, Object.keys(items), empty, 99), true);
  const { [NOTES]: saved, ...rest } = Object.fromEntries(empty.map);
  assert.deepEqual(JSON.parse(saved).notes, JSON.parse(FULL[NOTES]).notes);
  const { [NOTES]: _notes, ...others } = FULL;
  assert.deepEqual(rest, others);
  for (const { state } of Object.values(review(file, empty))) assert.equal(state, "same");
});

test("backup: only Sparetime's own work and settings go in or come out", () => {
  const strange = { "sparetime.testAccess": "1", "sparetime.entered": "1", other: "x", "sparetime.notes.backup.../x": "x", __proto__x: "y" };
  assert.deepEqual(backupData(...Object.values(((dev) => ({ read: dev.getItem, keys: dev.keys() }))(device(strange)))), {});
  const file = readBackup(JSON.stringify({ app: "sparetime-backup", version: 1, data: { ...strange, "sparetime.name": "Ada", "sparetime.dice": 4 } }));
  assert.deepEqual(file.data, { "sparetime.name": "Ada" });
});

test("backup: every saved key in the app is either in the backup or left out on purpose", () => {
  const LEFT_OUT = ["sparetime.test", "sparetime.testAccess", "sparetime.entered", "sparetime.home-preview", "sparetime.restored", "sparetime.reloaded-for", "sparetime.account.later", "sparetime.account.passed"];
  const files = readdirSync(new URL("../src", import.meta.url), { recursive: true }).filter((name) => /\.jsx?$/.test(name));
  const found = new Set(files.flatMap((name) => [...read(`src/${name}`).matchAll(/["'`](sparetime\.[A-Za-z0-9._-]+)["'`]/g)].map((m) => m[1])));
  const covered = new Set([...SETTINGS_KEYS, ...Object.values(SAVED_DATA).flatMap(({ keys, backups }) => [...keys, ...(backups ? [backups] : [])]), ...LEFT_OUT]);
  assert.deepEqual([...found].filter((key) => !covered.has(key)), []);
});

test("backup: files that are damaged, foreign, newer or empty are refused with a reason", () => {
  const wrap = (rest) => JSON.stringify({ app: "sparetime-backup", version: 1, data: {}, ...rest });
  for (const text of ["", "{", "null", "[]", "3", '{"app":"else"}', wrap({ version: 2 }), wrap({ version: "1" }), wrap({ data: [] }), wrap({ data: null }), wrap({}), fileOf(device(FULL)).slice(0, 80)]) {
    const result = readBackup(text);
    assert.equal(typeof result.error, "string", text);
    assert.equal(result.data, undefined);
  }
  assert.match(readBackup(wrap({ version: 2 })).error, /newer/);
  assert.equal(readBackup(wrap({ made: "nonsense", data: { "sparetime.name": "A" } })).made, null);
  assert.ok(MAX_FILE_BYTES > 5_000_000);
});

test("restore: notes are added together, and the later version of a note wins", () => {
  const file = readBackup(fileOf(device({ [NOTES]: notebook(note("a", "Old", 1), note("b", "Newer", 9), note("c", "Extra", 3)) })));
  const mine = device({ [NOTES]: notebook(note("a", "Mine", 5), note("b", "Older", 2), note("d", "Only here", 4)) });
  const item = review(file, mine).notes;
  assert.deepEqual([item.state, item.added, item.updated], ["add", 1, 1]);
  assert.equal(restoreBackup(file.data, ["notes"], mine), true);
  const after = JSON.parse(mine.getItem(NOTES));
  assert.deepEqual(after.notes.map(({ title }) => title), ["Mine", "Newer", "Only here", "Extra"]);
  assert.equal(after.selectedId, "a");
});

test("restore: replacing is announced, and only what was chosen changes", () => {
  const file = readBackup(fileOf(device(FULL)));
  const mine = device({ [DRAWING]: `0${drawing("1").slice(0, 1023)}`, "sparetime.falcon.high-score": "99", "sparetime.name": "Bo", "sparetime.cursor": "arrow" });
  const items = review(file, mine);
  assert.equal(items["pixel-draw"].state, "replace");
  assert.equal(items["pixel-draw"].here, "Your drawing");
  assert.equal(items.settings.state, "replace");
  assert.equal(restoreBackup(file.data, ["pixel-draw", "settings"], mine), true);
  assert.equal(mine.getItem(DRAWING), FULL[DRAWING]);
  assert.equal(mine.getItem("sparetime.falcon.high-score"), "99", "not chosen");
  assert.equal(mine.getItem(NOTES), null, "not chosen");
  assert.equal(mine.getItem("sparetime.name"), "Ada");
  assert.equal(mine.getItem("sparetime.cursor"), null, "settings come back as they were, defaults included");
});

test("restore: with no room for it, everything stays exactly as it was", () => {
  const file = readBackup(fileOf(device(FULL)));
  const start = { [DRAWING]: `0${drawing("1").slice(0, 1023)}`, "sparetime.name": "Bo" };
  const mine = device(start, { room: 1100 });
  assert.equal(restoreBackup(file.data, ["notes", "pixel-draw", "falcon", "settings"], mine), false);
  assert.deepEqual(Object.fromEntries(mine.map), start);
});

test("restore: storage that throws or silently keeps nothing is a failure, not a success", () => {
  const file = readBackup(fileOf(device(FULL)));
  const blocked = { getItem() { throw new Error("blocked"); } };
  assert.equal(restoreBackup(file.data, ["falcon"], blocked), false);
  assert.equal(restoreBackup(file.data, ["falcon"], { getItem: () => null, setItem() {}, removeItem() {} }), false);
});

test("restore: unreadable work is never written over, and unreadable parts of a file are refused", () => {
  const mine = device({ [NOTES]: "{broken", [DRAWING]: "scribble" });
  const file = readBackup(fileOf(device(FULL)));
  assert.equal(restoreBackup(file.data, ["notes", "pixel-draw"], mine, 500), true);
  assert.equal(mine.getItem("sparetime.notes.backup.500"), "{broken");
  assert.equal(mine.getItem("sparetime.pixeldraw.v1.backup.500"), "scribble");
  assert.equal(JSON.parse(mine.getItem(NOTES)).notes.length, 2);

  const bad = readBackup(fileOf(device({ [NOTES]: "{broken", [DRAWING]: "scribble" })));
  const good = device({ [NOTES]: notebook(note("a", "Safe")), [DRAWING]: drawing("1") });
  const before = Object.fromEntries(good.map);
  assert.deepEqual(Object.values(review(bad, good)).map(({ state }) => state), ["unreadable", "unreadable"]);
  restoreBackup(bad.data, ["notes", "pixel-draw"], good);
  assert.deepEqual(Object.fromEntries(good.map), before);
});

test("restore: a file with only a set-aside copy leaves the current work alone", () => {
  const file = readBackup(fileOf(device({ "sparetime.pixeldraw.v1.backup.7": "scribble" })));
  const mine = device({ [DRAWING]: drawing("1") });
  assert.equal(restoreBackup(file.data, ["pixel-draw"], mine), true);
  assert.equal(mine.getItem(DRAWING), drawing("1"));
  assert.equal(mine.getItem("sparetime.pixeldraw.v1.backup.7"), "scribble");
});

test("backup: the file is named by the person's own date, and the page never uploads it", () => {
  assert.equal(backupFilename(new Date(2026, 0, 5)), "sparetime-backup-2026-01-05.json");
  for (const file of ["src/lib/backup.js", "src/components/sparetime/settings/BackupSettings.jsx", "src/components/sparetime/settings/RestoreReview.jsx"]) {
    assert.ok(!/base44|createServerFn|fetch\(|useAuth/.test(read(file)), file);
  }
});
