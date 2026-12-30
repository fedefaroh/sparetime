import test from "node:test";
import assert from "node:assert/strict";
import { COVER, coverPlan, drawJournal, drawOpen, drawRuling, drawThing, openPlan } from "../src/lib/journal-art.js";
import { COVERS, JOURNAL_NAME, NEW_JOURNAL, PAPERS, THINGS, cleanJournal, findPages, journalOf, pageName } from "../src/lib/journals.js";
import { planDesk } from "../src/lib/notes-desk.js";
import { notebookText, parseNotebook } from "../src/lib/notes-store.js";
import { readBackup, restoreBackup, backupText } from "../src/lib/backup.js";

const KEY = "sparetime.notes.v1";
const note = (id, more) => ({ id, title: id, body: "", updatedAt: 1, deletedAt: null, ...more });
const journal = (id, more) => cleanJournal({ ...NEW_JOURNAL, id, name: id, createdAt: 1, updatedAt: 1, ...more });
const drawing = "10".repeat(512);
const same = (a, b) => Buffer.from(a.pixels).equals(Buffer.from(b.pixels));

test("journals: a notebook without one is saved just as it always was, and opens the same", () => {
  assert.equal(notebookText([note("a")], "a"), JSON.stringify({ version: 1, notes: [note("a")], selectedId: "a" }));
  const old = parseNotebook(JSON.stringify({ notes: [note("a")], selectedId: "a" }));
  assert.deepEqual(old, { notes: [note("a")], journals: [], selectedId: "a" });
});

test("journals: they come back exactly, with their pages; an older Sparetime would leave the file alone", () => {
  const journals = [journal("g", { name: "Garden", cover: "ferns", thing: "flower", paper: "dotted" }), journal("d", { thing: "drawing", drawing })];
  const text = notebookText([note("a", { journal: "g" }), note("b")], "a", journals);
  assert.equal(JSON.parse(text).version, 2);
  assert.deepEqual(parseNotebook(text), { notes: [note("a", { journal: "g" }), note("b")], journals, selectedId: "a" });
  assert.equal(parseNotebook(JSON.stringify({ version: 2, notes: [] })), null);
  assert.equal(parseNotebook(JSON.stringify({ version: 2, notes: [], journals: [{ id: 4 }] })), null, "damaged, so kept untouched");
  assert.equal(parseNotebook(JSON.stringify({ version: 2, notes: [note("a", { journal: "gone" })], journals: [journal("g")] })).notes[0].journal, undefined, "a page whose journal is gone is loose");
});

test("journals: names are kept short, and a cover nobody knows becomes the first", () => {
  assert.equal(journal("a", { name: "  Things \n I  heard " }).name, "Things I heard");
  assert.equal(journal("a", { name: " " }).name, "Journal");
  assert.equal([...journal("a", { name: "é".repeat(60) }).name].length, JOURNAL_NAME);
  const odd = journal("a", { cover: "gold", thing: "drawing", drawing: "x", paper: 7 });
  assert.deepEqual([odd.cover, odd.thing, odd.paper, odd.drawing], [COVERS[0].id, "none", "lined", undefined]);
});

test("journals: a backup brings them with their pages, and joins them to the ones here", () => {
  const device = (text) => { const map = new Map(text ? [[KEY, text]] : []); return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) }; };
  const file = readBackup(backupText({ [KEY]: notebookText([note("a", { journal: "g" })], "a", [journal("g")]) }, new Date(0)));
  const here = device(notebookText([note("b", { journal: "d" })], "b", [journal("d")]));
  assert.equal(restoreBackup(file.data, ["notes"], here), true);
  const after = parseNotebook(here.getItem(KEY));
  assert.deepEqual(after.journals.map(({ id }) => id), ["d", "g"]);
  assert.deepEqual(after.notes.map((one) => journalOf(one, after.journals)), ["d", "g"]);
});

test("journals: making, changing, moving a page and taking one apart never lose anything written", async () => {
  const data = new Map();
  globalThis.window = { localStorage: { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }, addEventListener() {} };
  globalThis.document = { addEventListener() {} };
  try {
    const store = await import("../src/lib/notes-store.js?journals");
    const saved = () => parseNotebook(data.get(KEY));
    store.loadNotes();
    const [g, d] = [store.createJournal({ ...NEW_JOURNAL, name: "Garden" }), store.createJournal(NEW_JOURNAL)];
    const page = store.createNote(g);
    store.updateNote(page, { title: "Beans" });
    const before = saved().notes[0].updatedAt;
    assert.equal(store.moveNote(page, d), true);
    assert.deepEqual([saved().notes[0].journal, saved().notes[0].updatedAt], [d, before]);
    assert.equal(store.moveNote(page, "nowhere"), false);
    assert.equal(store.changeJournal(d, { cover: "rain" }), true);
    assert.equal(saved().journals[1].cover, "rain");
    store.deleteNote(page);
    assert.equal(store.restoreNote(page), true);
    assert.equal(saved().notes[0].journal, d, "back where it was");
    store.removeJournal(d);
    assert.deepEqual([saved().notes[0].journal, saved().notes[0].deletedAt], [undefined, null], "its pages become loose");
    store.moveNote(page, g);
    store.removeJournal(g, true);
    assert.ok(saved().notes[0].deletedAt, "or wait in Recently Deleted");
    assert.equal(JSON.parse(data.get(KEY)).version, 1, "with no journals left it is an ordinary notebook again");
    const blank = store.createNote();
    store.dropBlank(page);
    store.dropBlank(blank);
    assert.deepEqual(saved().notes.map(({ id }) => id), [page], "only a page nothing was written on is forgotten");
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("journals: every cover, thing and paper is drawn, and no two are alike", () => {
  assert.deepEqual(Object.keys(COVER).sort(), COVERS.map(({ id }) => id).sort());
  const all = [COVERS.map(({ id }) => drawJournal(78, 104, { cover: id })), THINGS.map(({ id }) => drawThing(id)), PAPERS.map(({ id }) => drawRuling(id))];
  for (const list of all) list.forEach((one, i) => list.slice(i + 1).forEach((two) => assert.ok(!same(one, two), String(i))));
  assert.ok(!same(drawJournal(78, 104, { thing: "drawing", drawing }), drawJournal(78, 104, {})));
  for (const { id } of COVERS) assert.ok(same(drawJournal(66, 88, { cover: id }), drawJournal(66, 88, { cover: id })), `${id} is the same every time`);
});

test("journals: everything has its place at every size, with room to write", () => {
  for (const [w, h] of [[1920, 1080], [1280, 800], [1024, 768], [900, 700], [844, 390], [768, 1024], [700, 500], [480, 330], [391, 806], [391, 440], [320, 568]]) {
    const plan = planDesk(w, h), at = `${w}x${h}`;
    const inside = (p, what) => assert.ok(p.x >= 0 && p.y >= plan.top && p.x + p.w <= plan.w && p.y + p.h <= plan.h, `${at}: ${what}`);
    for (const [what, p] of Object.entries({ area: plan.area, open: plan.open, ...plan.maker })) inside(p, what);
    assert.ok(plan.columns >= 2 && plan.columns * plan.book.w <= plan.area.w, `${at}: columns`);
    for (const page of openPlan(plan.open.w, plan.open.h, plan.two)) assert.ok(page.w * plan.scale >= 230 && page.x + page.w < plan.open.w - 12, `${at}: a page ${page.w}`);
    for (const thing of ["none", "cat"]) { const { label, cover } = coverPlan(plan.maker.book.w, plan.maker.book.h, thing); assert.ok(label.x + label.w <= cover.w && label.y + label.h < cover.h, at); }
    const { book, key, choices } = plan.maker;
    assert.ok(key.x >= book.x + book.w || key.y >= book.y + book.h, `${at}: the key isn't on the journal`);
    assert.ok(choices.x >= book.x + book.w || choices.y >= book.y + book.h, `${at}: nor the choices`);
    assert.ok(key.h * plan.scale >= 44, at);
  }
  assert.equal(drawOpen(200, 150, { cover: "rain", two: false }).width, 200);
});

test("journals: finding a page takes every word, in any case, and never one that was deleted", () => {
  const notes = [note("a", { title: "Beans", body: "Along the back FENCE" }), note("b", { body: "fence", updatedAt: 5 }), note("c", { body: "fence", deletedAt: 4 })];
  assert.deepEqual(findPages(notes, "fence").map(({ id }) => id), ["b", "a"]);
  assert.deepEqual(findPages(notes, "BEANS fence").map(({ id }) => id), ["a"]);
  assert.deepEqual(findPages(notes, "  "), []);
  assert.equal(pageName({ title: " ", body: "\nFirst line\nsecond" }), "First line");
  assert.equal(pageName({ title: "", body: "" }), "Untitled");
});
