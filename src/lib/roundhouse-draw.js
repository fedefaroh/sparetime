// Draws Roundhouse. The ring and fighters are artwork in fixed black, white and
// gray, so they look the same in Light and Dark. The first fighter is always
// white and the second black, even when both chose the same one.
import { RING, moveOf } from "./roundhouse-engine.js";

export const VIEW = { width: RING.width, height: 270 };
const FLOOR = 232;
const PAINT = [
  { body: "#f7f7f7", line: "#171717" },
  { body: "#171717", line: "#f7f7f7" },
];

// bulk: limb thickness. size: overall scale. mark: what tells each outline apart.
const LOOKS = {
  ash: { bulk: 10, size: 1, mark: "headband" },
  bram: { bulk: 14, size: 1.1, mark: "shoulders" },
  wren: { bulk: 8, size: 0.93, mark: "ponytail" },
  sable: { bulk: 9.5, size: 1, mark: "coat" },
  odile: { bulk: 12.5, size: 1.02, mark: "bun" },
  juno: { bulk: 9, size: 0.98, mark: "scarf" },
};

// Joints from the floor under the fighter: x is forward, y is up. Elbows and
// knees are worked out from these, so a pose is only where things end up.
const pose = (hip, lean, front, back, step, trail, extra = {}) => ({ hip, lean, front, back, step, trail, spin: 0, ...extra });
const POSES = {
  idle: pose(47, 5, [25, 76], [15, 70], [15, 0], [-15, 0]),
  jump: pose(52, 6, [24, 82], [-6, 78], [16, 20], [-8, 12]),
  block: pose(43, -3, [18, 92], [15, 74], [14, 0], [-17, 0]),
  hurt: pose(44, -14, [8, 66], [-20, 62], [12, 0], [-16, 0]),
  windup: pose(45, -3, [-6, 76], [18, 74], [15, 0], [-17, 0]),
  punch: pose(45, 15, [56, 84], [4, 72], [24, 0], [-19, 0]),
  airkick: pose(50, -8, [12, 78], [-14, 78], [50, 34], [-4, 16]),
  reach: pose(43, 12, [42, 78], [40, 62], [20, 0], [-18, 0]),
  crouch: pose(38, 16, [10, 58], [-10, 54], [20, 0], [-22, 0]),
  kick: pose(50, -20, [6, 74], [-24, 72], [78, 76], [-6, 0]),
  overhead: pose(47, -8, [-4, 118], [2, 110], [16, 0], [-18, 0]),
  hammer: pose(42, 20, [62, 60], [54, 66], [26, 0], [-20, 0]),
  dash: pose(37, 26, [-12, 60], [-20, 70], [26, 2], [-34, 8]),
  counter: pose(43, -5, [20, 90], [26, 76], [10, 0], [-20, 0]),
  grab: pose(41, 14, [44, 92], [46, 58], [24, 0], [-20, 0]),
  cast: pose(45, 8, [48, 74], [-14, 78], [20, 0], [-18, 0]),
  win: pose(49, 0, [16, 124], [-16, 124], [11, 0], [-11, 0]),
};
const SPECIALS = { ash: ["windup", "kick"], bram: ["overhead", "hammer"], wren: ["dash", "punch"], sable: ["counter", "counter"], odile: ["reach", "grab"], juno: ["windup", "cast"] };

function poseFor(fighter, match, time) {
  const move = moveOf(fighter);
  if (move) {
    const going = fighter.t > move.startup - 3 && fighter.t <= move.startup + move.active + 6;
    if (fighter.state === "special") return POSES[SPECIALS[fighter.id][going ? 1 : 0]];
    if (fighter.state === "throw") return going ? POSES.grab : POSES.reach;
    if (fighter.air) return POSES.airkick;
    return going ? POSES.punch : fighter.t < move.startup ? POSES.windup : POSES.idle;
  }
  if (fighter.state === "ko" || fighter.state === "down") return POSES.hurt;
  if (fighter.state === "hurt") return POSES.hurt;
  if (fighter.state === "block" || fighter.state === "guard") return POSES.block;
  if (fighter.air) return POSES.jump;
  if (match && match.phase !== "intro" && match.phase !== "fight" && match.roundWinner === fighter.side) return POSES.win;
  const { idle } = POSES;
  if (fighter.state === "walk") {
    const swing = Math.sin(fighter.t * 0.28);
    return { ...idle, step: [15 * swing, Math.max(0, Math.cos(fighter.t * 0.28)) * 7], trail: [-15 * swing, Math.max(0, -Math.cos(fighter.t * 0.28)) * 7] };
  }
  const breath = Math.sin(time * 0.06) * 1.2;
  return { ...idle, hip: idle.hip + breath * 0.5, front: [idle.front[0], idle.front[1] + breath], back: [idle.back[0], idle.back[1] + breath] };
}

const mix = (a, b, by) => (Array.isArray(a) ? a.map((value, i) => value + (b[i] - value) * by) : a + (b - a) * by);
const blend = (from, to, by) => Object.fromEntries(Object.keys(to).map((key) => [key, mix(from[key], to[key], by)]));

/** The joint between two limb ends: bent the given way, straight when it has to reach. */
function joint([ax, ay], [bx, by], length, bend) {
  const dx = bx - ax;
  const dy = by - ay;
  const reach = Math.hypot(dx, dy) || 1;
  const out = Math.sqrt(Math.max(0, length * length - (reach * reach) / 4)) * bend;
  return [ax + dx / 2 - (dy / reach) * out, ay + dy / 2 + (dx / reach) * out];
}

function drawFigure(ctx, id, shape, { body, line }) {
  const { bulk, mark } = LOOKS[id];
  const hip = [0, shape.hip];
  const neck = [shape.lean, shape.hip + 38];
  const head = [shape.lean * 1.25 + 2, shape.hip + 54];
  const limb = (from, to, length, bend) => [from, joint(from, to, length, bend), to];
  const farArm = limb(neck, shape.back, 21, -1);
  const farLeg = limb(hip, shape.trail, 27, 1);
  const nearLeg = limb(hip, shape.step, 27, 1);
  const nearArm = limb(neck, shape.front, 21, -1);
  const stroke = (points, width, color) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, -y) : ctx.moveTo(x, -y)));
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  const part = (points, width) => {
    stroke(points, width + 4, line);
    stroke(points, width, body);
  };
  const dot = ([x, y], radius) => {
    ctx.beginPath();
    ctx.arc(x, -y, radius, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
  };
  const patch = (points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, -y) : ctx.moveTo(x, -y)));
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  part(farArm, bulk * 0.8);
  part(farLeg, bulk);
  if (mark === "ponytail") part([[head[0] - 7, head[1] + 4], [head[0] - 20, head[1] - 2], [head[0] - 25, head[1] - 14]], 4);
  if (mark === "coat") patch([[neck[0] + 7, neck[1] - 4], [neck[0] - 9, neck[1] - 2], [-24, 20], [-6, 25], [9, 22], [10, hip[1]]]);
  part(nearLeg, bulk);
  part([hip, neck], bulk * 1.75);
  if (mark === "shoulders") dot([neck[0] - 1, neck[1] - 1], 13);
  if (mark === "bun") dot([head[0] - 9, head[1] + 9], 6);
  dot(head, mark === "shoulders" ? 10 : 11);
  // One eye mark shows which way a fighter faces.
  stroke([[head[0] + 5, head[1] + 2], [head[0] + 8, head[1] + 2]], 2.5, line);
  if (mark === "headband") {
    stroke([[head[0] - 10, head[1] + 6], [head[0] + 9, head[1] + 6]], 3.5, line);
    stroke([[head[0] - 10, head[1] + 6], [head[0] - 21, head[1] + 1]], 3.5, line);
    stroke([[head[0] - 10, head[1] + 6], [head[0] - 18, head[1] - 5]], 3.5, line);
  }
  if (mark === "scarf") {
    part([[neck[0] - 7, neck[1] + 4], [neck[0] + 8, neck[1] + 3]], 5);
    part([[neck[0] - 7, neck[1] + 3], [neck[0] - 21, neck[1] - 3], [neck[0] - 27, neck[1] - 14]], 4.5);
  }
  if (mark === "bun") stroke([[-9, hip[1] + 4], [9, hip[1] + 4]], 4, line);
  part(nearArm, bulk * 0.85);
  dot(shape.front, bulk * 0.62);
}

/** One fighter standing still, for the choosing screen. */
export function drawPortrait(ctx, id, side, width, height) {
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2 - (side ? -2 : 2), height - 6);
  const scale = ((height - 12) / 118) * LOOKS[id].size;
  ctx.scale(side ? -scale : scale, scale);
  drawFigure(ctx, id, POSES.idle, PAINT[side]);
  ctx.restore();
}

function drawRing(ctx) {
  ctx.fillStyle = "#d5d5d5";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = "#b5b5b5";
  ctx.fillRect(0, FLOOR - 14, VIEW.width, VIEW.height - FLOOR + 14);
  ctx.fillStyle = "#a3a3a3";
  for (const y of [114, 144, 174]) ctx.fillRect(0, y, VIEW.width, 3);
  for (const x of [8, VIEW.width - 18]) {
    ctx.fillStyle = "#666666";
    ctx.fillRect(x, 98, 10, FLOOR - 108);
  }
  ctx.fillStyle = "#666666";
  ctx.fillRect(0, FLOOR - 14, VIEW.width, 2);
}

/** Remembers each figure between frames, so one pose flows into the next. */
export const createView = () => ({ shapes: [null, null], tilt: [0, 0], marks: [], time: 0 });

/** Turns what happened in a step into short marks: a burst on a hit, an arc on a block. */
export function addMarks(view, events) {
  for (const event of events) if (event.x !== undefined) view.marks.push({ ...event, age: 0 });
}

function drawMark(ctx, { type, x, y, age, damage = 0 }) {
  const fade = 1 - age / 14;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(x, FLOOR - y);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#171717";
  ctx.beginPath();
  if (type === "hit") {
    const size = 10 + damage * 0.7 + age;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + 0.3;
      ctx.moveTo(Math.cos(angle) * size * 0.5, Math.sin(angle) * size * 0.5);
      ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
  } else ctx.arc(0, 0, 16 + age, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Draws the whole fight. `still` skips the easing and breathing, for reduced motion. */
export function drawFight(ctx, match, view, still = false) {
  view.time += 1;
  drawRing(ctx);
  // The fighter who is attacking is drawn on top.
  const order = [...match.fighters].sort((a, b) => Number(Boolean(moveOf(a))) - Number(Boolean(moveOf(b))));
  for (const fighter of order) {
    ctx.fillStyle = "rgba(23,23,23,0.18)";
    ctx.beginPath();
    ctx.ellipse(fighter.x, FLOOR + 3, 28 - fighter.y * 0.12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const fighter of order) {
    const { side, id } = fighter;
    const target = poseFor(fighter, match, still ? 0 : view.time);
    const shape = still || !view.shapes[side] ? target : blend(view.shapes[side], target, moveOf(fighter) ? 0.5 : 0.3);
    view.shapes[side] = shape;
    const lying = fighter.state === "ko" || (fighter.state === "down" && fighter.t < 32) ? 1 : 0;
    view.tilt[side] = still ? lying : view.tilt[side] + (lying - view.tilt[side]) * 0.22;
    const { size } = LOOKS[id];
    ctx.save();
    // Just up from the floor, or slipping past: faint, because nothing can hit them.
    if (fighter.safe > 0 || (fighter.state === "special" && moveOf(fighter).dash >= fighter.t)) ctx.globalAlpha = 0.55;
    // Falling backward takes a body length: keep all of it inside the ring.
    const lyingX = Math.min(VIEW.width - 14, Math.max(14, fighter.x - fighter.face * 60)) + fighter.face * 112;
    ctx.translate(fighter.x + (lyingX - fighter.x) * view.tilt[side], FLOOR - fighter.y - view.tilt[side] * 9);
    ctx.scale(fighter.face * size, size);
    ctx.rotate((-Math.PI / 2) * view.tilt[side]);
    drawFigure(ctx, id, shape, PAINT[side]);
    ctx.restore();
    if (fighter.state === "special" && moveOf(fighter).kind === "counter" && fighter.t < 32) {
      ctx.strokeStyle = PAINT[side].body;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(fighter.x + fighter.face * 14, FLOOR - 66, 34, fighter.face > 0 ? -1.1 : Math.PI - 1.1, fighter.face > 0 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
    }
  }
  for (const { x, y, vx, side } of match.sparks) {
    const { body, line } = PAINT[side];
    ctx.lineWidth = 3;
    ctx.strokeStyle = body;
    ctx.beginPath();
    for (const dy of [-5, 0, 5]) {
      ctx.moveTo(x - Math.sign(vx) * 12, FLOOR - y + dy);
      ctx.lineTo(x - Math.sign(vx) * 30, FLOOR - y + dy);
    }
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.arc(x, FLOOR - y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  view.marks = view.marks.filter((mark) => mark.age < 14);
  for (const mark of view.marks) {
    drawMark(ctx, mark);
    mark.age += 1;
  }
}

