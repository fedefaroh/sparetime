import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { fetchForWindow, lazyProgram } from "../src/lib/lazy-program.js";

const memory = () => {
  const kept = new Map();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) };
};

test("loading: no program's code is bundled with the page; each is fetched on its own", () => {
  const registry = readFileSync(new URL("../src/lib/program-registry.js", import.meta.url), "utf8");
  assert.ok(!/^import .*components\/sparetime\/programs/m.test(registry));
  const walk = (folder) => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(new URL(`${entry.name}/`, folder)) : [new URL(entry.name, folder)]));
  for (const file of walk(new URL("../src/", import.meta.url))) {
    if (!/\.jsx?$/.test(file.pathname)) continue;
    assert.ok(!/^import .*sparetime\/programs\/\w+Program"/m.test(readFileSync(file, "utf8")), file.pathname);
  }
});

test("loading: a program is fetched once, and a failed fetch can be tried again", async () => {
  let fetches = 0;
  const Shown = () => "here";
  const Program = lazyProgram(async () => {
    fetches += 1;
    if (fetches === 1) throw new Error("offline");
    return { default: Shown };
  });
  await assert.rejects(Program.load(), /couldn’t be fetched/);
  await Promise.all([Program.load(), Program.load()]);
  assert.equal(fetches, 2);
  assert.equal(Program({ a: 1 }).type, Shown);
});

test("loading: a missing file loads the page afresh once, then says so", async () => {
  const kept = memory();
  let reloads = 0;
  const fail = lazyProgram(async () => { throw new Error("404"); }).load;
  const way = { online: true, memory: kept, reload: () => { reloads += 1; } };
  fetchForWindow("chess", fail, way);
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(reloads, 1);
  await assert.rejects(fetchForWindow("chess", fail, way), /couldn’t be fetched/);
  assert.equal(reloads, 1);
  await fetchForWindow("chess", async () => {}, way); // it came back, so another update may reload again
  fetchForWindow("chess", fail, way);
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(reloads, 2);
});

test("loading: offline never reloads", async () => {
  await assert.rejects(fetchForWindow("chess", lazyProgram(async () => { throw new Error("offline"); }).load, { online: false, memory: memory(), reload: assert.fail }), /saved work is safe/);
});
