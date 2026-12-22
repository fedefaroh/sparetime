import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FRAME_FRESH_MS, classifyCameraError, createCameraSession, describeDevices } from "../src/lib/camera-session.js";
import { SHOTS, createBoothSequence, createSequencer, startCountdown } from "../src/lib/capture-sequence.js";
import { EXPORT_SCALE, ditherImageData, exportMessage, photoFilename, savePhotoPng } from "../src/lib/camera-image.js";
import { STRIP_GAP, STRIP_MARGIN, composeStrip, stripSize } from "../src/lib/photo-strip.js";
import { fitFrame } from "../src/lib/camera-layout.js";
import { CAMERA_ERRORS } from "../src/lib/camera-errors.js";
import { layoutFor } from "../src/lib/machine.js";
import { OUTCOME, decideAccess } from "../src/lib/access-policy.js";

// These are deterministic stand-ins for the browser camera. They test the
// rules, not a physical camera.

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

function fakeTrack(settings = {}) {
  const listeners = {};
  return {
    readyState: "live",
    getSettings: () => settings,
    stop() {
      this.readyState = "ended";
    },
    addEventListener: (type, fn) => {
      listeners[type] = fn;
    },
    end() {
      this.readyState = "ended";
      listeners.ended?.();
    },
  };
}
const fakeStream = (track) => ({ track, getTracks: () => [track], getVideoTracks: () => [track] });

function fakeMedia() {
  const calls = [];
  return {
    calls,
    getUserMedia(constraints) {
      let resolve;
      let reject;
      const promise = new Promise((a, b) => {
        resolve = a;
        reject = b;
      });
      calls.push({ constraints, resolve, reject });
      return promise;
    },
    enumerateDevices: async () => [
      { kind: "videoinput", deviceId: "a", label: "" },
      { kind: "videoinput", deviceId: "b", label: "USB Camera" },
      { kind: "audioinput", deviceId: "m", label: "Microphone" },
    ],
  };
}

function setup() {
  const media = fakeMedia();
  const video = { srcObject: null, play: async () => {} };
  const env = { media, video, clock: 1000, hidden: false, changes: 0 };
  env.s = createCameraSession({
    media,
    video: () => video,
    now: () => env.clock,
    isHidden: () => env.hidden,
    onChange: () => {
      env.changes += 1;
    },
  });
  return env;
}

async function goLive(env, start = () => env.s.start(), settings = {}) {
  const pending = start();
  const track = fakeTrack(settings);
  env.media.calls.at(-1).resolve(fakeStream(track));
  await pending;
  return track;
}

function fakeClock() {
  const queue = [];
  return {
    schedule: (fn, ms) => {
      const handle = { fn, ms, live: true };
      queue.push(handle);
      return handle;
    },
    unschedule: (handle) => {
      handle.live = false;
    },
    step() {
      while (queue.length) {
        const handle = queue.shift();
        if (handle.live) {
          handle.fn();
          return handle;
        }
      }
      return null;
    },
    run() {
      let guard = 0;
      while (this.step() && guard++ < 200);
    },
    pending: () => queue.filter((h) => h.live).length,
  };
}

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

test("2A camera: a newer start, stop or switch releases an older pending request; stop releases tracks", async () => {
  const env = setup();
  const first = env.s.start();
  const second = env.s.start();
  const old = fakeTrack();
  env.media.calls[0].resolve(fakeStream(old));
  await first;
  assert.equal(old.readyState, "ended", "a replaced request is released on arrival");
  assert.equal(env.s.getState().status, "requesting");

  const current = fakeTrack();
  env.media.calls[1].resolve(fakeStream(current));
  await second;
  assert.equal(env.s.getState().status, "live");
  assert.equal(env.video.srcObject.track, current);

  env.s.stop("user");
  assert.equal(current.readyState, "ended");
  assert.equal(env.video.srcObject, null);
  assert.equal(env.s.getState().status, "stopped");
  assert.equal(env.s.getState().reason, "user");

  for (const call of env.media.calls) assert.equal(call.constraints.audio, false, "never asks for the microphone");
  assert.deepEqual(env.media.calls[0].constraints.video, { facingMode: { ideal: "environment" } });
});

test("2A camera: a request that resolves after the program closed is released and changes nothing", async () => {
  const env = setup();
  const pending = env.s.start();
  env.s.dispose();
  const before = env.changes;
  const late = fakeTrack();
  env.media.calls[0].resolve(fakeStream(late));
  await pending;
  assert.equal(late.readyState, "ended");
  assert.equal(env.changes, before);
  await env.s.start();
  assert.equal(env.media.calls.length, 1, "a closed service never asks again");

  const stopped = setup();
  const waiting = stopped.s.start();
  stopped.s.stop("user");
  const after = fakeTrack();
  stopped.media.calls[0].resolve(fakeStream(after));
  await waiting;
  assert.equal(after.readyState, "ended");
  assert.equal(stopped.s.getState().status, "stopped");
});

test("2A camera: frame readiness needs a fresh frame from the current session, after start, switch and retake", async () => {
  const env = setup();
  await goLive(env);
  const first = env.s.getState().session;
  assert.equal(env.s.getState().frameReady, false, "live is not the same as a picture");
  assert.equal(env.s.canCapture(), false);
  assert.equal(env.s.markFrame(first - 1, { width: 320, height: 240 }), false, "an old session's frame is ignored");
  assert.equal(env.s.markFrame(first, { width: 320, height: 240 }), true);
  assert.equal(env.s.canCapture(), true);
  assert.deepEqual(env.s.getState().frameSize, { width: 320, height: 240 });

  env.clock += FRAME_FRESH_MS + 1;
  assert.equal(env.s.canCapture(), false, "a stale frame cannot be captured");
  env.s.markFrame(first, { width: 320, height: 240 });
  assert.equal(env.s.canCapture(), true);

  env.s.clearFrame();
  assert.equal(env.s.canCapture(), false, "the viewfinder going away clears readiness");
  env.s.markFrame(first, { width: 320, height: 240 });

  // Switching devices
  await goLive(env, () => env.s.selectDevice("b"));
  assert.equal(env.media.calls.at(-1).constraints.video.deviceId.exact, "b");
  assert.equal(env.s.getState().frameReady, false);
  assert.equal(env.s.markFrame(first, { width: 320, height: 240 }), false);
  assert.equal(env.s.markFrame(env.s.getState().session, { width: 320, height: 240 }), true);

  // Retake: stop for review, then an explicit restart
  env.s.stop("review");
  assert.equal(env.s.canCapture(), false);
  await goLive(env);
  assert.equal(env.s.getState().frameReady, false);
  assert.equal(env.s.canCapture(), false);
});

test("2A camera: interruption, hidden page, failed playback and missing APIs prevent capture", async () => {
  const env = setup();
  const track = await goLive(env);
  env.s.markFrame(env.s.getState().session, { width: 320, height: 240 });
  env.hidden = true;
  assert.equal(env.s.canCapture(), false, "never captures while the page is hidden");
  env.hidden = false;
  assert.equal(env.s.canCapture(), true);
  track.end();
  assert.equal(env.s.getState().status, "error");
  assert.equal(env.s.getState().error, "lost");
  assert.equal(env.s.canCapture(), false);

  const broken = setup();
  broken.video.play = async () => {
    throw new Error("no playback");
  };
  const t = await goLive(broken);
  assert.equal(broken.s.getState().error, "failed");
  assert.equal(t.readyState, "ended");

  const none = createCameraSession({ media: undefined, onChange: () => {} });
  await none.start();
  assert.equal(none.getState().error, "unsupported");
});

test("2A camera: errors are classified; device labels are real or neutral and never stored", () => {
  const cases = {
    NotAllowedError: "denied",
    SecurityError: "denied",
    NotFoundError: "none",
    OverconstrainedError: "unavailable",
    NotReadableError: "busy",
    AbortError: "busy",
    TypeError: "failed",
  };
  for (const [name, kind] of Object.entries(cases)) {
    assert.equal(classifyCameraError({ name }), kind, name);
    assert.ok(CAMERA_ERRORS[kind], `${kind} has a message`);
  }
  assert.ok(CAMERA_ERRORS.lost && CAMERA_ERRORS.unsupported);
  const devices = describeDevices([
    { kind: "videoinput", deviceId: "a", label: "" },
    { kind: "videoinput", deviceId: "b", label: "USB Camera" },
    { kind: "audioinput", deviceId: "m", label: "Microphone" },
  ]);
  assert.deepEqual(devices, [{ id: "a", label: "Camera 1" }, { id: "b", label: "USB Camera" }]);
  const service = read("src/lib/camera-session.js") + read("src/hooks/useCamera.js");
  assert.ok(!/localStorage|sessionStorage|writeStored/.test(service), "no hardware ids are stored");
});

// ---------- Camera capture ----------

test("2A self-timer: counts down once, can be cancelled, and never fires twice", () => {
  const clock = fakeClock();
  const seq = createSequencer(clock);
  const ticks = [];
  let done = 0;
  startCountdown(seq, 3, { onTick: (n) => ticks.push(n), onDone: () => (done += 1) });
  clock.run();
  assert.deepEqual(ticks, [3, 2, 1]);
  assert.equal(done, 1);

  done = 0;
  startCountdown(seq, 10, { onDone: () => (done += 1) });
  clock.step();
  seq.cancel();
  clock.run();
  assert.equal(done, 0, "a cancelled timer takes no photo");

  done = 0;
  startCountdown(seq, 3, { onDone: () => (done += 1) });
  startCountdown(seq, 3, { onDone: () => (done += 1) });
  clock.run();
  assert.equal(done, 1, "a second start replaces the first");

  done = 0;
  const local = fakeClock();
  const once = createSequencer(local);
  startCountdown(once, 1, { onDone: () => (done += 1) });
  const handle = local.step();
  handle.fn(); // a stale timer firing again
  assert.equal(done, 1);

  let now = 0;
  startCountdown(createSequencer(fakeClock()), 0, { onDone: () => (now += 1) });
  assert.equal(now, 1, "Off takes the photo at once");
});

test("2A camera: one capture at a time, only with a fresh frame; the photo survives the camera", () => {
  const hook = read("src/hooks/useCameraCapture.js");
  assert.match(hook, /if \(busy\.current \|\| !canCapture\(\)\) return;/);
  assert.match(hook, /if \(!canCapture\(\) \|\| !canvasRef\.current\)/);
  assert.match(hook, /stop\("review"\)/, "the camera is released during review");
  assert.match(hook, /status !== "live" && count !== null/, "a countdown stops with the camera");
  const controls = read("src/components/sparetime/camera/CameraControls.jsx");
  assert.match(controls, /disabled=\{!camera\.frameReady\}/);
  const program = read("src/components/sparetime/programs/CameraProgram.jsx");
  assert.match(program, /\{photo \? \(\s*<img/, "the photo is shown whatever the camera status");
  assert.match(program, /photo \? exporter\.message/);
});

// ---------- Photo Booth ----------

function booth(grab) {
  const clock = fakeClock();
  const log = { updates: [], shots: [], complete: [], aborts: [], grabs: 0 };
  const sequence = createBoothSequence({
    seq: createSequencer(clock),
    grab: () => {
      log.grabs += 1;
      return grab(log.grabs);
    },
    onUpdate: (u) => log.updates.push(u),
    onShot: (frame, index) => log.shots.push(index),
    onComplete: (frames) => log.complete.push(frames),
    onAbort: (reason) => log.aborts.push(reason),
  });
  return { clock, log, sequence };
}
const portrait = (n) => ({ width: 240, height: 320, n });

test("2A booth: four exposures complete once, in order, with a countdown before each", () => {
  const { clock, log, sequence } = booth(portrait);
  assert.equal(sequence.start(), true);
  assert.equal(sequence.start(), false, "no duplicate start");
  clock.run();
  assert.equal(log.complete.length, 1);
  assert.deepEqual(log.complete[0].map((f) => f.n), [1, 2, 3, 4]);
  assert.deepEqual(log.shots, [0, 1, 2, 3]);
  assert.equal(SHOTS, 4);
  const counts = log.updates.filter((u) => u.shot === 1 && !u.confirm).map((u) => u.count);
  assert.deepEqual(counts, [3, 2, 1]);
  assert.equal(log.updates.filter((u) => u.confirm).length, 3, "confirmation between exposures");
  assert.equal(sequence.isRunning(), false);
});

test("2A booth: cancel and dispose stop every delayed exposure", () => {
  const { clock, log, sequence } = booth(portrait);
  sequence.start();
  clock.step();
  clock.step();
  sequence.cancel();
  assert.equal(clock.pending(), 0);
  clock.run();
  assert.equal(log.grabs, 0);
  assert.equal(log.complete.length, 0);
  assert.deepEqual(log.aborts, ["cancelled"]);

  const closed = booth(portrait);
  closed.sequence.start();
  closed.clock.step();
  closed.sequence.dispose();
  closed.clock.run();
  assert.equal(closed.log.grabs, 0);
  assert.deepEqual(closed.log.aborts, [], "closing is silent");
});

test("2A booth: an interrupted camera or a changed frame size never becomes a strip", () => {
  const lost = booth((n) => (n === 2 ? null : portrait(n)));
  lost.sequence.start();
  lost.clock.run();
  assert.deepEqual(lost.log.aborts, ["interrupted"]);
  assert.equal(lost.log.complete.length, 0);

  const turned = booth((n) => (n === 3 ? { width: 320, height: 240, n } : portrait(n)));
  turned.sequence.start();
  turned.clock.run();
  assert.deepEqual(turned.log.aborts, ["orientation"]);
  assert.equal(turned.log.complete.length, 0);

  const hook = read("src/hooks/usePhotoBooth.js");
  assert.match(hook, /status !== "live" && boothRef\.current\?\.isRunning\(\)/);
  assert.match(hook, /stop\("complete"\)/, "the camera is released when the strip is done");
});

test("2A strip: frames in exposure order with the approved margins, gaps and fixed colors", () => {
  const doc = fakeDoc();
  const frames = [1, 2, 3, 4].map(portrait);
  const canvas = composeStrip(frames, doc);
  assert.deepEqual({ width: canvas.width, height: canvas.height }, stripSize(240, 320, 4));
  assert.deepEqual(stripSize(240, 320, 4), { width: 240 + 32, height: 320 * 4 + 30 + 32 });
  assert.equal(STRIP_MARGIN, 16);
  assert.equal(STRIP_GAP, 10);
  const draws = canvas.ctx.ops.filter((op) => op[0] === "draw");
  assert.deepEqual(draws.map((op) => op[1].n), [1, 2, 3, 4]);
  assert.deepEqual(draws.map((op) => op[3]), [16, 346, 676, 1006]);
  assert.equal(canvas.ctx.imageSmoothingEnabled, false);
  assert.ok(canvas.ctx.ops.some((op) => op[0] === "fillStyle" && op[1] === "#ffffff"));
  assert.throws(() => composeStrip([portrait(1), { width: 320, height: 240 }], doc));
  assert.throws(() => composeStrip([], doc));
});

// ---------- Export ----------

test("2A export: 3x nearest-neighbor PNG, timestamped names, failures keep the photo and explain", async () => {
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

  const when = new Date(2026, 11, 21, 18, 14, 5);
  assert.equal(photoFilename("photo", when), "Sparetime photo 2026-12-21 181405.png");
  assert.equal(photoFilename("strip", when), "Sparetime photo strip 2026-12-21 181405.png");
  const exporter = read("src/hooks/usePhotoExport.js");
  assert.match(exporter, /if \(busy\.current \|\| !canvas\) return;/, "no duplicate downloads while one is prepared");
});

// ---------- Processing, layout and preservation ----------

test("2A processing: the dither is pure black and white and ignores Light or Dark", () => {
  const make = () => {
    const data = new Uint8ClampedArray(8 * 8 * 4);
    for (let i = 0; i < 64; i += 1) data.set([i * 4, i * 3, i * 2, 200], i * 4);
    return data;
  };
  const light = ditherImageData(make(), 8, 8);
  globalThis.document = { documentElement: { dataset: { appearance: "dark" } } };
  const dark = ditherImageData(make(), 8, 8);
  delete globalThis.document;
  assert.deepEqual(Array.from(light), Array.from(dark));
  for (let i = 0; i < light.length; i += 4) {
    assert.ok(light[i] === 0 || light[i] === 255);
    assert.equal(light[i + 3], 255);
  }
  for (const file of ["src/lib/camera-image.js", "src/lib/photo-strip.js", "src/lib/camera-session.js", "src/lib/capture-sequence.js"]) {
    assert.ok(!/var\(--|getComputedStyle|filter:/.test(read(file)), file);
  }
  for (const file of ["src/lib/camera-image.js", "src/lib/photo-strip.js", "src/hooks/useCamera.js", "src/hooks/usePhotoBooth.js", "src/hooks/useCameraCapture.js"]) {
    assert.ok(!/fetch\(|base44|UploadP|analytics/.test(read(file)), `${file} keeps photos on the device`);
  }
});

test("2A layout: the viewfinder fits the measured space at the image's ratio", () => {
  assert.deepEqual(fitFrame({ width: 800, height: 300 }, 4 / 3), { width: 400, height: 300 });
  assert.deepEqual(fitFrame({ width: 300, height: 900 }, 3 / 4), { width: 300, height: 400 });
  assert.deepEqual(fitFrame({ width: 600, height: 40 }, 4 / 3), { width: 160, height: 120 }, "short screens keep a usable size and scroll");
  assert.equal(fitFrame(null, 4 / 3), null);
});

test("2A preservation: Stage layouts, names, icons and access rules are unchanged", () => {
  assert.equal(layoutFor("camera"), "stage");
  assert.equal(layoutFor("photo-booth"), "stage");
  const known = (id) => ["camera", "photo-booth"].includes(id);
  const decide = (programId, account) => decideAccess({ programId, operation: "launch", account, isKnownProgram: known }).outcome;
  assert.equal(decide("camera", { status: "guest" }), OUTCOME.ALLOWED);
  assert.equal(decide("photo-booth", { status: "guest" }), OUTCOME.AUTH_REQUIRED);
  assert.match(read("src/lib/programs.js"), /\{ id: "camera", name: "Camera", icon: "\/icons\/camera\.svg" \}/);
  assert.match(read("src/lib/paid-catalog.js"), /icon: "\/icons\/photo-booth\.svg"/);
  assert.match(read("src/components/sparetime/programs/PhotoBoothProgram.jsx"), /return <PhotoBooth \/>/);
});