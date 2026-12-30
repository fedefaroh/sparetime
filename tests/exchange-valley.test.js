import assert from "node:assert/strict";
import { test } from "node:test";
import { spreadOf, worthAt } from "../src/lib/exchange-account.js";
import { planHall } from "../src/lib/exchange-hall.js";
import { THINGS, drawBell, drawBook, drawClerk, drawCoins, drawDay, drawMarket, drawPaper, planMarket } from "../src/lib/exchange-valley.js";

const SIZES = [[1920, 1080], [1280, 800], [1024, 768], [940, 560], [844, 390], [768, 1024], [480, 330], [391, 806], [360, 720], [320, 568]];

test("valley: its room has a place for everything at every size, and nothing on the counter lies on anything else", () => {
  const apart = (one, two) => one.x + one.w <= two.x || two.x + two.w <= one.x || one.y + one.h <= two.y || two.y + two.h <= one.y;
  for (const [w, h] of SIZES) for (const reading of [false, true]) {
    const hall = planHall(w, h, "sheet"), plan = planMarket(hall.area.w, hall.area.h, reading), here = `${w}x${h} ${reading}`;
    assert.deepEqual(plan.cells.map(({ id }) => id), THINGS);
    const parts = [plan.board, ...plan.cells];
    parts.forEach((one, i) => {
      assert.ok(one.x >= 0 && one.y >= 0 && one.x + one.w <= plan.w && one.y + one.h <= plan.h, `${here} ${i}`);
      parts.slice(i + 1).forEach((two) => assert.ok(apart(one, two), `${here} ${i}`));
    });
    for (const cell of plan.cells) assert.ok(cell.w * hall.scale >= 44 && cell.h * hall.scale >= 44 && cell.foot - plan.thing >= cell.y - 3, `${here} ${cell.id}`);
    assert.ok(plan.chalk.h * hall.scale >= 150, `${here} ${plan.chalk.h}`);
    if (plan.window) assert.ok(apart(plan.window, plan.board), here);
  }
});

test("valley: everything in it can be drawn, and the day and the bell are what they say", () => {
  for (const part of ["morning", "day", "evening", "night"]) for (const [w, h] of [[446, 279], [187, 325], [414, 125]]) assert.equal(drawMarket(planMarket(w, h), part).pixels.length, w * h);
  for (const size of [28, 30, 36]) {
    for (const piece of [drawPaper(size), drawBook(size), drawBell(size)]) assert.ok(piece.height === size && piece.pixels.some((gray) => gray > 200));
    for (const [one, two] of [[3, 4], [12, 13], [120, 121], [1204, 1205]]) assert.notDeepEqual(drawDay(size, one).pixels, drawDay(size, two).pixels, `${size} ${one}`);
    assert.notDeepEqual(drawBell(size, 0).pixels, drawBell(size, 0.9).pixels);
  }
  assert.notDeepEqual(drawClerk().pixels, drawClerk({ blink: true }).pixels);
  assert.equal(drawCoins(9).height, 9);
});

test("account: where the money is adds up to all of it, and an untouched account was always worth what it began with", () => {
  const now = Date.UTC(2026, 11, 30, 16), account = { version: 1, began: 10000, opened: now - 86400000, settled: now, looked: now, past: 0, trades: [{ id: "a", of: "gold", side: "buy", put: 2500, at: 1000, stop: null, target: null, asked: now - 1000, start: null, end: null, size: 0 }] };
  const parts = spreadOf(account, now);
  assert.deepEqual(parts.map(({ name, much, part }) => [name, much, part]), [["Free", 7500, 0.75], ["Waiting orders", 2500, 0.25]]);
  assert.equal(worthAt({ ...account, trades: [] }, now - 3600000), 10000);
});
