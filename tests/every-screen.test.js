// What every screen must have, found while checking all of them. The measuring itself needs a browser.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const files = (dir) => readdirSync(new URL(`../${dir}`, import.meta.url), { recursive: true }).filter((name) => name.endsWith(".jsx")).map((name) => join(dir, name));

test("every page names itself in its tab", () => {
  for (const name of ["login", "register", "forgot-password", "reset-password", "mfa"]) assert.match(read(`src/routes/${name}.jsx`), /title: "[^"]+ · Sparetime"/, name);
  assert.match(read("src/routes/program.$programId.jsx"), /title: pageTitle\(programEntry\(params\.programId\)\?\.name\)/);
});

test("every page has one main part and a first heading", () => {
  for (const path of ["src/components/sparetime/Entrance.jsx", "src/components/sparetime/Machine.jsx", "src/components/sparetime/SystemSurface.jsx"]) assert.equal(read(path).match(/<main\b/g)?.length, 1, path);
  assert.match(read("src/components/sparetime/SystemHeader.jsx"), /<h1[^>]*>\s*<button/);
  assert.match(read("src/components/NotFound.jsx"), /<h1/);
});

test("nothing answers only to a mouse", () => {
  for (const path of files("src/components/sparetime")) {
    // The entrance takes a press anywhere, and has a real button too.
    if (path.endsWith("Entrance.jsx")) continue;
    for (const [tag] of read(path).matchAll(/<(tr|td|li|span|p|img|section|article)\b[^>]*\bonClick=/g)) {
      assert.ok(path.endsWith("ExchangeProgram.jsx") && tag.startsWith("<tr"), `${path}: ${tag.slice(0, 80)}`);
    }
  }
  assert.match(read("src/components/sparetime/programs/ExchangeProgram.jsx"), /<td[^>]*><button[^>]*aria-pressed=\{selected\.id === company\.id\}/);
});

test("words on a selected surface, and on a locked choice, can be read", () => {
  const css = read("src/index.css");
  assert.match(css, /\.st-on:hover \{[^}]*--st-ink-soft: var\(--st-selected-soft\)/);
  assert.equal(css.match(/--st-selected-soft: #/g).length, 4, "light, dark, and both of Bulletin's papers");
  assert.match(css, /\.st-locked:disabled \{[^}]*var\(--st-ink-soft\)/);
});

test("a program's layout can follow its own window, for any class", () => {
  assert.match(read("tailwind.config.js"), /\["wide", "mid", "notes"\]\.forEach\(\(size\) => addVariant/);
  for (const size of ["Wide", "Mid", "Notes"]) assert.match(read("src/components/sparetime/ProgramWindow.jsx"), new RegExp(`dataset\\.window${size}`));
});
