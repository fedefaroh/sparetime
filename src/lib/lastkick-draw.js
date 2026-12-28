// Draws Last Kick. The canvas has two art pixels to each pitch unit. The artwork
// is fixed black, white and grey, and never follows the system appearance.
import { BALL, BAR, CX, GOAL_Y, VIEW_H, VIEW_W, aimX, blockerX, keeperX, pathAt, windAt } from "@/lib/lastkick-engine";
import { makePen } from "@/lib/lastkick-pen";
import { FONT } from "@/lib/night-drive-light";
import { H, HORIZON, PLACES, W } from "@/lib/lastkick-places";
import { readPalette } from "@/lib/mothlight-draw";

export const SCALE = W / VIEW_W;
export const CANVAS = { width: W, height: VIEW_H * SCALE };
const HEIGHTS = [27, 30, 34, 37, 40, 42, 43]; // the kicker, growing up
const S = SCALE;
const LINE = GOAL_Y * S;

/** fg draws figures and `on` the detail inside them; lit is anything that shines. */
function colors(place) {
  const { ink, soft, faint, paper, surface } = readPalette();
  return place === "lights"
    ? { bg: ink, fg: surface, mid: faint, low: soft, lit: surface, on: ink, ink }
    : { bg: paper, fg: ink, mid: soft, low: faint, lit: surface, on: surface, ink };
}

const kept = new Map();
/** The parts of a place that never move, drawn once. */
function backdrop(place, c) {
  if (!kept.has(place)) {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const pen = makePen(canvas.getContext("2d"), c);
    pen.rect(0, 0, W, H, c.bg);
    pen.rect(0, HORIZON + 1, W, 1, c.low);
    PLACES[place].still(pen);
    kept.set(place, canvas);
  }
  return kept.get(place);
}

function net(p, x1, x2, bulge) {
  const { c } = p;
  const top = LINE - BAR * S;
  for (let y = top + 2; y < LINE; y += 1) {
    for (let x = x1 + 2; x < x2; x += 1) {
      const pull = bulge ? Math.max(0, 1 - Math.hypot(x - bulge.x, (y - bulge.y) * 1.4) / 16) * bulge.size : 0;
      if ((x + y + Math.round(pull * 3)) % 4 === 0 || (x - y - Math.round(pull * 3) + 400) % 4 === 0) p.rect(x, y, 1, 1, c.low);
    }
  }
}

function goal(p, run, t, bulge) {
  const { c } = p;
  const x1 = Math.round((CX - run.spec.goalW / 2) * S);
  const x2 = Math.round((CX + run.spec.goalW / 2) * S);
  const top = LINE - BAR * S;
  const place = run.spec.id;
  if (place === "yard") { // the washing line
    [x1 - 2, x2].forEach((x) => { p.rect(x, top - 19, 2, LINE - top + 20); p.rect(x - 3, top - 17, 8, 1); });
    const sag = (x) => top - 2 + Math.sin(((x - x1) / (x2 - x1)) * Math.PI) * 3;
    for (let x = x1; x <= x2; x++) { p.rect(x, sag(x), 1, 1); p.rect(x, sag(x) - 15, 1, 1); }
    [[0.16, "shirt"], [0.32, "sock"], [0.4, "sock"], [0.58, "towel"], [0.78, "shirt"], [0.9, "sock"]].forEach(([at, what], i) => {
      const x = Math.round(x1 + (x2 - x1) * at);
      const y = Math.round(sag(x));
      const sway = Math.round(Math.sin(t * 1.6 + i));
      p.rect(x - 1, y - 17, 1, 3); p.rect(x + 2, y - 17, 1, 3); // pegs
      if (what === "sock") { p.rect(x - 1, y - 14, 3, 8); p.rect(x + sway, y - 7, 4, 2); }
      else { const w = what === "towel" ? 13 : 9; p.rect(x - w / 2, y - 14, w, 12); p.rect(x - w / 2 + 1, y - 13, w - 2, 10, c.lit); if (what === "shirt") { p.rect(x - w / 2 - 2 + sway, y - 14, 3, 5); p.rect(x + w / 2 - 1 + sway, y - 14, 3, 5); } else p.rect(x - w / 2 + 1, y - 5, w - 2, 1, c.mid); }
    });
    return;
  }
  if (place === "field") { // two jackets on sticks, and a rope between
    [x1, x2].forEach((x, i) => {
      p.rect(x - 1, top, 2, LINE - top + 1);
      p.rect(x - 5, LINE - 12, 10, 11); p.rect(x - 7, LINE - 11, 2, 9); p.rect(x + 5, LINE - 11, 2, 9);
      p.rect(x - 1, LINE - 12, 1, 11, c.low); if (i) for (let y = 0; y < 9; y += 3) p.rect(x - 4, LINE - 10 + y, 8, 1, c.mid);
    });
    for (let x = x1; x <= x2; x += 1) if (x % 4 !== 3) p.rect(x, top + Math.sin(((x - x1) / (x2 - x1)) * Math.PI) * 2, 1, 1);
    return;
  }
  net(p, x1, x2, bulge);
  p.rect(x1 - 2, top - 1, 3, LINE - top + 2); p.rect(x2, top - 1, 3, LINE - top + 2); p.rect(x1 - 2, top - 2, x2 - x1 + 5, 3);
  p.rect(x1 - 1, top, 1, LINE - top, c.lit); p.rect(x2 + 1, top, 1, LINE - top, c.lit); p.rect(x1 - 1, top - 1, x2 - x1 + 3, 1, c.lit);
  if (place === "snow") for (let x = x1; x < x2; x += 1) p.rect(x, top - 3 - ((x * 7) % 5 === 0 ? 1 : 0), 1, 1, c.lit);
}

/** The flag by the goal shows which way the wind blows, and how hard. */
function windFlag(p, wind, t) {
  const x = 50;
  const size = Math.abs(wind) / 14;
  p.rect(x, 38, 2, 42);
  for (let i = 0; i < 14; i++) {
    const out = Math.sign(wind) * i * 1.2 * Math.min(1, size * 1.6);
    const drop = i * (1 - Math.min(1, size * 1.6));
    p.rect(x + out, 39 + drop + Math.sin(t * 9 - i * 0.7) * size * 1.6, 2, 10 - i * 0.5, i % 5 === 4 ? p.c.lit : p.c.fg);
  }
}

function ball(p, x, y, size, turn) {
  const { c } = p;
  const r = Math.max(1, Math.round(size));
  p.oval(x, y - r, r, r, c.fg);
  if (r > 1) {
    p.oval(x, y - r, r - 1, r - 1, c.lit);
    const a = turn * 5;
    p.rect(x + Math.cos(a) * (r - 1.4), y - r + Math.sin(a) * (r - 1.4), Math.max(1, r - 2), Math.max(1, r - 2), c.ink);
    if (r > 3) p.rect(x - Math.cos(a) * (r - 2), y - r - Math.sin(a) * (r - 2), 2, 1, c.ink);
  }
}

const ballSize = (y) => 1.8 + ((y - GOAL_Y) / (BALL.y - GOAL_Y)) * 3.2;

/** Where the ball is on screen: on its spot, on its way, or coming to rest. */
function ballAt(run) {
  const { shot, phase } = run;
  if (!shot) return { x: BALL.x, y: BALL.y, z: 0, f: 0 };
  if (phase === "flight") { const f = run.t / shot.time; return { ...pathAt(shot.path, f), f }; }
  const rest = Math.min(1, phase === "result" ? run.t * 1.6 : 1);
  const at = pathAt(shot.path, shot.end);
  const drop = Math.max(0, at.z * (1 - rest * rest * 2)) + Math.abs(Math.sin(rest * 9)) * (1 - rest) * 1.5;
  if (shot.label === "Saved") return { ...at, f: shot.end, held: true };
  if (shot.goal) return { x: at.x, y: at.y - 1, z: drop, f: shot.end + rest * 0.2 };
  if (shot.label === "Blocked" || shot.label === "Off the post") {
    const away = at.x < CX ? -1 : 1;
    return { x: at.x + away * rest * 9, y: at.y + rest * 14, z: drop, f: shot.end - rest * 0.3 };
  }
  return shot.end > 1 ? { ...at, z: at.z, f: shot.end, gone: true } : { x: at.x, y: at.y - rest * 2, z: drop, f: shot.end + rest * 0.1 };
}

function keeper(p, run) {
  const { spec, shot } = run;
  const foot = LINE + 3;
  if (!shot || !shot.keeper) {
    const x = keeperX(spec.keeper, run.clock) * S;
    p.person(x, foot - (Math.sin(run.clock * 7) > 0.6 ? 1 : 0), 24, { pose: "ready", shirt: "stripe" });
    return;
  }
  const { from, to, high } = shot.keeper;
  const f = run.phase === "flight" ? Math.max(0, Math.min(1, (run.t - 0.24) / Math.max(0.1, shot.time - 0.24))) : 1;
  const x = (from + (to - from) * f) * S;
  if (Math.abs(to - from) < 3 || f < 0.25) { p.person(x, foot, 24, { pose: f >= 0.6 && high ? "cheer" : "ready", shirt: "stripe" }); return; }
  const lean = to > from ? 1 : -1;
  // Drawn so the gloves end where the keeper's reach does.
  p.person(x - lean * 12, foot - (high ? 12 : 4) * Math.sin(f * Math.PI * 0.75) - 3, 24, { pose: "dive", lean });
}

function kicker(p, run) {
  const h = HEIGHTS[run.spec.age];
  const foot = BALL.y * S + 14;
  const { phase, shot } = run;
  let pose = "stand";
  let x = 82;
  if (phase === "flight") { pose = run.t < 0.4 ? "kick" : "stand"; x = 98; }
  else if (shot) { x = 98; pose = shot.goal ? "cheer" : "sad"; }
  else if (run.charging) { pose = "run"; x = 80 - run.charge * 8; }
  const jump = pose === "cheer" && phase === "result" ? Math.abs(Math.sin(run.t * 8)) * 4 : 0;
  p.oval(x, foot, Math.round(h / 5), 1, p.c.low, 2);
  p.person(x, foot - jump, h, { pose, stride: run.clock * 9, back: true, shirt: run.shirt ?? (run.spec.age < 4 ? "light" : "dark"), scarf: run.spec.id === "snow" });
}

function aimLine(p, run) {
  const { c } = p;
  const path = { x: aimX(run.spec, run.aim), bend: run.bend, drift: 0, top: 0, arc: 0 };
  for (let i = 1; i < 22; i++) {
    const at = pathAt(path, i / 22);
    p.rect(at.x * S - 1, at.y * S - 1, at.y > 58 ? 3 : 2, 2, c.fg);
    p.rect(at.x * S, at.y * S, 1, 1, c.lit);
  }
  const x = Math.round(path.x * S);
  for (let i = 0; i < 6; i++) p.rect(x - i, LINE + 5 + i, 1 + i * 2, 1);
  p.rect(x - 5, LINE + 11, 11, 1, c.lit);
}

/** Draws one frame. `still` (reduced motion) leaves out rain, drifting and swaying. */
export function drawKick(ctx, run, still = false) {
  const place = run.spec.id;
  const c = colors(place);
  const p = makePen(ctx, c);
  const t = still ? 0 : run.clock;
  const wind = windAt(run.spec, run.clock);
  const ended = run.phase === "result" || run.phase === "over" || run.phase === "complete";
  const scored = Boolean(ended && run.shot?.goal);
  const at = ballAt(run);
  ctx.drawImage(backdrop(place, c), 0, 0);
  PLACES[place].moving(p, t, still, wind, scored && !still);
  if (run.board) { // a shootout has its own score
    p.rect(87, 4, 46, 14, c.bg);
    [...run.board].forEach((letter, i, all) => p.sprite((FONT[letter] ?? []).map((row) => [4, 2, 1].map((bit) => (row & bit ? "X" : ".")).join("")), 110 - all.length * 2 + i * 4, 8));
  } else if (place === "lights" && scored) { // two-one
    p.rect(92, 8, 3, 5, c.bg);
    p.sprite(["XXX", "..X", "XXX", "X..", "XXX"], 92, 8);
  }
  if (run.spec.wind) windFlag(p, wind, t);

  const behind = at.gone || (ended && scored);
  const showBall = () => {
    if (at.held) return;
    const size = ballSize(at.y);
    if (!at.gone) p.oval(at.x * S, at.y * S + 1, Math.round(size), 1, c.mid, 2);
    ball(p, at.x * S, (at.y - at.z) * S + 1, size, at.f);
  };
  if (behind) showBall();
  goal(p, run, t, scored ? { x: at.x * S, y: LINE - 8, size: Math.max(0, 1 - run.t) } : null);
  if (run.spec.keeper) keeper(p, run);
  if (at.held) ball(p, at.x * S, (at.y - at.z) * S + 1, 2, 0);

  if (run.phase === "aim" && !run.theirs) aimLine(p, run);
  const blockers = run.spec.blockers ?? [];
  const passed = (blocker) => at.y < blocker.y;
  if (!behind && !at.held) if (blockers.some(passed)) showBall();
  blockers.forEach((blocker) => {
    const x = blockerX(blocker, run.clock) * S;
    const y = blocker.y * S;
    const hop = run.phase === "flight" && blocker.kind === "wall" ? Math.sin(Math.min(1, run.t * 2.4) * Math.PI) * 3 : 0;
    const spots = blocker.kind === "wall" ? [-16, 0, 16] : [0];
    spots.forEach((dx, i) => {
      p.oval(x + dx, y, 6, 1, c.mid, 2);
      p.person(x + dx, y - hop, 27 - (i % 2), { pose: blocker.kind === "wall" ? "stand" : "run", stride: run.clock * 7, shirt: "stripe" });
    });
  });
  p.oval(BALL.x * S, BALL.y * S + 2, 4, 1, c.low, 2);
  if (!behind && !at.held && !blockers.some(passed)) showBall();
  kicker(p, run);
}
