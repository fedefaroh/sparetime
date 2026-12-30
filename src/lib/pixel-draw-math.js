import { SIZE } from "@/lib/pixel-draw-store";

// Every cell on the straight line between two cells (Bresenham), both included,
// so a fast stroke never leaves gaps between pointer samples.
export function lineCells(from, to) {
  const points = [];
  let { x, y } = from;
  const dx = Math.abs(to.x - x);
  const dy = -Math.abs(to.y - y);
  const sx = x < to.x ? 1 : -1;
  const sy = y < to.y ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    points.push({ x, y });
    if (x === to.x && y === to.y) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
  return points;
}

/** Every cell joined to `at` by its sides that is the same as it. With `only`, none unless it's that. */
export function floodCells(cells, at, only = cells[at.y * SIZE + at.x]) {
  const same = ({ x, y }) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && cells[y * SIZE + x] === only;
  if (!same(at)) return [];
  const found = [], seen = new Set([at.y * SIZE + at.x]), next = [at];
  while (next.length) {
    const { x, y } = next.pop();
    found.push({ x, y });
    for (const step of [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }]) {
      const index = step.y * SIZE + step.x;
      if (same(step) && !seen.has(index)) {
        seen.add(index);
        next.push(step);
      }
    }
  }
  return found;
}

const EXPORT_SCALE = 10; // 320 x 320, each cell an exact 10 x 10 block

// Downloads the drawing as a PNG: white background, black cells, no grid,
// focus indicator or controls. Resolves true once the download has started.
export function exportDrawingPng(cells) {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE * EXPORT_SCALE;
    canvas.height = SIZE * EXPORT_SCALE;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000000";
    for (let i = 0; i < cells.length; i += 1) {
      if (cells[i]) {
        ctx.fillRect((i % SIZE) * EXPORT_SCALE, Math.floor(i / SIZE) * EXPORT_SCALE, EXPORT_SCALE, EXPORT_SCALE);
      }
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sparetime-drawing.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      resolve(true);
    }, "image/png");
  });
}