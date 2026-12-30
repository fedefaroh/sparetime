import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { EXPORT_SCALE, exportMessage, savePhotoPng } from "../src/lib/picture-export.js";
import { APP_STORE_PROGRAMS } from "../src/lib/app-catalog.js";
import { libraryPrograms } from "../src/lib/machine.js";
import { orderPrograms } from "../src/lib/program-order.js";

// Sparetime never uses a camera or a microphone (the user's decision, 2026-12-30).

const SRC = new URL("../src/", import.meta.url);
const files = readdirSync(SRC, { recursive: true }).filter((name) => /\.(js|jsx)$/.test(name));

test("nothing in Sparetime can ask for a camera, a microphone or where you are", () => {
  assert.ok(files.length > 200);
  for (const name of files) {
    assert.ok(!/getUserMedia|getDisplayMedia|mediaDevices|MediaRecorder|SpeechRecognition|geolocation|ImageCapture/.test(readFileSync(new URL(name, SRC), "utf8")), name);
    assert.ok(!/\bcapture=["{]|accept="[^"]*(image|video|audio)/.test(readFileSync(new URL(name, SRC), "utf8")), name);
  }
});

test("Camera and Photo Booth are gone, and having had them does no harm", () => {
  const gone = ["camera", "photo-booth"];
  assert.ok(!APP_STORE_PROGRAMS.some(({ id }) => gone.includes(id)));
  const had = { owned: new Set(gone), installed: new Set([...gone, "pattern-maker"]), uninstalled: new Set(gone), testAccess: true };
  const shown = orderPrograms(libraryPrograms(had), ["camera", "photo-booth", "notes"]).map(({ id }) => id);
  assert.ok(shown.includes("notes") && shown.includes("pattern-maker"));
  assert.ok(!shown.some((id) => gone.includes(id)));
});

// ---------- Night Drive's photographs are drawn, not taken ----------

function fakeDoc({ blob = { size: 1 }, clickThrows = false, noContext = false } = {}) {
  const made = [];
  return {
    made,
    body: { appendChild: () => {} },
    createElement(tag) {
      if (tag === "a") {
        const link = {
          tag,
          clicked: 0,
          click() {
            if (clickThrows) throw new Error("blocked");
            this.clicked += 1;
          },
          remove() {},
        };
        made.push(link);
        return link;
      }
      const ops = [];
      const ctx = {
        ops,
        lineWidth: 1,
        imageSmoothingEnabled: true,
        set fillStyle(v) { ops.push(["fillStyle", v]); },
        set strokeStyle(v) { ops.push(["strokeStyle", v]); },
        drawImage: (...args) => ops.push(["draw", ...args]),
        fillRect: (...args) => ops.push(["fill", ...args]),
        strokeRect: (...args) => ops.push(["stroke", ...args]),
      };
      const canvas = { tag, width: 0, height: 0, ctx, getContext: () => (noContext ? null : ctx), toBlob: (cb) => cb(blob) };
      made.push(canvas);
      return canvas;
    },
  };
}

function fakeUrls() {
  const urls = { created: [], revoked: [] };
  urls.createObjectURL = (blob) => {
    urls.created.push(blob);
    return "blob:1";
  };
  urls.revokeObjectURL = (url) => urls.revoked.push(url);
  return urls;
}

// ---------- Shared camera service ----------

test("a photograph from Night Drive is saved at three times its size, and a failure says so", async () => {
  const photo = { width: 240, height: 320 };
  const doc = fakeDoc();
  const urls = fakeUrls();
  const later = [];
  const ok = await savePhotoPng(photo, "x.png", { doc, urls, schedule: (fn) => later.push(fn) });
  assert.deepEqual(ok, { ok: true });
  const out = doc.made[0];
  assert.deepEqual([out.width, out.height], [240 * EXPORT_SCALE, 320 * EXPORT_SCALE]);
  assert.equal(out.ctx.imageSmoothingEnabled, false);
  const link = doc.made.find((m) => m.tag === "a");
  assert.equal(link.download, "x.png");
  assert.equal(link.clicked, 1);
  assert.deepEqual(urls.revoked, []);
  later.forEach((fn) => fn());
  assert.deepEqual(urls.revoked, ["blob:1"], "the object URL is released");

  const noBlob = fakeUrls();
  assert.deepEqual(await savePhotoPng(photo, "x.png", { doc: fakeDoc({ blob: null }), urls: noBlob }), { ok: false, reason: "encode" });
  assert.equal(noBlob.created.length, 0);
  assert.deepEqual(await savePhotoPng(photo, "x.png", { doc: fakeDoc({ noContext: true }), urls: fakeUrls() }), { ok: false, reason: "encode" });
  const blocked = fakeUrls();
  assert.deepEqual(await savePhotoPng(photo, "x.png", { doc: fakeDoc({ clickThrows: true }), urls: blocked }), { ok: false, reason: "download" });
  assert.deepEqual(blocked.revoked, ["blob:1"]);

  assert.match(exportMessage({ ok: false, reason: "encode" }, "strip"), /strip is still here/);
  assert.ok(!/saved/i.test(exportMessage({ ok: true })), "a started download is not called saved");
});
