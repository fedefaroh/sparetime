import { readPalette } from "@/lib/mothlight-draw";
import { BALL, BAR_Y, CX, GOAL_Y, SCENES, VIEW_H, VIEW_W, aimX, moverX } from "@/lib/lastkick-engine";

export { readPalette };

const PERSON = [
  "..XXX..", "..XXX..", "...X...", ".XXXXX.", "X.XXX.X", "X.XXX.X", "..XXX..", "..X.X..", "..X.X..", "..X.X..", ".XX.XX.",
];
const JACKET = [".XXXX.", "XXXXXX", "X.XX.X", "X.XX.X", "XXXXXX", "XX..XX"];

function sprite(ctx, rows, x, y, color) {
  ctx.fillStyle = color;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === "X") ctx.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
  });
}

function dotted(ctx, color, a, b, gap) {
  ctx.fillStyle = color;
  const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / gap));
  for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.y + ((b.y - a.y) * i) / n), 1, 1);
}

function halo(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && (i + j) % 2 === 0) ctx.fillRect(cx + i, cy + j, 1, 1);
}

function goal(ctx, c, scene) {
  const x1 = Math.round(CX - scene.goalW / 2);
  const x2 = Math.round(CX + scene.goalW / 2);
  ctx.fillStyle = c.faint;
  for (let y = BAR_Y + 2; y < GOAL_Y; y++) for (let x = x1 + 1; x < x2; x++) if ((x + y) % 3 === 0) ctx.fillRect(x, y, 1, 1);
  ctx.fillStyle = c.fg;
  ctx.fillRect(x1 - 1, BAR_Y, 2, GOAL_Y - BAR_Y + 1);
  ctx.fillRect(x2, BAR_Y, 2, GOAL_Y - BAR_Y + 1);
  ctx.fillRect(x1 - 1, BAR_Y, x2 - x1 + 3, 2);
}

function scenery(ctx, c, sceneIndex) {
  const scene = SCENES[sceneIndex];
  if (sceneIndex === 0) {
    ctx.fillStyle = c.faint;
    for (let x = 0; x < VIEW_W; x += 3) ctx.fillRect(x, 30, 2, 1); // wet horizon
    [[20, 62, 12, 3], [88, 70, 14, 3], [30, 92, 10, 2], [78, 50, 8, 2]].forEach(([px, py, rx, ry]) => {
      for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
        if ((i * i) / (rx * rx) + (j * j) / (ry * ry) <= 1 && (i + j) % 2 === 0) ctx.fillRect(px + i, py + j, 1, 1);
      }
    });
    sprite(ctx, JACKET, CX - scene.goalW / 2 - 3, GOAL_Y - 5, c.fg);
    sprite(ctx, JACKET, CX + scene.goalW / 2 - 3, GOAL_Y - 5, c.fg);
    dotted(ctx, c.faint, { x: CX - scene.goalW / 2, y: GOAL_Y + 1 }, { x: CX + scene.goalW / 2, y: GOAL_Y + 1 }, 3);
    return;
  }
  ctx.fillStyle = c.faint;
  for (let i = 0; i < 60; i++) ctx.fillRect((i * 47) % VIEW_W, 44 + ((i * 31) % 56), 1, 1); // concrete grain
  const line = (a, b) => dotted(ctx, c.fg, a, b, 1);
  line({ x: 6, y: GOAL_Y + 1 }, { x: 104, y: GOAL_Y + 1 });
  line({ x: 30, y: GOAL_Y + 1 }, { x: 16, y: 72 });
  line({ x: 80, y: GOAL_Y + 1 }, { x: 94, y: 72 });
  line({ x: 16, y: 72 }, { x: 94, y: 72 });
  goal(ctx, c, scene);
  if (sceneIndex === 2) {
    [10, 100].forEach((x) => {
      ctx.fillStyle = c.fg;
      ctx.fillRect(x, 14, 2, 56);
      ctx.fillRect(x - 3, 10, 8, 4);
      halo(ctx, x + 1, 12, 11, c.soft);
      ctx.fillStyle = c.bg;
      ctx.fillRect(x - 2, 11, 6, 2);
    });
  }
}

export function drawKick(ctx, run, pal) {
  const night = run.scene === 2;
  const c = night
    ? { bg: pal.ink, fg: pal.surface, soft: pal.soft, faint: pal.soft }
    : { bg: pal.paper, fg: pal.ink, soft: pal.soft, faint: pal.faint };
  const scene = SCENES[run.scene];
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  scenery(ctx, c, run.scene);

  // approach and penalty spot
  ctx.fillStyle = c.fg;
  [[53, 88], [57, 92], [53, 96]].forEach(([x, y]) => ctx.fillRect(x, y, 2, 1));
  ctx.fillRect(BALL.x - 1, BALL.y + 4, 3, 1);

  if (scene.mover) {
    const m = scene.mover;
    sprite(ctx, PERSON, moverX(m, run.clock) - 3, m.y - 10, c.fg);
  }

  const tx = aimX(scene, run.aim);
  if (run.phase === "aim") {
    dotted(ctx, c.faint, { x: BALL.x, y: BALL.y - 4 }, { x: tx, y: GOAL_Y + 9 }, 4);
    ctx.fillStyle = c.fg;
    ctx.fillRect(Math.round(CX - scene.goalW / 2) - 1, GOAL_Y + 8, 1, 3); // post ticks
    ctx.fillRect(Math.round(CX + scene.goalW / 2), GOAL_Y + 8, 1, 3);
    for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(tx) - i, GOAL_Y + 10 + i, 1 + i * 2, 1);
    ctx.fillRect(Math.round(tx) - 4, GOAL_Y + 14, 9, 1);
  }

  let bx = BALL.x;
  let by = BALL.y;
  let size = 4;
  if (run.shot) {
    const f = Math.min(1, run.shot.t / run.shot.dur);
    bx = BALL.x + (run.shot.to.x - BALL.x) * f;
    const gy = BALL.y + (run.shot.to.y - BALL.y) * f;
    by = gy - Math.sin(Math.PI * f) * run.shot.arc;
    dotted(ctx, c.faint, { x: BALL.x, y: BALL.y }, { x: bx, y: gy }, 5); // trajectory
    ctx.fillStyle = c.soft;
    ctx.fillRect(Math.round(bx) - 1, Math.round(gy) + 1, 3, 1); // shadow
    size = gy < 50 ? 3 : 4;
  }
  ctx.fillStyle = c.fg;
  ctx.fillRect(Math.round(bx) - 2, Math.round(by) - size, size, size);
  ctx.fillStyle = c.bg;
  ctx.fillRect(Math.round(bx) - 1, Math.round(by) - size + 1, 1, 1);
}