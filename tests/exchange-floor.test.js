import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { LOOKS, TOOLS, drawChart, drawingAt, fit, frameLength, indexOf, leftOf, lineAt, marks, timeAt, workOut } from "../src/lib/exchange-chart.js";
import { BOARDS, FRESH_FLOOR, cleanFloor } from "../src/lib/exchange-floor-saved.js";
import { drawClock, drawHall, planHall } from "../src/lib/exchange-hall.js";
import { INSTRUMENTS, MARKETS, SESSIONS, hoursOn, inSession, instrumentById, isTradingDay, lastDay, marketById, statusOf, tradedOn } from "../src/lib/exchange-markets.js";
import { FRAMES, barsOf, priced, quoteOf } from "../src/lib/exchange-prices.js";
import { STUDIES, bands, ema, macd, rsi, vwap } from "../src/lib/exchange-studies.js";

const at = (text) => Date.parse(text);
const NOON = at("2026-12-29T16:07:23Z"); // a Tuesday; London and New York are both open

test("floor: every market has something to trade, and no two are written the same", () => {
  for (const { id } of MARKETS) assert.ok(tradedOn(id).length >= 2, id);
  for (const key of ["id", "symbol", "name"]) assert.equal(new Set(INSTRUMENTS.map((one) => one[key])).size, INSTRUMENTS.length, key);
});

test("floor: markets keep their own hours, lunches, weekends, holidays and clock changes", () => {
  const [tokyo, york, world, coins] = ["tokyo", "new-york", "world", "always"].map(marketById);
  assert.deepEqual(statusOf(tokyo, at("2026-12-29T03:00:00Z")), { open: false, until: at("2026-12-29T03:30:00Z"), lunch: true });
  assert.deepEqual(statusOf(york, NOON), { open: true, until: at("2026-12-29T21:00:00Z") });
  assert.equal(hoursOn(york, at("2026-07-01") / 86400000)[0][0], at("2026-07-01T13:30:00Z"), "an hour earlier in summer");
  assert.equal(statusOf(york, at("2026-12-26T15:00:00Z")).until, at("2026-12-28T14:30:00Z"), "a Saturday");
  assert.equal(statusOf(york, at("2026-12-25T15:00:00Z")).open, false, "Christmas");
  assert.equal(statusOf(world, at("2026-12-27T21:59:00Z")).until, at("2026-12-27T22:00:00Z"), "currencies begin on Sunday evening in New York");
  assert.equal(statusOf(coins, at("2026-12-25T15:00:00Z")).open, true);
  for (const market of MARKETS) { const day = lastDay(market, NOON); assert.ok(isTradingDay(market, day) && hoursOn(market, day)[0][0] <= NOON, market.id); }
  assert.deepEqual(SESSIONS.map((session) => inSession(session, at("2026-12-29T14:00:00Z"))), [false, true, true]);
});

test("floor: every time frame is the same market: longer bars are exactly the shorter ones inside them", () => {
  for (const id of ["eur-usd", "tokyo-index", "harrow-steel", "nightcoin"]) {
    const minutes = barsOf(id, "1m", NOON, 4000);
    for (const frame of ["5m", "15m", "30m", "1h", "4h"]) {
      const bars = barsOf(id, frame, NOON, 60).filter(({ t }) => t >= minutes[0].t).slice(-12);
      bars.forEach((bar, i) => {
        const inside = minutes.filter(({ t }) => t >= bar.t && t < (bars[i + 1]?.t ?? Infinity));
        assert.deepEqual([bar.o, bar.h, bar.l, bar.c], [inside[0].o, Math.max(...inside.map(({ h }) => h)), Math.min(...inside.map(({ l }) => l)), inside.at(-1).c], `${id} ${frame}`);
      });
    }
    const last = FRAMES.map(({ id: frame }) => barsOf(id, frame, NOON, 30).at(-1).c);
    assert.equal(new Set([...last, quoteOf(id, NOON).price]).size, 1, id);
  }
});

test("floor: what has happened stays happened, and a minute ends where it was going", () => {
  const before = barsOf("gold", "1m", NOON, 200), after = barsOf("gold", "1m", NOON + 600000, 200);
  for (const bar of before.slice(-60, -1)) assert.deepEqual(after.find(({ t }) => t === bar.t), bar);
  const start = Math.floor(NOON / 60000) * 60000, whole = barsOf("gold", "1m", start + 60000, 5).find(({ t }) => t === start);
  let was = null;
  for (let s = 0; s < 60; s += 1) {
    const bar = barsOf("gold", "1m", start + s * 1000, 5).at(-1);
    assert.ok(bar.t === start && bar.h <= whole.h && bar.l >= whole.l && bar.c <= bar.h && bar.c >= bar.l, `second ${s}`);
    if (was) assert.ok(bar.h >= was.h && bar.l <= was.l, "a high never comes down again");
    was = bar;
  }
  assert.deepEqual([was.o, was.h, was.l, was.c], [whole.o, whole.h, whole.l, whole.c]);
});

test("floor: bars are whole and in order, prices stay sensible for years, and a closed market is still", () => {
  for (const { id, base } of INSTRUMENTS) {
    const months = barsOf(id, "M", NOON, 200);
    assert.ok(months.length > 100, id);
    for (const [i, { o, h, l, c, t }] of months.entries()) assert.ok(l > base / 12 && h < base * 6 && l <= Math.min(o, c) && h >= Math.max(o, c) && (!i || t > months[i - 1].t), `${id} ${i}`);
    assert.match(priced(instrumentById(id), quoteOf(id, NOON).price), /^[\d,]+\.\d+$/);
  }
  const night = at("2026-12-29T23:00:00Z");
  assert.deepEqual(quoteOf("harrow-steel", night), quoteOf("harrow-steel", night + 3600000));
  assert.notDeepEqual(quoteOf("ember", night), quoteOf("ember", night + 3600000));
});

test("floor: the studies are the ones people know", () => {
  assert.deepEqual(ema([1, 2, 3, 4], 3), [null, null, 2, 3]);
  const flat = bands(Array(25).fill(7));
  assert.deepEqual([flat.upper[24], flat.middle[24], flat.lower[24], flat.upper[18]], [7, 7, 7, null]);
  assert.equal(rsi(Array.from({ length: 20 }, (_, i) => i))[19], 100);
  assert.equal(rsi(Array(20).fill(3))[19], 50);
  assert.equal(vwap([{ h: 3, l: 1, c: 2, v: 1 }, { h: 6, l: 4, c: 5, v: 2 }], () => false)[1], 4);
  const { line, signal, gap } = macd(Array.from({ length: 60 }, (_, i) => 100 + i));
  assert.ok(line[24] === null && line[25] > 0 && signal[32] === null && signal[33] > 0 && Math.abs(gap[59]) < 0.5);
});

const pen = () => { const said = []; const ctx = new Proxy({ measureText: (text) => ({ width: text.length * 7 }), fillText: (text, x, y) => said.push([text, x, y]) }, { get: (target, key) => target[key] ?? (() => {}), set: () => true }); return { ctx, said }; };
const chartOf = (frame, more = {}) => { const bars = barsOf("gold", frame, NOON, 300), studies = STUDIES.map(({ id }) => id); return { bars, frame, look: "candles", studies, worked: workOut(bars, studies, frame), view: { right: bars.length + 5, wide: 9, scale: null }, places: 2, drawings: [], chosen: null, draft: null, cross: { x: 200, y: 100 }, open: true, now: NOON, ratio: 2, ...more }; };

test("floor: the chart draws in every look, on every time frame and size, with everything on it", () => {
  const point = (bars, i) => ({ t: bars[i].t, p: bars[i].c });
  for (const { id: frame } of FRAMES) for (const [look] of LOOKS) for (const [w, h] of [[888, 440], [300, 190]]) {
    const chart = chartOf(frame, { look });
    chart.drawings = TOOLS.filter(({ id }) => id !== "measure").map(({ id, points }) => ({ id, kind: id, a: point(chart.bars, chart.bars.length - 40), ...(points === 2 ? { b: point(chart.bars, chart.bars.length - 20) } : {}) }));
    chart.draft = { kind: "measure", a: point(chart.bars, chart.bars.length - 50), b: point(chart.bars, chart.bars.length - 10) };
    const { ctx, said } = pen(), { at: places, range } = drawChart(ctx, w, h, chart);
    assert.ok(places.main.h > 40 && range.high > range.low, `${frame} ${w}`);
    assert.ok(said.some(([text]) => text === priced(instrumentById("gold"), chart.bars.at(-1).c)), "the price now is on it");
  }
});

test("floor: your trades are drawn where they were dealt, kept in sight, and can be taken hold of", () => {
  const { bars, ...rest } = chartOf("15m", { studies: [], cross: null }), { c } = bars.at(-1), near = bars.slice(-60), span = Math.max(...near.map(({ h }) => h)) - Math.min(...near.map(({ l }) => l));
  const lines = [{ id: "a", part: "entry", p: c, text: "Bought" }, { id: "a", part: "stop", p: c - span * 1.1, text: "Stop", moves: true }, { id: "a", part: "target", p: c * 3, text: "Target", moves: true }];
  const chart = { ...rest, bars, lines, deals: [{ side: "buy", a: { t: bars.at(-30).t, p: bars.at(-30).c }, b: { t: bars.at(-5).t, p: bars.at(-5).c } }, { side: "sell", a: { t: bars.at(-3).t, p: c } }] };
  const { ctx, said } = pen(), drawn = drawChart(ctx, 888, 440, chart), y = (p) => ((drawn.range.high - p) / (drawn.range.high - drawn.range.low)) * drawn.at.main.h;
  assert.ok(drawn.range.low < lines[1].p && drawn.range.high < c * 2, "a stop that's near is kept in sight; a target far off doesn't squash the bars");
  assert.ok(said.some(([text]) => text === "Stop") && !said.some(([text]) => text === "Target"));
  assert.equal(lineAt(chart, drawn, 300, y(lines[1].p) + 3), lines[1]);
  assert.equal(lineAt(chart, drawn, 300, y(lines[1].p) - 40), null);
});

test("floor: drawings are found where they were put, on any time frame", () => {
  const scene = { ...chartOf("15m"), studies: [], cross: null }, a = { t: scene.bars[270].t, p: scene.bars[270].h }, b = { t: scene.bars[290].t, p: scene.bars[290].l };
  scene.drawings = [{ id: "line", kind: "trend", a, b }];
  const drawn = drawChart(pen().ctx, 888, 440, scene), x = (i) => drawn.at.main.w - (scene.view.right - i) * scene.view.wide, y = (p) => ((drawn.range.high - p) / (drawn.range.high - drawn.range.low)) * drawn.at.main.h;
  assert.equal(drawingAt(scene, drawn, x(270), y(a.p)).part, "a");
  assert.equal(drawingAt(scene, drawn, (x(270) + x(290)) / 2, (y(a.p) + y(b.p)) / 2).part, "whole");
  assert.equal(drawingAt(scene, drawn, x(270), y(b.p)), null);
  for (const { id: frame } of FRAMES) { const bars = barsOf("gold", frame, NOON, 300), long = frameLength(frame); for (const i of [0, 40, 299 % bars.length, bars.length + 6]) assert.ok(Math.abs(indexOf(bars, timeAt(bars, i, long), long) - i) < 0.01, `${frame} ${i}`); }
});

test("floor: rulings are round numbers, and the countdown is the bar's own", () => {
  assert.deepEqual(marks(2, 11, 300, 60), [2, 4, 6, 8, 10]);
  assert.equal(leftOf({ t: 0 }, "15m", 14 * 60000), "1:00");
  assert.equal(leftOf({ t: 0 }, "4h", 0), "4:00:00");
  const bars = barsOf("gold", "1h", NOON, 100), range = fit(bars, { right: 99, wide: 10, scale: null }, { w: 500 });
  assert.ok(bars.slice(60, 100).every(({ h, l }) => h < range.high && l > range.low));
});

test("floor: what's kept comes back, and nothing damaged gets in", () => {
  const a = { t: 5, p: 2 }, b = { t: 9, p: 3 };
  const good = { version: 1, shown: "gold", frame: "4h", look: "area", studies: [], watching: ["ember"], board: "trades", drawings: { gold: [{ id: "x", kind: "box", a, b }, { id: "y", kind: "level", a }] } };
  assert.deepEqual(cleanFloor(JSON.parse(JSON.stringify(good))), good);
  for (const bad of [null, 4, "x", {}, { version: 2 }]) assert.deepEqual(cleanFloor(bad), FRESH_FLOOR);
  assert.deepEqual(cleanFloor({ version: 1, shown: "x", frame: "7m", look: 1, studies: ["ema", "?", "ema"], watching: ["?"], drawings: { gold: [{ kind: "box", id: "x", a }, 4], "?": [] } }), { ...FRESH_FLOOR, studies: ["ema"] });
});

test("floor: the hall has room for everything at every size, and nothing lies on anything else", () => {
  const apart = (one, two) => one.x + one.w <= two.x || two.x + two.w <= one.x || one.y + one.h <= two.y || two.y + two.h <= one.y;
  for (const [w, h] of [[1920, 1080], [1280, 800], [1024, 768], [940, 560], [844, 390], [768, 1024], [480, 330], [391, 806], [320, 568]]) for (const view of ["board", "chart", "sheet", "slip"]) {
    const plan = planHall(w, h, view), here = `${w}x${h} ${view}`, { bench, board, clocks } = plan;
    if (plan.wide && view === "board") continue;
    const { slip } = plan, parts = [...[plan.rail, plan.tabs].filter(Boolean), ...(slip ? [slip, ...(plan.wide ? [] : bench ? [bench.screen] : [])] : []), ...clocks, ...(board ? [board] : []), ...(view === "chart" ? [bench.screen, bench.keys, ...(bench.times ? [bench.times] : [])] : []), ...(view === "sheet" ? [plan.area] : [])];
    parts.forEach((one, i) => {
      assert.ok(one.x >= 0 && one.y >= plan.top && one.x + one.w <= plan.w && one.y + one.h <= plan.h, `${here} ${i}`);
      parts.slice(i + 1).forEach((two) => assert.ok(apart(one, two), `${here}: ${i}`));
    });
    if (view === "chart") assert.ok(bench.screen.h * plan.scale >= 150 && bench.keys.h * plan.scale >= 44, here);
    if (slip) assert.ok(slip.h * plan.scale >= 200 && (!bench || bench.screen.h * plan.scale >= 120), here);
    if (board) assert.ok(board.h * plan.scale >= 180, here);
  }
  for (const part of ["morning", "day", "evening", "night"]) assert.equal(drawHall(planHall(320, 568, "board"), part).width, 160);
  assert.notDeepEqual(drawClock(15, 600, true).pixels, drawClock(15, 600, false).pixels);
  assert.notDeepEqual(drawClock(15, 600, true).pixels, drawClock(15, 610, true).pixels);
});

test("floor: whatever's watched can be found again, from the world's markets and the valley's", () => {
  const read = (name) => readFileSync(new URL(`../src/components/sparetime/${name}`, import.meta.url), "utf8"), board = read("exchange/Quotes.jsx"), program = read("programs/ExchangeProgram.jsx");
  assert.match(board, /all\(first\.valley, valley\.watchlist\)/, "the valley's companies are on the watch list too");
  assert.match(board, /World key=\{id\}/); assert.match(board, /Local key=\{id\}/);
  assert.match(program, /onWatchLocal=/);
  assert.deepEqual(BOARDS.map(([id]) => id), ["watching", "markets", "trades"]);
  assert.equal(cleanFloor({ ...FRESH_FLOOR, board: "?" }).board, null);
});

test("floor: a room is written in dark ink, so its boxes stay pale when Sparetime is dark", () => {
  const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
  assert.match(css, /\.st-own-room,\n\s+:root,\n\s+\.st-appearance-light \{/);
  assert.match(css, /\.st-own-room \.st-button-primary \{ background: #f4f4f4; color: #0f0f0f; \}/);
});
