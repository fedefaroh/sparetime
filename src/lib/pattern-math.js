// Pattern Maker's one pattern calculation. The live preview and the PNG export
// both use patternPixels, so they can never disagree.
export const TILE = 8;
export const GRID = 4; // 4 x 4 tiles
export const SIDE = TILE * GRID; // 32 pixels
export const EXPORT_SCALE = 10; // 320 x 320
const LAST = TILE - 1;

// Source cell (in the original tile) for a pixel inside one placed tile.
// Rotations are clockwise quarter-turns.
function sourceCell(mode, col, row, lx, ly) {
  if (mode === "mirror") {
    return [col % 2 ? LAST - lx : lx, row % 2 ? LAST - ly : ly];
  }
  if (mode === "rotate") {
    const turns = [
      [0, 1], // top row: 0 and 90 degrees
      [3, 2], // bottom row: 270 and 180 degrees
    ][row % 2][col % 2];
    if (turns === 1) return [ly, LAST - lx];
    if (turns === 2) return [LAST - lx, LAST - ly];
    if (turns === 3) return [LAST - ly, lx];
  }
  return [lx, ly];
}

/** The 32 x 32 result (1 = black) for a tile and an arrangement mode. */
export function patternPixels(tile, mode) {
  const pixels = new Uint8Array(SIDE * SIDE);
  for (let y = 0; y < SIDE; y += 1) {
    for (let x = 0; x < SIDE; x += 1) {
      const [sx, sy] = sourceCell(mode, Math.floor(x / TILE), Math.floor(y / TILE), x % TILE, y % TILE);
      pixels[y * SIDE + x] = tile[sy * TILE + sx];
    }
  }
  return pixels;
}

/** The 8 by 8 piece of a 32 by 32 drawing whose top left corner is `at`. */
export const pieceOf = (drawing, at) => Uint8Array.from({ length: TILE * TILE }, (_, i) => drawing[(at.y + Math.floor(i / TILE)) * SIDE + at.x + (i % TILE)]);

/** Where the square goes at first: over the piece with the most edges in it, which makes the liveliest pattern. */
export function densest(drawing) {
  let best = { x: 0, y: 0 }, most = -1;
  for (let y = 0; y <= SIDE - TILE; y += 1) for (let x = 0; x <= SIDE - TILE; x += 1) {
    const piece = pieceOf(drawing, { x, y });
    let edges = 0;
    piece.forEach((on, i) => { if (i % TILE < LAST && on !== piece[i + 1]) edges += 1; if (i < TILE * LAST && on !== piece[i + TILE]) edges += 1; });
    if (edges > most) [best, most] = [{ x, y }, edges];
  }
  return best;
}

/** Draws pixels as crisp black blocks on white, `scale` canvas pixels per pixel. */
export function drawPattern(canvas, pixels, scale) {
  canvas.width = SIDE * scale;
  canvas.height = SIDE * scale;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";
  for (let i = 0; i < pixels.length; i += 1) {
    if (pixels[i]) ctx.fillRect((i % SIDE) * scale, Math.floor(i / SIDE) * scale, scale, scale);
  }
}

// Downloads sparetime-pattern.png. Resolves true once the download has started.
export function exportPatternPng(pixels) {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    drawPattern(canvas, pixels, EXPORT_SCALE);
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sparetime-pattern.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      resolve(true);
    }, "image/png");
  });
}