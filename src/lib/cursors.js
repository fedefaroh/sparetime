// The mouse pointers. Each is a 32px pixel image with the spot that does the pointing (the ones in
// public/cursors are drawn in scripts/art/cursors.mjs); System leaves the browser's own in place.
export const CURSORS = {
  arrow: { label: "Pixel Arrow", image: "/cursors/arrow.png", hotspot: [1, 1] },
  hand: { label: "Pixel Hand", image: "/cursors/hand.png", hotspot: [11, 1] },
  plane: { label: "Paper Plane", image: "/cursors/plane.png", hotspot: [1, 1] },
  pencil: { label: "Pencil", image: "/cursors/pencil.png", hotspot: [2, 2] },
  feather: { label: "Feather", image: "/cursors/feather.png", hotspot: [1, 1] },
  system: { label: "System Cursor", image: "/cursors/arrow.png", hotspot: [1, 1] },
};

export const CURSOR_IDS = Object.keys(CURSORS);
export const DEFAULT_CURSOR = "arrow";
export const DEFAULT_TRAIL = true;

/** Value for the --st-cursor token; null for System (the sitewide rule is switched off). */
export function cursorToken(id) {
  if (id === "system") return null;
  const { image, hotspot } = CURSORS[id];
  return `url("${image}") ${hotspot[0]} ${hotspot[1]}, default`;
}
