import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { COVERS } from "../scripts/art/covers.mjs";
import { INSIDES } from "../scripts/art/insides.mjs";
import { ICONS } from "../scripts/art/icons.mjs";
import { PixelBuffer } from "../scripts/art/kit.mjs";
import { APP_STORE_PROGRAMS } from "../src/lib/app-catalog.js";
import { PROGRAM_META, libraryPrograms, programEntry } from "../src/lib/machine.js";
import { parseShelf, shelfOf } from "../src/lib/program-groups.js";

const file = (path) => new URL(`../public${path}`, import.meta.url);
const ids = (programs) => programs.map(({ id }) => id);

test("art: every app has a cover of its own, and every program an icon of its own", () => {
  const seen = new Map();
  for (const { id, cover } of APP_STORE_PROGRAMS) {
    assert.ok(COVERS[id], `${id} has a drawing`);
    const bytes = readFileSync(file(cover));
    assert.equal(bytes.readUInt32BE(16) / bytes.readUInt32BE(20), 4 / 3, id);
    assert.ok(bytes.length < 12_000, `${id} stays small`);
    seen.set(bytes.toString("base64"), id);
  }
  assert.equal(seen.size, APP_STORE_PROGRAMS.length);
  const icons = PROGRAM_META.filter((meta) => !meta.hidden).map(({ id }) => programEntry(id).icon);
  for (const icon of icons) {
    assert.ok(existsSync(file(icon)), icon);
    assert.match(readFileSync(file(icon), "utf8"), /viewBox="0 0 24 24"/);
    assert.ok(ICONS[icon.slice(7, -4)], icon);
  }
  assert.equal(new Set(icons.map((icon) => readFileSync(file(icon), "utf8"))).size, icons.length);
});

test("art: every app's page shows a drawing of that app, made like all the others", () => {
  const seen = new Set();
  for (const { id, inside } of APP_STORE_PROGRAMS) {
    assert.ok(INSIDES[id], `${id} has a drawing`);
    const bytes = readFileSync(file(inside));
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [640, 480], id);
    assert.ok(bytes.length < 12_000, `${id} stays small`);
    seen.add(bytes.toString("base64"));
  }
  assert.equal(seen.size, APP_STORE_PROGRAMS.length);
});

test("art: a cover is drawn the same way every time", () => {
  const draw = (id) => {
    const picture = new PixelBuffer(160, 120);
    COVERS[id](picture);
    return picture.pixels;
  };
  for (const id of Object.keys(COVERS)) assert.deepEqual(draw(id), draw(id), id);
});

test("shelf: all programs or one group's, with the App Store and Settings always at hand", () => {
  const programs = libraryPrograms({ installed: new Set(["falcon", "chess"]) });
  const all = shelfOf(programs, "all");
  assert.equal(all.shown, "all");
  assert.equal(all.standing.length + all.system.length, programs.length);
  assert.deepEqual(ids(all.system), ["more-programs", "settings"]);
  assert.ok(!all.shelves.some(({ id }) => id === "system"));

  const play = shelfOf(programs, "play");
  assert.deepEqual(ids(play.standing), ids(programs.filter(({ category }) => category === "play")));
  assert.deepEqual(ids(play.system), ["more-programs", "settings"]);
});

test("shelf: a shelf that is empty or unknown shows everything; a bare one still has the App Store", () => {
  const programs = libraryPrograms();
  assert.equal(shelfOf(programs, "together").shown, "all");
  assert.deepEqual([null, "", "system", "bogus", "play"].map(parseShelf), ["all", "all", "all", "all", "play"]);
  const bare = shelfOf(programs.filter(({ category }) => category === "system"), "play");
  assert.deepEqual([bare.shelves, bare.standing, ids(bare.system)], [[], [], ["more-programs", "settings"]]);
});
