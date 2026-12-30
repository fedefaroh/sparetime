import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLettering } from "@/hooks/useLettering";
import { NARROWEST, START, TOOLS, WIDEST, barAt, drawChart, drawingAt, frameLength, indexOf, lineAt, priceAt, timeAt, whenIs, workOut } from "@/lib/exchange-chart";
import { barsOf, priced } from "@/lib/exchange-prices";

const moreOf = (frame) => (frame === "W" || frame === "M" ? 200 : 500); // bars asked for at a time
const newId = () => Math.random().toString(36).slice(2, 10);

/**
 * The chart. Drag it along or up and down, scroll or pinch to see more or less, and drag the prices to stretch them. With a
 * tool chosen, a drag (or two presses) draws. A trade's lines can be dragged too: `onLine(line, price, over)` says where to. From the keyboard the arrows walk from bar to bar, and + and − come nearer.
 */
export default function Chart({ instrument, floor, drawings, tool, chosen, now, open, unit, lines, deals, goTo, onLine, onTool, onChoose, onDrawings, onPoint }) {
  const { id, places, name } = instrument, { frame, look, studies } = floor;
  const boxRef = useRef(null), canvasRef = useRef(null), sceneRef = useRef(null), viewRef = useRef({ right: null, wide: START.wide, scale: null });
  const handsRef = useRef({ on: new Map(), act: null, hold: 0 });
  const [size, setSize] = useState(null);
  const [cross, setCross] = useState(null);
  const [draft, setDraft] = useState(null);
  const [want, setWant] = useState(() => moreOf(frame));
  const [turn, setTurn] = useState(0); // goes up when the view has moved
  const [walked, setWalked] = useState("");
  const lettering = useLettering();
  const again = useCallback(() => setTurn((n) => n + 1), []);

  const bars = useMemo(() => barsOf(id, frame, now, want), [id, frame, now, want]);
  const worked = useMemo(() => workOut(bars, studies, frame), [bars, studies, frame]);
  const length = frameLength(frame);

  // A new chart begins at now. The same one stays where it was when older bars come in on the left, or a new one on the right.
  const before = useRef(null);
  const view = viewRef.current, key = `${id} ${frame}`;
  if (before.current?.key !== key) {
    view.right = bars.length - 1 + START.room;
    view.scale = null;
  } else if (before.current.bars !== bars) {
    const { first, last, count } = before.current, added = bars[0].t < first ? bars.findIndex(({ t }) => t === first) : 0;
    if (added > 0) view.right += added;
    const grown = bars.length - count - Math.max(0, added);
    if (grown > 0 && bars.at(-1).t > last && view.right >= count - 1 + Math.max(0, added)) view.right += grown;
  }
  before.current = { key, bars, first: bars[0].t, last: bars.at(-1).t, count: bars.length };
  useEffect(() => { setWant(moreOf(frame)); setCross(null); setDraft(null); }, [key, frame]);

  useLayoutEffect(() => {
    const box = boxRef.current, measure = () => setSize({ w: box.clientWidth / unit, h: box.clientHeight / unit });
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    measure();
    return () => observer.disconnect();
  }, [unit]);

  const chart = { bars, frame, look, studies, worked, view, places, drawings, chosen, draft, cross, open, now, lines, deals };
  useLayoutEffect(() => {
    if (!size?.w || !size.h) return;
    const canvas = canvasRef.current, ratio = Math.min(3, window.devicePixelRatio || 1) * unit;
    const [w, h] = [Math.round(size.w * ratio), Math.round(size.h * ratio)];
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext("2d");
    if (ctx) sceneRef.current = { ...drawChart(ctx, size.w, size.h, { ...chart, ratio }), chart };
  }); // the picture is every bit of the state, so it's drawn whenever any of it changes
  useEffect(() => { again(); }, [lettering, again]);
  useEffect(() => {
    if (!size) return;
    if (view.right - size.w / view.wide < 60 && bars.length >= want) setWant((n) => n + moreOf(frame));
  }, [turn, size, bars, want, view, frame]);

  // A trade that's over is shown where it was. Older bars are asked for until it's reached.
  const gone = useRef(null);
  useEffect(() => {
    if (!goTo || gone.current === `${goTo.id} ${key}`) return;
    if (goTo.t < bars[0].t && bars.length >= want) { setWant((n) => n + moreOf(frame)); return; }
    gone.current = `${goTo.id} ${key}`;
    view.right = Math.min(bars.length - 1, indexOf(bars, goTo.t, length)) + START.room;
    view.scale = null;
    again();
  }, [goTo, key, bars, want, frame, length, view, again]);

  const pointed = cross && size ? Math.max(0, Math.min(bars.length - 1, barAt(view, sceneRef.current?.at.main ?? { w: size.w }, cross.x))) : null;
  useEffect(() => { onPoint(pointed === null ? null : bars[pointed]); }, [pointed, bars, onPoint]);

  const limit = () => { view.right = Math.max(5, Math.min(bars.length - 1 + (size.w / view.wide) * 0.75, view.right)); };
  const zoom = (by, x) => {
    const { main } = sceneRef.current.at, under = view.right - (main.w - x) / view.wide;
    view.wide = Math.max(NARROWEST, Math.min(WIDEST, view.wide * by));
    view.right = under + (main.w - x) / view.wide;
    limit();
    again();
  };
  const toNow = () => { view.right = bars.length - 1 + START.room; view.scale = null; view.wide = START.wide; setCross(null); again(); };
  const spot = (event) => { const box = boxRef.current.getBoundingClientRect(); return { x: (event.clientX - box.left) / unit, y: (event.clientY - box.top) / unit }; };
  const zoomRef = useRef(null);
  zoomRef.current = (event) => {
    if (!sceneRef.current) return;
    event.preventDefault();
    const { x } = spot(event), step = event.deltaMode ? 24 : 1;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) { view.right += (event.deltaX * step) / view.wide; limit(); again(); } else zoom(Math.exp(-event.deltaY * step * (event.ctrlKey ? 0.012 : 0.0022)), x);
  };
  useEffect(() => {
    const box = boxRef.current, wheel = (event) => zoomRef.current(event);
    box.addEventListener("wheel", wheel, { passive: false });
    return () => box.removeEventListener("wheel", wheel);
  }, []);

  const point = ({ x, y }) => { const { at, range } = sceneRef.current; return { t: timeAt(bars, barAt(view, at.main, x), length), p: Number(priceAt(range, at.main, Math.max(0, Math.min(at.main.h, y))).toFixed(places)) }; };
  const finish = (one) => {
    setDraft(null);
    if (one.kind === "measure") { onTool(null); setDraft({ ...one, done: true }); return; }
    const made = { id: newId(), kind: one.kind, a: one.a, ...(one.kind === "level" ? {} : { b: one.b }) };
    onDrawings([...drawings, made]);
    onChoose(made.id);
    onTool(null);
  };

  const down = (event) => {
    if (event.button || !sceneRef.current) return;
    const hands = handsRef.current, at = spot(event), { main, foot } = sceneRef.current.at, touch = event.pointerType !== "mouse";
    boxRef.current.setPointerCapture(event.pointerId);
    hands.on.set(event.pointerId, at);
    clearTimeout(hands.hold);
    if (hands.on.size === 2) {
      const [a, b] = [...hands.on.values()];
      hands.act = { kind: "pinch", apart: Math.hypot(a.x - b.x, a.y - b.y) };
      setCross(null);
      return;
    }
    if (tool && at.x < main.w && at.y < main.h) {
      if (draft && !draft.done) { hands.act = { kind: "second", from: at, one: draft }; setDraft({ ...draft, b: point(at) }); return; }
      const p = point(at);
      hands.act = { kind: "draw", from: at, one: { kind: tool, a: p } };
      setDraft({ kind: tool, a: p, b: p });
      return;
    }
    if (draft) setDraft(null);
    if (at.x >= main.w && at.y < main.h) { const { low, high } = sceneRef.current.range; hands.act = { kind: "stretch", from: at, low, high }; return; }
    const line = lineAt(chart, sceneRef.current, at.x, at.y, touch ? 14 : 6);
    if (line) { hands.act = { kind: "line", line, from: at }; if (line.moves) { const { low, high } = sceneRef.current.range; view.held = { low, high }; } return; }
    const hit = at.y < main.h ? drawingAt(chart, sceneRef.current, at.x, at.y, touch ? 14 : 7) : null;
    if (hit) { onChoose(hit.drawing.id); hands.act = { kind: "shift", from: at, start: point(at), ...hit, index: indexOf(bars, point(at).t, length) }; return; }
    if (chosen) onChoose(null);
    hands.act = { kind: "pan", from: at, last: at, right: view.right, range: view.scale, moved: false, touch, had: cross !== null };
    if (touch) hands.hold = setTimeout(() => { if (hands.act?.kind === "pan" && !hands.act.moved) { hands.act = { kind: "point" }; setCross(at); } }, 320);
    if (at.y > foot.y) hands.act.foot = true;
  };
  const move = (event) => {
    if (!sceneRef.current) return;
    const hands = handsRef.current, at = spot(event), { act } = hands, { main } = sceneRef.current.at;
    if (hands.on.has(event.pointerId)) hands.on.set(event.pointerId, at);
    if (!act) {
      if (event.pointerType === "mouse") setCross(at);
      if (draft && !draft.done) setDraft({ ...draft, b: point(at) });
      return;
    }
    if (event.pointerType === "mouse" && act.kind !== "stretch") setCross(at);
    if (act.kind === "pinch" && hands.on.size >= 2) {
      const [a, b] = [...hands.on.values()], apart = Math.hypot(a.x - b.x, a.y - b.y);
      zoom(apart / Math.max(1, act.apart), (a.x + b.x) / 2);
      act.apart = apart;
    } else if (act.kind === "point") setCross(at);
    else if (act.kind === "draw" || act.kind === "second") { act.moved ||= Math.hypot(at.x - act.from.x, at.y - act.from.y) > 5; setDraft((one) => one && { ...one, ...(one.kind === "level" ? { a: point(at) } : {}), b: point(at) }); }
    else if (act.kind === "stretch") {
      const by = Math.exp((at.y - act.from.y) * 0.006), middle = (act.low + act.high) / 2, half = ((act.high - act.low) / 2) * by;
      view.scale = { low: middle - half, high: middle + half };
      again();
    } else if (act.kind === "line") {
      act.moved ||= Math.abs(at.y - act.from.y) > 3;
      if (act.moved && act.line.moves) { act.to = point(at).p; onLine(act.line, act.to, false); }
    } else if (act.kind === "shift") {
      const to = point(at), { drawing, part, start } = act;
      const moved = part === "whole"
        ? ["a", "b"].reduce((all, end) => ({ ...all, [end]: { t: timeAt(bars, Math.round(indexOf(bars, drawing[end].t, length) + indexOf(bars, to.t, length) - act.index), length), p: Number((drawing[end].p + to.p - start.p).toFixed(places)) } }), drawing)
        : { ...drawing, [part]: to };
      act.now = moved;
      onDrawings(drawings.map((one) => (one.id === drawing.id ? moved : one)), true);
    } else if (act.kind === "pan") {
      if (!act.moved && Math.hypot(at.x - act.from.x, at.y - act.from.y) < 4) return;
      act.moved = true;
      clearTimeout(hands.hold);
      view.right = act.right - (at.x - act.from.x) / view.wide;
      if (act.range) { const by = ((at.y - act.from.y) / main.h) * (act.range.high - act.range.low); view.scale = { low: act.range.low + by, high: act.range.high + by }; }
      if (act.touch) setCross(null);
      limit();
      again();
    }
  };
  const up = (event) => {
    const hands = handsRef.current, { act } = hands, at = spot(event);
    hands.on.delete(event.pointerId);
    clearTimeout(hands.hold);
    if (hands.on.size) { hands.act = null; return; }
    hands.act = null;
    if (act?.kind === "line") { view.held = null; if (act.line.moves && act.moved) onLine(act.line, act.to, true); else if (!act.moved && event.type !== "pointercancel") onLine(act.line, null, true); again(); }
    if (!act || act.kind === "line" || event.type === "pointercancel") return;
    if (act.kind === "draw") { if (tool === "level") finish({ kind: "level", a: point(at) }); else if (act.moved) finish({ ...act.one, b: point(at) }); } else if (act.kind === "second") finish({ ...act.one, b: point(at) });
    else if (act.kind === "shift") { if (act.now) onDrawings(drawings); } else if (act.kind === "pan" && act.touch && !act.moved) setCross(act.had ? null : at);
  };
  const keys = (event) => {
    if (!sceneRef.current || event.metaKey || event.ctrlKey || event.altKey) return;
    const { main } = sceneRef.current.at, last = bars.length - 1;
    const walk = (to) => {
      const i = Math.max(0, Math.min(last, to));
      if (i > view.right - 1) view.right = i + 2;
      if (i < view.right - main.w / view.wide + 1) view.right = i + main.w / view.wide - 2;
      const { range } = sceneRef.current, { o, h, l, c, t } = bars[i];
      setCross({ x: main.w - (view.right - i) * view.wide, y: Math.max(1, Math.min(main.h - 1, ((range.high - c) / (range.high - range.low)) * main.h)) });
      setWalked(`${whenIs(t, frame)}. Opened ${priced(instrument, o)}, highest ${priced(instrument, h)}, lowest ${priced(instrument, l)}, closed ${priced(instrument, c)}.`);
      again();
    };
    const from = pointed ?? Math.min(last, Math.floor(view.right) - 1), { key: pressed } = event;
    if (pressed === "ArrowLeft") walk(from - (event.shiftKey ? 10 : 1));
    else if (pressed === "ArrowRight") walk(from + (event.shiftKey ? 10 : 1));
    else if (pressed === "+" || pressed === "=" || pressed === "ArrowUp") zoom(1.2, main.w);
    else if (pressed === "-" || pressed === "ArrowDown") zoom(1 / 1.2, main.w);
    else if (pressed === "End" || pressed === "Home") toNow();
    else if ((pressed === "Delete" || pressed === "Backspace") && chosen) { onDrawings(drawings.filter((one) => one.id !== chosen)); onChoose(null); }
    else if (pressed === "Escape" && (tool || draft || cross || chosen)) { onTool(null); setDraft(null); setCross(null); onChoose(null); }
    else return;
    event.preventDefault();
  };

  const away = size && (view.right < bars.length - 1 || view.scale !== null), says = tool ? TOOLS.find((one) => one.id === tool).says : "";
  return (
    <div className="st-chart">
      <div
        ref={boxRef} role="group" tabIndex={0} data-tool={tool ?? undefined}
        aria-label={`${name}, a chart of its price. It’s ${priced(instrument, bars.at(-1).c)} now. Left and right walk from bar to bar, and up and down come nearer or go further.`}
        className="st-chart-face" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}
        onPointerLeave={(event) => { if (event.pointerType === "mouse" && !handsRef.current.act) setCross(null); }}
        onDoubleClick={() => { if (!tool) toNow(); }}
      >
        <canvas ref={canvasRef} aria-hidden="true" />
      </div>
      <button type="button" onClick={toNow} disabled={!away} aria-label="Back to now" className="st-hand st-chart-now" style={{ width: (sceneRef.current ? sceneRef.current.at.axis : 66) * unit, height: 24 * unit, fontSize: 13 * unit }}>Now</button>
      <p role="status" className="sr-only">{says || walked}</p>
    </div>
  );
}
