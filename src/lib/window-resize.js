// CSS-pixel dimensions. Defaults stay unchanged; limits apply to user resizing.
const workspace = { minWidth: 360, minHeight: 280, maxWidth: 1200, maxHeight: 1000 };
const compact = { minWidth: 340, minHeight: 200, maxWidth: 800, maxHeight: 720 };
const media = { minWidth: 360, minHeight: 220, maxWidth: 1080, maxHeight: 900 };
const game = { minWidth: 360, minHeight: 260, maxWidth: 1000, maxHeight: 900 };
export const WINDOW_PROFILES = {
  Notes: workspace, Internet: workspace, Calendar: workspace, "Pixel Draw": workspace,
  "More Programs": workspace, "Signal Room": workspace, "Pattern Maker": workspace,
  Calculator: { ...compact, minHeight: 340 }, Clock: compact, Radio: compact, Settings: compact,
  Camera: media, Video: media, "Photo Booth": media,
  "Tic-Tac-Toe": game, Mothlight: game, "Last Kick": game, "Window Test": workspace, Sparetime: compact,
};
export const windowProfile = (title) => WINDOW_PROFILES[title] ?? workspace;
const clamp = (n, lo, hi) => Math.min(Math.max(n, lo), hi);

// Clamp a previously resized box when the viewport itself changes.
export function fitWindowBox(box, bounds, limits) {
  const width = Math.min(box.width, limits.maxWidth, bounds.width);
  const height = Math.min(box.height, limits.maxHeight, bounds.height);
  return { x: clamp(box.x, 0, bounds.width - width), y: clamp(box.y, 0, bounds.height - height), width, height };
}

// Keep the opposite edge anchored. An initially short intrinsic window must
// not jump on first use; the profile minimum applies once it has grown.
function axis(start, size, delta, near, far, available, min, max) {
  if (!near && !far) return [start, size];
  const room = near ? start + size : available - start;
  const ceiling = Math.min(Math.max(max, size), room);
  const floor = Math.min(min, size, ceiling);
  const next = clamp(size + (near ? -delta : delta), floor, ceiling);
  return [near ? start + size - next : start, next];
}
export function resizeWindowBox(box, direction, dx, dy, bounds, limits) {
  const [x, width] = axis(box.x, box.width, dx, direction.includes("w"), direction.includes("e"), bounds.width, limits.minWidth, limits.maxWidth);
  const [y, height] = axis(box.y, box.height, dy, direction.includes("n"), direction.includes("s"), bounds.height, limits.minHeight, limits.maxHeight);
  return { x, y, width, height };
}
