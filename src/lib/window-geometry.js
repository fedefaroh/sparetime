// Coordinates are CSS pixels relative to the original (unmoved) frame.
// Keep the whole frame inside the visible area when it fits, and keep its
// title edge recoverable even when an exceptionally short viewport cannot fit it.
export function clampWindowOffset(offset, frame, bounds) {
  const clamp = (value, min, max) => max < min ? min : Math.min(max, Math.max(min, value));
  return {
    x: clamp(offset.x, bounds.left - frame.left, bounds.right - frame.right),
    y: clamp(offset.y, bounds.top - frame.top, bounds.bottom - frame.bottom),
  };
}

export function panelPlacement(header, bounds, preferredHeight = 240) {
  const below = Math.max(0, bounds.bottom - header.bottom - 4);
  const above = Math.max(0, header.top - bounds.top - 4);
  const upward = below < preferredHeight && above > below;
  return { upward, maxHeight: Math.min(preferredHeight, upward ? above : below) };
}

// Small, recoverable guard for repeated activation while the route changes.
export function acceptWindowAction(last, now, delay = 600) {
  return last == null || now - last >= delay;
}
