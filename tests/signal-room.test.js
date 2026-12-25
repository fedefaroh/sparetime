import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { judge, openCase } from "../src/lib/investigation-case.server.js";
import { CANVAS, drawDesk } from "../src/lib/signal-draw.js";
import { EMPTY_LOG, logText, parseLog, withAnswer, withHeard, withLine, withPlace, withoutCase } from "../src/lib/signal-log.js";
import { schedule } from "../src/lib/signal-player.js";
import { CUES, LENGTH, LINES, PIANO, clockTime, routeFor, secondsAt } from "../src/lib/signal-room-script.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const files = { studio: "signed-studio", line: "signed-line" };
const RIGHT = {
  source: { id: "studio", proof: ["line", "studio"] },
  cord: { id: "cord", proof: ["patch", "test-late"] },
  caller: { id: "inside", proof: ["bell", "board"] },
  player: { id: "blank", proof: ["sheet", "line"] },
};
const ORDER = Object.keys(RIGHT);

test("a page is sent only once every page before it is answered and proved", () => {
  for (let done = 0; done <= ORDER.length; done++) {
    const answers = Object.fromEntries(ORDER.slice(0, done).map((id) => [id, RIGHT[id]]));
    const seen = openCase(files, answers);
    assert.equal(seen.pages.length, Math.min(done + 1, ORDER.length));
    assert.equal(seen.pages.filter((page) => page.solved).length, done);
    assert.equal(seen.ending !== null, done === ORDER.length);
    for (const page of seen.pages) assert.equal(page.correction !== null, page.solved);
  }
  assert.equal(openCase(files, { player: RIGHT.player, cord: RIGHT.cord }).pages.length, 1);
  assert.equal(openCase(files, { source: { id: "studio", proof: ["public", "line"] } }).pages.length, 1);
});

test("what is sent never names the answer or the proof of an open page", () => {
  for (let done = 0; done < ORDER.length; done++) {
    const page = openCase(files, Object.fromEntries(ORDER.slice(0, done).map((id) => [id, RIGHT[id]]))).pages.at(-1);
    assert.deepEqual(Object.keys(page).sort(), ["blank", "correction", "evidence", "findings", "id", "original", "question", "solved"]);
    assert.equal(page.blank, false);
    page.findings.forEach((finding) => assert.deepEqual(Object.keys(finding), ["id", "label"]));
  }
});

test("only the right finding with a pair that shows it is accepted, in either order", () => {
  const all = openCase(files, RIGHT);
  all.pages.forEach((page, index) => {
    const items = all.pages.slice(0, index + 1).flatMap((one) => one.evidence.map(({ id }) => id));
    const accepted = [];
    for (const { id } of page.findings) for (const a of items) for (const b of items) {
      const verdict = judge(page.id, id, [a, b]);
      assert.ok(verdict.feedback.length > 20);
      if (verdict.correct) accepted.push([id, a, b]);
    }
    assert.ok(accepted.length >= 2 && accepted.length <= 4, page.id);
    for (const [id, a, b] of accepted) {
      assert.equal(id, RIGHT[page.id].id);
      assert.ok(a !== b && judge(page.id, id, [b, a]).correct);
    }
  });
  assert.equal(judge("source", "nobody", ["studio", "line"]), null);
  assert.equal(judge("nowhere", "studio", ["studio", "line"]), null);
});

test("every piece of evidence can be gone through, and ids are never shared", () => {
  const all = openCase(files, RIGHT);
  const evidence = [...all.pages.flatMap((page) => page.evidence), all.ending.recording];
  const lines = evidence.flatMap((item) => (item.steps ?? []).flatMap((step) => (step.cues ? step.cues.map((cue) => cue.line.id) : [step.line.id])));
  assert.equal(new Set(evidence.map(({ id }) => id)).size, evidence.length);
  assert.equal(new Set(lines).size, lines.length);
  assert.ok(lines.every((id) => id.startsWith("ev-") && !Object.hasOwn(LINES, id)));
  for (const item of evidence) assert.ok(item.rows?.length || item.steps?.length, item.id);
  for (const step of evidence.flatMap((item) => item.steps ?? []).filter((one) => one.sound)) {
    assert.ok(step.cues.every((cue) => cue.at < step.sound.length * 1000));
    assert.ok(step.sound.parts.every((part) => (part.at ?? 0) < step.sound.length));
  }
});

test("the free transmission still needs the speaker off and headphones on", () => {
  assert.equal(routeFor({ channel: 3, speaker: false, headphones: true }).kind, "transmission");
  assert.equal(routeFor({ channel: 3, speaker: true, headphones: true }).kind, "hiss");
  assert.equal(routeFor({ channel: 3, speaker: false, headphones: false }).kind, "none");
});

test("the saved log holds ids only, and survives damage", () => {
  let log = withLine(EMPTY_LOG, "three-2");
  assert.equal(withLine(log, "three-2"), log);
  assert.equal(withLine(log, "ev-st-1"), log);
  log = withAnswer(withHeard(log, "studio"), "source", "studio", ["studio", "line"]);
  assert.deepEqual(parseLog(logText(log)), log);
  assert.deepEqual(withoutCase(log), { ...EMPTY_LOG, lines: ["three-2"] });
  for (const raw of [null, "", "{", "[]", "7", '{"version":2}']) assert.deepEqual(parseLog(raw), EMPTY_LOG);
  assert.deepEqual(
    parseLog(JSON.stringify({ version: 1, lines: ["one-1", "one-1", "<b>", 4, "constructor"], heard: "studio", answers: { source: { id: "studio", proof: ["line"] }, cord: null } })),
    { ...EMPTY_LOG, lines: ["one-1"] },
  );
});

test("the investigation's words stay on the server", () => {
  const folder = "src/components/sparetime/signalroom/";
  const client = [...readdirSync(new URL(`../${folder}`, import.meta.url)).map((name) => folder + name), "src/lib/signal-log.js", "src/lib/signal-sounds.js", "src/lib/signal-draw.js", "src/hooks/useSignalDesk.js"].map(read).join("\n");
  assert.ok(!client.includes("investigation-case") && !client.includes("investigation.server"));
  assert.ok(!client.includes("THE CORD WAS MINE") && !client.includes("Street line"));
});

test("the desk draws inside its picture in the fixed artwork palette", () => {
  const palette = { ink: "#1", soft: "#2", faint: "#3", paper: "#4", surface: "#5" };
  const colors = new Set();
  const ctx = {
    fillRect: (x, y, w, h) => {
      assert.ok([x, y, w, h].every(Number.isInteger));
      assert.ok(x >= 0 && y >= 0 && x + w <= CANVAS.width && y + h <= CANVAS.height, `${x},${y},${w},${h}`);
      colors.add(ctx.fillStyle);
    },
  };
  for (const on of [true, false]) for (let frame = 0; frame < 40; frame += 3) {
    drawDesk(ctx, palette, { channel: 3, speaker: on, headphones: !on, playing: true, sounding: true, piano: on, ringing: on, cords: on, turned: on, night: on, entries: 7, minutes: 723 }, frame);
  }
  assert.deepEqual([...colors].sort(), Object.values(palette));
  assert.ok(!read("src/lib/signal-draw.js").includes("getComputedStyle"));
});

test("the three channels fill fifteen minutes on one clock, and nobody is talked over", () => {
  assert.equal(clockTime(0), "11:57");
  assert.equal(clockTime(LENGTH), "12:12");
  assert.equal(clockTime(secondsAt("12:03:07"), true), "12:03:07");
  const ids = Object.values(CUES).flat().map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(parseLog(JSON.stringify({ version: 1, lines: ids })).lines.length, ids.length);
  for (const cues of Object.values(CUES)) cues.forEach((cue, index) => {
    const talking = Math.max(0, ...cue.sounds.filter(({ kind }) => kind === "voice" || kind === "clip").map(({ dur }) => dur));
    assert.ok(cue.at + talking <= (cues[index + 1]?.at ?? LENGTH), cue.id);
  });
});

test("the public program is silent for the eleven minutes, and picks up its own sentence", () => {
  const [gone, back] = [secondsAt("12:00:00"), secondsAt("12:11:00")];
  assert.ok(CUES[1].filter(({ at }) => at >= gone && at < back).every(({ who }) => who === null));
  assert.match(LINES["one-1"].text, /Barley is up two\.\.\.$/);
  assert.match(LINES["one-back"].text, /^\.\.\.and a half\./);
  assert.equal(LINES["one-back"].at, back);
});

test("a moment shared by the building falls at the same second on every channel", () => {
  const door = secondsAt("12:06:20");
  for (const cues of Object.values(CUES)) assert.ok(cues.some(({ at }) => at === door));
  assert.equal(PIANO[0][1], door);
});

test("everything a channel plays is in order and inside the tape", () => {
  for (const settings of [{ channel: 1, speaker: true }, { channel: 2, speaker: true }, { channel: 3, headphones: true }, { channel: 3, speaker: true }]) {
    const items = schedule(routeFor(settings), LENGTH);
    assert.ok(items.length > 0 && items.every((item, i) => item.at >= (items[i - 1]?.at ?? 0) && item.at + item.dur <= LENGTH + 2));
  }
});

test("the tape keeps its place and the furthest it has been", () => {
  const far = withPlace(EMPTY_LOG, 300.7);
  assert.deepEqual([far.at, far.reach], [300, 300]);
  const wound = withPlace(far, 40);
  assert.deepEqual([wound.at, wound.reach], [40, 300]);
  assert.equal(withPlace(wound, 40.2), wound);
  assert.equal(parseLog(JSON.stringify({ version: 1, at: 1e9, reach: "far" })).at, LENGTH);
});

test("the free channels never give away the investigation", () => {
  const free = Object.values(CUES).flat().map(({ text }) => text).join(" ");
  for (const word of [/\bcord\b/i, /\bpatch/i, /pianist/i, /cancel/i, /locked/i, /house line/i, /corridor/i, /one key/i, /tuner/i]) assert.ok(!word.test(free), String(word));
});
