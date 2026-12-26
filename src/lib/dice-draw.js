// The dice table drawn in pixels: felt, a wooden edge, the tray for kept dice, and dice seen
// from straight above, turning over as they roll.
import { HALF, TABLE, sidesUp } from "./dice-table.js";
import { makePen } from "./lastkick-pen.js";

const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
const APART = 0.52; // how far pips sit from the middle
const PIP = 0.215;

function drawFelt(ctx, { ink, soft, faint, surface }, tray) {
  const p = makePen(ctx, { fg: ink, mid: soft, low: faint, lit: surface, on: surface });
  const { width, height } = TABLE;
  p.rect(0, 0, width, height, ink);
  p.rect(1, 1, width - 2, height - 2, soft);
  for (let x = 6; x < width - 6; x += 17) { p.rect(x, 2, 9, 1, ink); p.rect(x + 5, height - 3, 9, 1, ink); }
  p.rect(4, 4, width - 8, height - 8, ink);
  p.rect(5, 5, width - 10, height - 10, faint);
  p.fill(5, 5, width - 10, height - 10, soft, 6);
  p.rect(5, 5, width - 10, 2, soft); // the edge's shadow
  p.rect(5, 5, 2, height - 10, soft);
  if (!tray) return;
  const top = height - TABLE.tray;
  p.rect(4, top - 1, width - 8, 1, ink);
  p.rect(5, top, width - 10, TABLE.tray - 5, surface);
  p.fill(5, top, width - 10, TABLE.tray - 5, soft, 4);
}

function drawDie(ctx, die, { ink, soft, faint, surface }) {
  const size = HALF * (1 + die.z / 110);
  const cx = die.x;
  const cy = die.y - die.z * 0.5;
  for (const { side, n, u, v } of sidesUp(die)) {
    const area = u[0] * v[1] - u[1] * v[0];
    if (Math.abs(area) < 0.03) continue;
    const mx = cx + n[0] * size;
    const my = cy + n[1] * size;
    const wide = (Math.abs(u[0]) + Math.abs(v[0])) * size;
    const tall = (Math.abs(u[1]) + Math.abs(v[1])) * size;
    const flat = n[2] > 0.985;
    for (let y = Math.floor(my - tall); y <= my + tall; y += 1) for (let x = Math.floor(mx - wide); x <= mx + wide; x += 1) {
      const dx = (x + 0.5 - mx) / size;
      const dy = (y + 0.5 - my) / size;
      const a = (dx * v[1] - dy * v[0]) / area;
      const b = (dy * u[0] - dx * u[1]) / area;
      const [across, down] = [Math.abs(a), Math.abs(b)];
      if (across > 1 || down > 1 || (flat && across + down > 1.82)) continue;
      const edge = across > 0.92 || down > 0.92 || (flat && across + down > 1.7);
      const pip = die.face !== null && PIPS[side].some(([i, j]) => (a - i * APART) ** 2 + (b - j * APART) ** 2 < PIP * PIP);
      ctx.fillStyle = edge || pip ? ink : n[2] > 0.72 ? surface : n[2] > 0.4 || (x + y) % 2 ? faint : soft;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/** Draws the table and everything on it. The felt is kept, since only the dice move. */
export function makeTablePainter() {
  let felt = null;
  let made = "";
  return (ctx, palette, dice, tray) => {
    const look = [palette.ink, palette.soft, palette.faint, palette.surface, tray].join();
    if (look !== made) {
      felt = document.createElement("canvas");
      felt.width = TABLE.width;
      felt.height = TABLE.height;
      drawFelt(felt.getContext("2d"), palette, tray);
      made = look;
    }
    ctx.drawImage(felt, 0, 0);
    const lowest = [...dice].sort((a, b) => a.z - b.z);
    ctx.fillStyle = palette.ink;
    for (const die of lowest) { // shadows, further off the higher a die is
      const away = 2 + die.z * 0.5;
      const reach = HALF + 1;
      for (let y = -reach; y <= reach; y += 1) for (let x = -reach; x <= reach; x += 1) {
        const px = Math.round(die.x + away + x);
        const py = Math.round(die.y + away + y);
        if ((px + py) % 2 === 0 && x * x + y * y < reach * reach * 1.25) ctx.fillRect(px, py, 1, 1);
      }
    }
    lowest.forEach((die) => drawDie(ctx, die, palette));
  };
}
