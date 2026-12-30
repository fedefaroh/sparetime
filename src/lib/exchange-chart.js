// The chart on the screen: where every bar and price goes, and drawing them. The picture is worked out from `view`: `right`
// is the bar at the right edge (it may be past the last one), `wide` how many pixels a bar takes, and `scale` a range of
// prices set by hand, or null to fit what's showing. Drawings are kept by time and price, so they stay put on any time frame. No React.
import { SESSIONS, inSession } from "./exchange-markets.js";
import { FRAMES } from "./exchange-prices.js";
import { bands, ema, macd, rsi, vwap } from "./exchange-studies.js";

export const LOOKS = Object.freeze([["candles", "Candles"], ["bars", "Bars"], ["line", "Line"], ["area", "Area"]]);
export const TOOLS = Object.freeze([
  { id: "level", name: "Level", says: "A level: one price, all the way across", points: 1 },
  { id: "trend", name: "Trend", says: "A trend line, from one point to another", points: 2 },
  { id: "box", name: "Box", says: "A box around a stretch of prices", points: 2 },
  { id: "fib", name: "Fib", says: "Fibonacci levels between a high and a low", points: 2 },
  { id: "measure", name: "Measure", says: "Measure how far, and how long", points: 2 },
]);
export const NARROWEST = 1.5;
export const WIDEST = 60;
export const START = { wide: 9, room: 8 }; // pixels for a bar, and empty bars left on the right
const INK = { back: "#171717", grid: "#262626", soft: "#a3a3a3", text: "#d6d6d6", bright: "#f7f7f7", up: "#f2f2f2", down: "#6b6b6b", edge: "#8d8d8d", rule: "#3d3d3d" };
const FIBS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const FACE = '"Atkinson Hyperlegible Next", "Segoe UI", "Helvetica Neue", Arial, sans-serif';

const DAY = 86400000;
export const frameLength = (id) => { const { minutes } = FRAMES.find((frame) => frame.id === id); return minutes ? minutes * 60000 : { D: 1.4, W: 7, M: 30.44 }[id] * DAY; };

/** Where the parts of the screen are. */
export function layout(w, h, studies, intraday, letters = 7) {
  const small = w < 520, axis = Math.max(small ? 60 : 74, Math.round(letters * (small ? 7.1 : 7.7)) + 16), foot = 24, lanes = intraday && h >= 230 && studies.includes("sessions") ? 3 * 12 + 6 : 0;
  const under = ["rsi", "macd"].filter((id) => studies.includes(id)), room = h - foot - lanes;
  const each = under.length ? Math.round(Math.min(120, (room - 70) / under.length, Math.max(46, (room * 0.42) / under.length))) : 0;
  let y = room - each * under.length;
  const main = { x: 0, y: 0, w: w - axis, h: y }, panes = under.map((id) => { const pane = { id, x: 0, y, w: w - axis, h: each }; y += each; return pane; });
  return { w, h, small, axis, main, panes, lanes: { x: 0, y: room, w: w - axis, h: lanes }, foot: { x: 0, y: h - foot, w: w - axis, h: foot } };
}
const xOf = (view, at, i) => at.w - (view.right - i) * view.wide;
export const barAt = (view, at, x) => Math.round(view.right - (at.w - x) / view.wide);

/** The bars showing, and the range of prices that fits them. */
export function fit(bars, view, at, extra = [], also = []) {
  const from = Math.max(0, Math.floor(view.right - at.w / view.wide) - 1), to = Math.min(bars.length - 1, Math.ceil(view.right) + 1);
  if (view.scale ?? view.held) return { from, to, ...(view.scale ?? view.held) }; // held while a line is dragged, so the prices don't slide under it
  let [low, high] = [Infinity, -Infinity];
  for (let i = from; i <= to; i += 1) { low = Math.min(low, bars[i].l); high = Math.max(high, bars[i].h); }
  for (const list of extra) for (let i = from; i <= to; i += 1) if (list[i] !== null && list[i] !== undefined) { low = Math.min(low, list[i]); high = Math.max(high, list[i]); }
  if (!(high >= low)) [low, high] = [bars.at(-1).l, bars.at(-1).h];
  // A trade's lines are kept in sight, unless that would squash the bars flat.
  const [bottom, top] = [low, high], much = (high - low || high * 0.001) * 1.3;
  for (const p of also) if (p > bottom - much && p < top + much) { low = Math.min(low, p); high = Math.max(high, p); }
  const by = (high - low || high * 0.001) * 0.09;
  return { from, to, low: low - by, high: high + by };
}
export const yOf = (range, pane, price) => pane.y + ((range.high - price) / (range.high - range.low)) * pane.h;
export const priceAt = (range, pane, y) => range.high - ((y - pane.y) / pane.h) * (range.high - range.low);

/** Round numbers to rule the screen at, about `every` pixels apart. */
export function marks(low, high, tall, every = 56) {
  const rough = ((high - low) * every) / tall, ten = 10 ** Math.floor(Math.log10(rough)), step = [1, 2, 2.5, 5, 10].map((n) => n * ten).find((n) => n >= rough);
  const out = [];
  for (let n = Math.ceil(low / step); n * step <= high; n += 1) out.push(n * step);
  return out;
}

/** Which bar a moment is in, as a number that may fall between bars or past the last. */
export function indexOf(bars, time, length) {
  const last = bars.length - 1;
  if (time >= bars[last].t) return last + (time - bars[last].t) / length;
  if (time <= bars[0].t) return (time - bars[0].t) / length;
  let [low, high] = [0, last];
  while (high - low > 1) { const mid = (low + high) >> 1; if (bars[mid].t <= time) low = mid; else high = mid; }
  return low + Math.min(0.999, (time - bars[low].t) / length);
}
export const timeAt = (bars, i, length) => (i < 0 ? bars[0].t + i * length : i >= bars.length ? bars.at(-1).t + (i - bars.length + 1) * length : bars[Math.round(i)].t);

const isDaily = (frame) => frame === "D" || frame === "W" || frame === "M";
const words = (options) => { const made = new Intl.DateTimeFormat("en-US", options); return (time) => made.format(time); };
const SAY = { time: words({ hour: "numeric", minute: "2-digit" }), day: words({ month: "short", day: "numeric" }), full: words({ weekday: "short", month: "short", day: "numeric" }), date: words({ month: "short", day: "numeric", timeZone: "UTC" }), whole: words({ weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }), month: words({ month: "short", year: "numeric", timeZone: "UTC" }), short: words({ month: "short", timeZone: "UTC" }), year: words({ year: "numeric", timeZone: "UTC" }) };
/** When a bar began, in full. Times are the reader's own. */
export const whenIs = (time, frame) => (frame === "M" ? SAY.month(time) : isDaily(frame) ? SAY.whole(time) : `${SAY.full(time)}, ${SAY.time(time)}`);
/** What to write under a bar: something larger wherever a day, month or year begins. */
function under(time, before, frame) {
  if (isDaily(frame)) {
    const [a, b] = [new Date(time), new Date(before)];
    if (a.getUTCFullYear() !== b.getUTCFullYear()) return { text: SAY.year(time), large: true };
    return a.getUTCMonth() !== b.getUTCMonth() ? { text: SAY.short(time), large: frame === "D" } : { text: SAY.date(time) };
  }
  return new Date(time).toDateString() !== new Date(before).toDateString() ? { text: SAY.day(time), large: true } : { text: SAY.time(time) };
}

/** Everything worked out from the bars, once for each time they change. */
export function workOut(bars, studies, frame) {
  const closes = bars.map(({ c }) => c), has = (id) => studies.includes(id), out = {};
  if (has("ema")) out.ema = [ema(closes, 20), ema(closes, 50)];
  if (has("bands")) out.bands = bands(closes);
  if (has("vwap") && !isDaily(frame)) out.vwap = vwap(bars, (bar, before) => bar.t - before.t > 4 * 3600000 || (bar.t - before.t > frameLength(frame) * 1.5 && bar.t - before.t > 100 * 60000));
  if (has("rsi")) out.rsi = rsi(closes);
  if (has("macd")) out.macd = macd(closes);
  if (has("sessions") && !isDaily(frame)) out.sessions = SESSIONS.map((session) => bars.map(({ t }) => inSession(session, t)));
  return out;
}

const said = (value, places) => value.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });
const lasting = (ms) => {
  const minutes = Math.round(Math.abs(ms) / 60000), days = Math.floor(minutes / 1440), hours = Math.floor((minutes % 1440) / 60);
  return days ? `${days}d${hours ? ` ${hours}h` : ""}` : hours ? `${hours}h${minutes % 60 ? ` ${minutes % 60}m` : ""}` : `${minutes}m`;
};
/** How long is left of the last bar: "0:42", "12:05", "3:10:00". */
export function leftOf(bar, frame, now) {
  const left = Math.max(0, Math.ceil((bar.t + frameLength(frame) - now) / 1000)), two = (n) => String(n).padStart(2, "0");
  return left >= 3600 ? `${Math.floor(left / 3600)}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}` : `${Math.floor(left / 60)}:${two(left % 60)}`;
}

/**
 * Draws the screen. `chart` is { bars, frame, look, studies, worked, view, places, drawings, chosen, draft, cross, open, now, ratio };
 * `lines` are a trade's prices, { id, part, p, text }, and `deals` where trades began and ended, { side, a, b }.
 * `cross` is { x, y } where the pointer is. Returns { at, range } for reading positions back.
 */
export function drawChart(ctx, w, h, chart) {
  const { bars, frame, look, studies, worked, view, places, drawings, chosen, draft, cross, open, now, ratio, lines = [], deals = [] } = chart;
  const at = layout(w, h, studies, !isDaily(frame), said(bars.at(-1).c, places).length), { main, panes, lanes, foot, axis, small } = at, length = frameLength(frame);
  const range = fit(bars, view, main, worked.bands ? [worked.bands.upper, worked.bands.lower] : [], lines.map(({ p }) => p)), { from, to } = range;
  const X = (i) => xOf(view, main, i), Y = (price) => yOf(range, main, price), text = (size, weight = 500) => { ctx.font = `${weight} ${size}px ${FACE}`; };
  const rule = (x, y, a, b, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  const size = small ? 12 : 13;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  rule(0, 0, w, h, INK.back);
  ctx.lineJoin = "round";
  ctx.textBaseline = "middle";
  const inside = (pane, act) => { ctx.save(); ctx.beginPath(); ctx.rect(pane.x, pane.y, pane.w, pane.h); ctx.clip(); act(); ctx.restore(); };
  const path = (list, color, thick, toY, dash = []) => {
    ctx.beginPath();
    let on = false;
    for (let i = Math.max(0, from - 1); i <= to; i += 1) { if (list[i] === null || list[i] === undefined) { on = false; continue; } if (on) ctx.lineTo(X(i), toY(list[i])); else ctx.moveTo(X(i), toY(list[i])); on = true; }
    ctx.strokeStyle = color; ctx.lineWidth = thick; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
  };

  // The ruling, and what it stands for.
  const levels = marks(range.low, range.high, main.h);
  for (const level of levels) rule(0, Y(level), main.w, 1, INK.grid);
  const gap = small ? 74 : 92, ticks = [];
  let edge = Infinity;
  const candidates = [];
  const every = Math.max(1, Math.ceil(gap / view.wide)), tidy = [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60, 90, 120, 180, 240, 480, 960].find((n) => n >= every) ?? every;
  for (let i = to; i >= from; i -= 1) {
    const said_ = under(bars[i].t, bars[i - 1]?.t ?? bars[i].t, frame);
    if (said_.large || i % tidy === 0) candidates.push({ x: X(i), ...said_ });
  }
  for (const mark of [...candidates.filter(({ large }) => large), ...candidates.filter(({ large }) => !large)]) if (ticks.every(({ x }) => Math.abs(x - mark.x) >= gap * 0.72)) ticks.push(mark);
  for (const { x, large } of ticks) for (const pane of [main, ...panes]) rule(x, pane.y, 1, pane.h, large ? INK.rule : INK.grid);

  // The three sessions, as three lanes along the foot.
  if (worked.sessions && lanes.h) {
    rule(0, lanes.y, main.w, 1, INK.rule);
    inside(lanes, () => {
      text(10, 600);
      worked.sessions.forEach((on, n) => {
        const y = lanes.y + 5 + n * 12;
        for (let i = from; i <= to; i += 1) {
          if (!on[i]) continue;
          let last = i;
          while (last < to && on[last + 1] && bars[last + 1].t - bars[last].t < 5 * 3600000) last += 1;
          const left = X(i) - view.wide / 2, wide = (last - i + 1) * view.wide;
          rule(left + 1, y, Math.max(1, wide - 2), 10, ["#505050", "#808080", "#c2c2c2"][n]);
          const name = SESSIONS[n].name, into = Math.max(left + 5, 4);
          if (left + wide - into > ctx.measureText(name).width + 6) { ctx.fillStyle = n ? "#0f0f0f" : "#f7f7f7"; ctx.textAlign = "left"; ctx.fillText(name, into, y + 5.5); }
          i = last;
        }
      });
    });
  }

  inside(main, () => {
    if (studies.includes("volume")) {
      let most = 1;
      for (let i = from; i <= to; i += 1) most = Math.max(most, bars[i].v);
      for (let i = from; i <= to; i += 1) { const tall = Math.max(1, (bars[i].v / most) * main.h * 0.17); rule(X(i) - Math.max(1, view.wide * 0.7) / 2, main.h - tall, Math.max(1, view.wide * 0.7), tall, bars[i].c >= bars[i].o ? "#4a4a4a" : "#333333"); }
    }
    if (worked.bands) {
      const { upper, lower, middle } = worked.bands;
      ctx.beginPath();
      let first = true;
      for (let i = Math.max(from - 1, 19); i <= to; i += 1) { if (first) ctx.moveTo(X(i), Y(upper[i])); else ctx.lineTo(X(i), Y(upper[i])); first = false; }
      for (let i = to; i >= Math.max(from - 1, 19); i -= 1) ctx.lineTo(X(i), Y(lower[i]));
      ctx.fillStyle = "#ffffff0c"; ctx.fill();
      path(upper, INK.edge, 1, Y); path(lower, INK.edge, 1, Y); path(middle, INK.edge, 1, Y, [2, 3]);
    }
    // The price itself.
    if (look === "line" || look === "area") {
      const closes = bars.map(({ c }) => c);
      if (look === "area" && to >= from) {
        ctx.beginPath(); ctx.moveTo(X(from), main.h);
        for (let i = from; i <= to; i += 1) ctx.lineTo(X(i), Y(closes[i]));
        ctx.lineTo(X(to), main.h); ctx.closePath(); ctx.fillStyle = "#ffffff1c"; ctx.fill();
      }
      path(closes, INK.up, 2, Y);
    } else {
      const body = Math.max(1, Math.floor(view.wide * 0.68)), wick = view.wide > 14 ? 2 : 1;
      for (let i = from; i <= to; i += 1) {
        const { o, h: high, l: low, c } = bars[i], x = Math.round(X(i)), rose = c >= o, color = rose ? INK.up : INK.down, [top, bottom] = [Math.round(Y(Math.max(o, c))), Math.round(Y(Math.min(o, c)))];
        if (look === "bars") {
          const arm = Math.max(1, Math.floor(view.wide * 0.34));
          rule(x, Y(high), wick, Math.max(1, Y(low) - Y(high)), rose ? INK.up : INK.edge);
          rule(x - arm, Y(o), arm, wick, rose ? INK.up : INK.edge); rule(x, Y(c), arm + 1, wick, rose ? INK.up : INK.edge);
          continue;
        }
        const left = x - Math.floor(body / 2);
        rule(x - (wick > 1 ? 1 : 0), Y(high), wick, Math.max(1, Y(low) - Y(high)), rose ? INK.up : INK.edge);
        rule(left, top, body, Math.max(1, bottom - top), color);
        // One that fell is dark with a pale edge, so the two are told apart without any color.
        if (!rose && body > 3 && bottom - top > 2) { rule(left, top, body, bottom - top, INK.edge); rule(left + 1, top + 1, body - 2, bottom - top - 2, "#2b2b2b"); }
      }
    }
    if (worked.ema) { path(worked.ema[0], "#ffffff", 1.5, Y); path(worked.ema[1], "#b5b5b5", 1.5, Y, [6, 3]); }
    if (worked.vwap) path(worked.vwap, "#dcdcdc", 1.5, Y, [1.5, 3]);

    // What's been drawn on it.
    for (const drawing of draft ? [...drawings, { ...draft, id: "draft" }] : drawings) {
      const a = { x: X(indexOf(bars, drawing.a.t, length)), y: Y(drawing.a.p) }, b = drawing.b ? { x: X(indexOf(bars, drawing.b.t, length)), y: Y(drawing.b.p) } : a, on = drawing.id === chosen || drawing.id === "draft";
      ctx.strokeStyle = on ? "#ffffff" : "#cfcfcf"; ctx.lineWidth = on ? 2 : 1.5;
      const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      const [left, right, top, bottom] = [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.y, b.y), Math.max(a.y, b.y)];
      if (drawing.kind === "level") line(0, Math.round(a.y) + 0.5, main.w, Math.round(a.y) + 0.5);
      else if (drawing.kind === "trend") line(a.x, a.y, b.x, b.y);
      else if (drawing.kind === "box") { ctx.fillStyle = "#ffffff14"; ctx.fillRect(left, top, right - left, bottom - top); ctx.strokeRect(left, top, right - left, bottom - top); }
      else if (drawing.kind === "fib") {
        text(11, 600); ctx.textAlign = "left";
        const room = Math.abs(a.y - b.y) > 90; // named only where the names have room
        for (const part of FIBS) { const price = drawing.b.p + (drawing.a.p - drawing.b.p) * part, y = Math.round(Y(price)) + 0.5; line(left, y, right, y); if (!room) continue; const label = `${part}  ${said(price, places)}`; rule(left, y - 14, ctx.measureText(label).width + 6, 13, "#171717d0"); ctx.fillStyle = INK.text; ctx.fillText(label, left + 3, y - 7); }
        ctx.setLineDash([3, 3]); ctx.lineWidth = 1; line(a.x, a.y, b.x, b.y); ctx.setLineDash([]);
      } else if (drawing.kind === "measure") {
        const by = drawing.b.p - drawing.a.p, count = Math.round(indexOf(bars, drawing.b.t, length) - indexOf(bars, drawing.a.t, length)), label = [`${by >= 0 ? "+" : "−"}${said(Math.abs(by), places)}  (${by >= 0 ? "+" : "−"}${Math.abs((by / drawing.a.p) * 100).toFixed(2)}%)`, `${Math.abs(count)} ${Math.abs(count) === 1 ? "bar" : "bars"}, ${lasting(drawing.b.t - drawing.a.t)}`];
        ctx.fillStyle = "#ffffff1f"; ctx.fillRect(left, top, right - left, bottom - top);
        line((a.x + b.x) / 2, a.y, (a.x + b.x) / 2, b.y); line(a.x, (a.y + b.y) / 2, b.x, (a.y + b.y) / 2);
        text(12, 650);
        const wide = Math.max(...label.map((one) => ctx.measureText(one).width)) + 16, lx = Math.max(2, Math.min(main.w - wide - 2, (left + right - wide) / 2)), ly = by >= 0 ? Math.max(2, top - 42) : Math.min(main.h - 40, bottom + 6);
        rule(lx, ly, wide, 36, "#f2f2f2"); ctx.fillStyle = "#0f0f0f"; ctx.textAlign = "center"; label.forEach((one, i) => ctx.fillText(one, lx + wide / 2, ly + 11 + i * 15));
      }
      if (on && drawing.kind !== "measure") for (const point of drawing.kind === "level" ? [{ x: main.w / 2, y: a.y }] : [a, b]) { rule(point.x - 4, point.y - 4, 9, 9, "#ffffff"); rule(point.x - 2, point.y - 2, 5, 5, "#171717"); }
    }
    // Your trades: where each began and ended, and the prices it's waiting for.
    for (const { side, a, b } of deals) {
      const place = ({ t, p }) => [Math.round(X(indexOf(bars, t, length))), Math.round(Y(p))], [ax, ay] = place(a);
      if (b) { const [bx, by] = place(b); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); arrow(ctx, bx, by, side !== "buy"); }
      arrow(ctx, ax, ay, side === "buy");
    }
    let above = -Infinity;
    for (const { part, p, text: label, on } of [...lines].sort((a, b) => b.p - a.p)) {
      const y = Math.round(Y(p));
      if (y < 0 || y > main.h) continue;
      ctx.strokeStyle = on ? "#ffffff" : "#d2d2d2"; ctx.lineWidth = on ? 2 : 1; ctx.setLineDash(part === "entry" ? [] : [7, 4]); ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(main.w, y + 0.5); ctx.stroke(); ctx.setLineDash([]);
      const top = Math.min(main.h - 18, Math.max(above, y - 9, 0));
      above = top + 19;
      text(12, 700); ctx.textAlign = "left";
      const wide = ctx.measureText(label).width + 14;
      rule(0, top, wide, 18, part === "entry" ? "#f2f2f2" : "#474747"); ctx.fillStyle = part === "entry" ? "#0f0f0f" : "#ffffff"; ctx.fillText(label, 7, top + 9.5);
    }
  });

  // Under it: strength, and the gap between averages.
  for (const pane of panes) {
    rule(0, pane.y, w, 1, INK.rule);
    const small_ = (label, y, color = INK.soft) => { text(11, 500); ctx.fillStyle = color; ctx.textAlign = "left"; ctx.fillText(label, main.w + 8, y); };
    if (pane.id === "rsi") {
      const y = (value) => pane.y + 6 + ((100 - value) / 100) * (pane.h - 12);
      rule(0, y(70), main.w, 1, INK.rule); rule(0, y(30), main.w, 1, INK.rule);
      ctx.fillStyle = "#ffffff08"; ctx.fillRect(0, y(70), main.w, y(30) - y(70));
      inside(pane, () => path(worked.rsi, INK.up, 1.5, y));
      small_("70", y(70)); small_("30", y(30));
    } else {
      const { line, signal, gap: gaps } = worked.macd;
      let most = 0;
      for (let i = from; i <= to; i += 1) for (const list of [line, signal, gaps]) most = Math.max(most, Math.abs(list[i] ?? 0));
      const y = (value) => pane.y + pane.h / 2 - (value / (most || 1)) * (pane.h / 2 - 7);
      inside(pane, () => {
        for (let i = from; i <= to; i += 1) if (gaps[i] !== null) { const [p, q] = [y(Math.max(0, gaps[i])), y(Math.min(0, gaps[i]))]; rule(X(i) - Math.max(1, view.wide * 0.6) / 2, p, Math.max(1, view.wide * 0.6), Math.max(1, q - p), gaps[i] >= 0 ? "#8d8d8d" : "#4a4a4a"); }
        path(line, INK.up, 1.5, y); path(signal, "#b5b5b5", 1.5, y, [5, 3]);
      });
      small_("0", y(0));
    }
    const value = pane.id === "rsi" ? worked.rsi : worked.macd.line, i = cross ? Math.max(0, Math.min(bars.length - 1, barAt(view, main, cross.x))) : bars.length - 1;
    text(12, 650); ctx.textAlign = "left"; ctx.fillStyle = INK.text; ctx.fillText(`${pane.id === "rsi" ? "RSI 14" : "MACD 12 26 9"}   ${value[i] === null ? "" : said(value[i], pane.id === "rsi" ? 1 : places)}`, 10, pane.y + 13);
  }

  // The two edges.
  rule(main.w, 0, axis, h, INK.back); rule(main.w, 0, 1, h, INK.rule); rule(0, foot.y, w, foot.h, INK.back); rule(0, foot.y, w, 1, INK.rule);
  for (const pane of panes) { rule(main.w, pane.y, axis, 1, INK.rule); text(11); ctx.fillStyle = INK.soft; ctx.textAlign = "left"; if (pane.id === "rsi") for (const n of [70, 30]) ctx.fillText(String(n), main.w + 8, pane.y + 6 + ((100 - n) / 100) * (pane.h - 12)); else ctx.fillText("0", main.w + 8, pane.y + pane.h / 2); }
  const last = bars.at(-1), lastY = Math.max(9, Math.min(main.h - 9, Y(last.c))), counting = open && !isDaily(frame);
  text(size); ctx.textAlign = "left"; ctx.fillStyle = INK.soft;
  // Levels and trades are named at the edge, moved off the price now and off each other.
  const [over, under_] = [lastY - 10, lastY + (counting ? 24 : 10)], named = [...drawings.filter(({ kind }) => kind === "level").map(({ a }) => a.p), ...lines.map(({ p }) => p)].map((p) => ({ p, y: Y(p) })).filter(({ y }) => y > 0 && y < main.h && Math.abs(y - lastY) > 4);
  let next = over + 9;
  for (const one of named.filter(({ y }) => y < lastY).sort((a, b) => b.y - a.y)) next = one.y = Math.min(one.y, next - 18);
  next = under_ - 9;
  for (const one of named.filter(({ y, p }) => y > lastY && p < last.c).sort((a, b) => a.y - b.y)) next = one.y = Math.max(one.y, next + 18);
  const tags = [...named.map(({ y }) => y), ...(cross && cross.y < main.h ? [cross.y] : [])]; // a number never sits half under one of these
  for (const level of levels) { const y = Y(level); if (tags.every((tag) => Math.abs(y - tag) > 17) && y > 8 && y < main.h - 8 && Math.abs(y - lastY - (counting ? 6 : 0)) > (counting ? 25 : 18)) ctx.fillText(said(level, places), main.w + 8, y); }
  ctx.textAlign = "center";
  for (const { x, text: label, large } of ticks) if (x > 20 && x < main.w - 16) { text(size, large ? 700 : 500); ctx.fillStyle = large ? INK.text : INK.soft; ctx.fillText(label, x, foot.y + 13); }
  // The price now, and how long its bar has left.
  ctx.setLineDash([1, 3]); ctx.strokeStyle = INK.edge; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, Math.round(lastY) + 0.5); ctx.lineTo(main.w, Math.round(lastY) + 0.5); ctx.stroke(); ctx.setLineDash([]);
  rule(main.w + 1, lastY - 10, axis - 1, counting ? 34 : 20, INK.up);
  ctx.textAlign = "left"; ctx.fillStyle = "#0f0f0f"; text(size, 700); ctx.fillText(said(last.c, places), main.w + 8, lastY + 0.5);
  if (counting) { text(11, 500); ctx.fillText(leftOf(last, frame, now), main.w + 8, lastY + 15); }
  for (const { p, y } of named) if (y > 0 && y < main.h) { rule(main.w + 1, y - 9, axis - 1, 18, "#4a4a4a"); ctx.fillStyle = INK.bright; text(size, 600); ctx.fillText(said(p, places), main.w + 8, y + 0.5); }

  // The pointer's two lines, and what they point to.
  if (cross && cross.x < main.w && cross.y < foot.y) {
    const i = barAt(view, main, cross.x), x = Math.round(X(i)) + 0.5, y = Math.round(cross.y) + 0.5;
    ctx.setLineDash([4, 4]); ctx.strokeStyle = INK.soft; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, foot.y); ctx.moveTo(0, y); ctx.lineTo(main.w, y); ctx.stroke(); ctx.setLineDash([]);
    text(size, 600);
    if (cross.y < main.h) { rule(main.w + 1, y - 10, axis - 1, 20, "#5c5c5c"); ctx.fillStyle = "#ffffff"; ctx.fillText(said(priceAt(range, main, cross.y), places), main.w + 8, y + 0.5); }
    const label = whenIs(timeAt(bars, i, length), frame), wide = ctx.measureText(label).width + 16, lx = Math.max(0, Math.min(main.w - wide, x - wide / 2));
    rule(lx, foot.y + 1, wide, foot.h - 1, "#5c5c5c"); ctx.fillStyle = "#ffffff"; ctx.fillText(label, lx + 8, foot.y + 13);
  }
  return { at, range };
}

/** A small arrow with its point at a price: up from under it for a buy, down from over it for a sale. */
function arrow(ctx, x, y, up) {
  const by = up ? 1 : -1;
  for (const [grow, color] of [[1, "#0f0f0f"], [0, "#ffffff"]]) {
    ctx.fillStyle = color;
    for (let i = -grow; i < 6 + grow; i += 1) { const half = Math.max(0, Math.min(i, 5)) + grow; ctx.fillRect(x - half, y + by * (i + 2) - (up ? 0 : 1), half * 2 + 1, 1); }
    ctx.fillRect(x - 2 - grow, up ? y + 8 : y - 14 - grow, 5 + grow * 2, 6 + grow);
  }
}
/** The trade's line under a point, or null. */
export function lineAt({ lines = [] }, { at, range }, x, y, near = 6) {
  if (x > at.main.w || y > at.main.h) return null;
  return lines.map((line) => ({ line, off: Math.abs(yOf(range, at.main, line.p) - y) })).filter(({ off }) => off <= near).sort((a, b) => a.off - b.off || (a.line.part === "entry") - (b.line.part === "entry"))[0]?.line ?? null;
}

/** The drawing under a point, the last drawn first, and which part of it: { drawing, part: a | b | whole }. */
export function drawingAt(chart, { at, range }, x, y, near = 8) {
  const { bars, view, frame, drawings } = chart, length = frameLength(frame), { main } = at;
  const place = ({ t, p }) => ({ x: xOf(view, main, indexOf(bars, t, length)), y: yOf(range, main, p) });
  for (const drawing of [...drawings].reverse()) {
    const a = place(drawing.a), b = drawing.b ? place(drawing.b) : a;
    if (drawing.kind === "level") { if (Math.abs(y - a.y) <= near) return { drawing, part: "a" }; continue; }
    if (Math.hypot(x - a.x, y - a.y) <= near + 3) return { drawing, part: "a" };
    if (Math.hypot(x - b.x, y - b.y) <= near + 3) return { drawing, part: "b" };
    const [left, right, top, bottom] = [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.y, b.y), Math.max(a.y, b.y)];
    if (x < left - near || x > right + near || y < top - near || y > bottom + near) continue;
    if (drawing.kind === "trend") {
      const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      if (Math.abs((b.x - a.x) * (a.y - y) - (a.x - x) * (b.y - a.y)) / long <= near) return { drawing, part: "whole" };
    } else if (drawing.kind === "fib") {
      if (FIBS.some((part) => Math.abs(y - (b.y + (a.y - b.y) * part)) <= near)) return { drawing, part: "whole" };
    } else if (x - left <= near || right - x <= near || y - top <= near || bottom - y <= near) return { drawing, part: "whole" };
  }
  return null;
}
