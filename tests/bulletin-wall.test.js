import test from "node:test";
import assert from "node:assert/strict";
import { FACTS, FACTS_KEPT, HOLDS, PAPERS, cleanPicture, drawnPicture, pageOf, readDetails } from "../src/lib/bulletin.js";
import { AROUND, HOLD_IDS, drawDesk, drawHold, drawLining, drawPad, drawPocketFront, drawSheet, seedOf } from "../src/lib/bulletin-paper.js";
import { PORTRAITS, PORTRAIT_IDS } from "../src/lib/bulletin-portraits.js";
import { RESIDENTS, residentProfile } from "../src/lib/bulletin-residents.js";
import { FRAME, FRAMES, KEEPSAKES, LIGHTS, PLATES, SHELF_ROOM, THING_IDS, drawFrame, drawKeepsake, drawLights, drawPlate, drawShelf } from "../src/lib/bulletin-wall.js";

const look = (piece) => piece.pixels.join();
const allDiffer = (pieces, name) => assert.equal(new Set(pieces.map(look)).size, pieces.length, name);

test("wall: everything that can be chosen is drawn, and nothing looks like anything else", () => {
  assert.deepEqual(KEEPSAKES.map(({ id }) => id), THING_IDS.filter((id) => id !== "radio"));
  assert.deepEqual(HOLDS.map(({ id }) => id), HOLD_IDS);
  allDiffer(FRAMES.map(({ id }) => drawFrame(id, false)), "frames");
  allDiffer(PLATES.map(({ id }) => drawPlate(120, 34, id)), "plates");
  allDiffer(LIGHTS.filter(({ id }) => id !== "lamp").map(({ id }) => drawLights(200, id, "night")), "lights");
  allDiffer(THING_IDS.map(drawKeepsake), "things");
  allDiffer(HOLD_IDS.map(drawHold), "holds");
  allDiffer(PAPERS.map(({ id }) => drawPad(id)), "pads");
  allDiffer(PORTRAIT_IDS.map((id) => PORTRAITS[id]()), "pictures");
  for (const { id } of FRAMES) { const piece = drawFrame(id, true); assert.equal(piece.pixels[(FRAME.top + 32) * piece.width + FRAME.side + 32], 0, `${id} is open in the middle`); }
  assert.notEqual(look(drawFrame("oak", true)), look(drawFrame("oak", false)));
});

test("wall: a paper is always the paper it was, ruled where its words go, and shows its answers", () => {
  const one = (more) => drawSheet(130, 110, { seed: seedOf("r-oda-1"), ...more });
  assert.equal(look(one()), look(one()));
  assert.notEqual(look(one()), look(drawSheet(130, 110, { seed: seedOf("r-oda-2") })));
  allDiffer([one(), one({ answers: 1 }), one({ answers: 2 }), one({ fresh: true }), one({ loose: true }), one({ part: "night" })], "each says something");
  assert.ok(one().pixels.slice(-AROUND.right).every((gray) => gray < 2), "its corner is clear");
  for (const [w, h] of [[8, 8], [40, 30], [400, 900]]) for (const { id } of PAPERS) assert.equal(drawSheet(w, h, { paper: id }).width, w);
  for (const part of ["morning", "day", "evening", "night"]) for (const piece of [drawPocketFront(170, 90, part), drawLining(part), drawDesk(170, 200, part), drawShelf(170, ["cat", "gone"], part, 60)]) assert.ok(piece.pixels.some((gray) => gray > 60));
});

test("wall: a page keeps only what Bulletin knows, and one from before has the first of each", () => {
  assert.deepEqual(pageOf({}), { frame: "oak", plate: "brass", light: "none", hold: "tack", keeps: ["books", "mug"], facts: [] });
  const kept = readDetails({ name: "Ada", picture: "bear", frame: "porthole", plate: "x", light: "string", hold: "clip", keeps: ["cat", "cat", "<b>", "globe", "mug", "car", "ball", "house"], facts: [{ about: "reading", text: "  Slowly\n\n on  purpose " }, { about: "salary", text: "no" }, { about: "never", text: "" }, { about: "reading", text: "twice" }] });
  assert.deepEqual([kept.frame, kept.plate, kept.light, kept.hold, kept.keeps], ["porthole", "brass", "string", "clip", "cat,globe,mug,car,ball"]);
  assert.deepEqual(pageOf(kept).facts, [{ about: "reading", text: "Slowly on purpose" }]);
  assert.equal(pageOf(kept).keeps.length, SHELF_ROOM);
  assert.deepEqual(pageOf({ keeps: "", facts: "not json" }), { ...pageOf({}), keeps: [] });
  assert.ok(FACTS.length > FACTS_KEPT);
});

test("wall: a drawing of your own can be your picture, and nothing else can", () => {
  const mine = `drawing:${"0f".repeat(128)}`;
  assert.equal(cleanPicture(mine), mine);
  assert.equal(drawnPicture(mine), "0f".repeat(128));
  for (const wrong of [`drawing:${"0".repeat(256)}`, "drawing:0f", `${mine}0`, "https://example.com/a.png", null, 4]) assert.equal(cleanPicture(wrong), "radio");
});

test("wall: every resident has a wall of their own, made of things anyone can choose", () => {
  for (const { handle, frame, plate, light, hold, keeps, facts } of RESIDENTS) {
    const page = { frame, plate, light, hold, keeps, facts };
    assert.deepEqual(pageOf(page), page, handle);
    assert.deepEqual(pageOf(residentProfile(handle, 0)), page, handle);
    assert.ok(!("hours" in residentProfile(handle, 0)));
  }
});
