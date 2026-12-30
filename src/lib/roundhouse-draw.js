// Draws a fight in Roundhouse: the shed behind it, and two fighters, close when they're close. The first is always in
// pale clothes and the second in dark ones, even when both chose the same person.
import { moveOf } from "./roundhouse-engine.js";
import { blend, paintFigure, poseFor, showFigure } from "./roundhouse-figure.js";
import { ARENA, paintArena } from "./roundhouse-shed.js";

const { S, width: WIDE, height: HIGH, floor: FLOOR } = ARENA;
const { min, max, abs, round } = Math;
const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** Remembers each figure between frames, so one pose flows into the next, and where the camera is. */
export function createView(ids, others) {
  const arena = paintArena(others.filter((id) => !ids.includes(id)).slice(0, 4));
  const back = canvasOf(arena.width, arena.height);
  arena.show(back.getContext("2d"));
  return { back, figures: [null, null], canvases: [null, null], shapes: [null, null], tilt: [0, 0], marks: [], time: 0, camera: null, knock: 0 };
}

/** Turns what happened in a step into short marks: a burst on a hit, a ring on a block. */
export function addMarks(view, events) {
  for (const event of events) {
    if (event.x !== undefined) view.marks.push({ ...event, age: 0 });
    if (event.type === "hit") view.knock = min(6, event.damage * 0.3);
  }
}

/** Where the top of the picture is when it shows `h`: their feet are always the same way up it, and a very tall one runs out into the dark of the roof. */
const topOf = (h) => min(HIGH - h, FLOOR + h * 0.17 - h);

/** What part of the shed to show, in its own units: near enough to fill the picture, and never losing anybody. */
export function frameFor([a, b], aspect) {
  const apart = abs(a.x - b.x);
  const w = min(max(apart + (aspect < 1 ? 190 : 250), 236 * aspect, aspect < 1 ? 330 : 400), WIDE);
  const h = w / aspect, middle = (a.x + b.x) / 2;
  return { w, h, x: max(0, min(WIDE - w, middle - w / 2)), y: topOf(h) };
}

/** Draws the whole fight on a canvas of any shape. `still` skips the easing, the breathing and the knock, for reduced motion. */
export function drawFight(ctx, match, view, still = false) {
  const { width, height } = ctx.canvas;
  if (!width || !height) return;
  view.time += 1;
  const goal = frameFor(still ? [{ x: 0 }, { x: WIDE }] : match.fighters, width / height);
  const from = view.camera;
  const same = !still && from && abs(from.aspect - width / height) < 0.001;
  const cam = same ? { w: from.w + (goal.w - from.w) * 0.07, x: from.x + (goal.x - from.x) * 0.12 } : goal;
  const w = cam.w, h = w / (width / height), x = max(0, min(WIDE - w, cam.x)), y = topOf(h);
  view.camera = { w, x, aspect: width / height };
  const k = width / (w * S); // canvas pixels to one of the picture's
  const shake = still || view.knock < 0.4 ? 0 : (view.time % 2 ? 1 : -1) * view.knock;
  view.knock *= 0.8;
  ctx.setTransform(k, 0, 0, k, -(x * S + shake) * k, -y * S * k);
  ctx.imageSmoothingEnabled = false;
  if (y < 0) { ctx.fillStyle = "#121212"; ctx.fillRect(0, y * S, WIDE * S, -y * S + 1); }
  ctx.drawImage(view.back, 0, 0);
  const dot = (px, py, a, b, color) => { ctx.fillStyle = color; ctx.fillRect(round(px), round(py), round(a), round(b)); };
  for (const { x: at, y: up } of match.fighters) { // a shadow, smaller the higher they are
    const r = (30 - up * 0.12) * S;
    for (let row = -4; row <= 4; row += 1) { const half = r * Math.sqrt(1 - (row / 5) ** 2); dot(at * S - half, FLOOR * S + row + 2, half * 2, 1, "rgba(0,0,0,0.42)"); }
  }
  // Whoever's attacking is drawn on top.
  const order = [...match.fighters].sort((a, b) => Number(Boolean(moveOf(a))) - Number(Boolean(moveOf(b))));
  for (const fighter of order) {
    const { side, id, face } = fighter;
    const target = poseFor(fighter, match, still ? 0 : view.time);
    const shape = still || !view.shapes[side] ? target : blend(view.shapes[side], target, moveOf(fighter) ? 0.5 : 0.3);
    view.shapes[side] = shape;
    const lying = fighter.state === "ko" || (fighter.state === "down" && fighter.t < 32) ? 1 : 0;
    view.tilt[side] = still ? lying : view.tilt[side] + (lying - view.tilt[side]) * 0.22;
    const tilt = view.tilt[side];
    const figure = paintFigure(id, shape, { side, face, scale: S, tilt, into: view.figures[side]?.light });
    view.figures[side] = figure;
    const { width: fw, height: fh } = figure.light;
    if (view.canvases[side]?.width !== fw || view.canvases[side]?.height !== fh) view.canvases[side] = canvasOf(fw, fh);
    showFigure(view.canvases[side].getContext("2d"), figure);
    // Lying back takes a body's length: all of it stays inside the ring.
    const lyingX = min(WIDE - 14, max(14, fighter.x - face * 60)) + face * 112;
    const at = fighter.x + (lyingX - fighter.x) * tilt;
    // Just up from the floor, or slipping past: faint, because nothing can touch them.
    ctx.globalAlpha = fighter.safe > 0 || (fighter.state === "special" && moveOf(fighter).dash >= fighter.t) ? 0.55 : 1;
    ctx.drawImage(view.canvases[side], round(at * S - figure.x), round((FLOOR - fighter.y - tilt * 9) * S - figure.y));
    ctx.globalAlpha = 1;
    if (fighter.state === "special" && moveOf(fighter).kind === "counter" && fighter.t < 32) for (let a = -1.1; a <= 1.1; a += 0.05) dot((fighter.x + face * (14 + Math.cos(a) * 36)) * S, (FLOOR - 66 + Math.sin(a) * 36) * S, 3, 3, "#f7f7f7");
  }
  for (const { x: at, y: up, vx } of match.sparks) {
    const [px, py] = [at * S, (FLOOR - up) * S];
    for (const [r, color] of [[13, "#0d0d0d"], [11, "#f7f7f7"], [6, "#a3a3a3"], [3, "#f7f7f7"]]) for (let row = -r; row <= r; row += 1) { const half = Math.sqrt(r * r - row * row); dot(px - half, py + row, half * 2, 1, color); }
    for (const row of [-7, 0, 7]) dot(px - Math.sign(vx) * (26 + abs(row)) - 9, py + row, 18, 2, "#e8e8e8");
  }
  view.marks = view.marks.filter((mark) => mark.age < 14);
  for (const mark of view.marks) {
    const { type, x: at, y: up, age, damage = 0 } = mark, [px, py] = [at * S, (FLOOR - up) * S];
    if (type === "hit") {
      const size = (12 + damage * 0.9 + age * 1.6) * S;
      for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2 + 0.3; for (let d = size * (0.4 + age * 0.03); d < size; d += 2) { dot(px + Math.cos(a) * d - 2, py + Math.sin(a) * d - 2, 5, 5, "#0d0d0d"); } for (let d = size * (0.4 + age * 0.03); d < size; d += 2) dot(px + Math.cos(a) * d - 1, py + Math.sin(a) * d - 1, 3, 3, "#f7f7f7"); }
    } else for (let a = 0; a < Math.PI * 2; a += 0.09) dot(px + Math.cos(a) * (15 + age) * S, py + Math.sin(a) * (15 + age) * S, 2, 2, age > 8 ? "#a3a3a3" : "#f7f7f7");
    mark.age += 1;
  }
}
