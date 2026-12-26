// The mouse pointers. Each is a 32px pixel image with the spot that does the pointing (the ones in
// public/cursors are drawn in scripts/art/cursors.mjs); System leaves the browser's own in place.
const ARROW_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 16 16' shape-rendering='crispEdges'>" +
  "<path fill='#12110f' d='M0 0h1v1H0zM0 1h2v1H0zM0 2h3v1H0zM0 3h4v1H0zM0 4h5v1H0zM0 5h6v1H0zM0 6h7v1H0zM0 7h8v1H0zM0 8h9v1H0zM0 9h10v1H0zM0 10h7v1H0zM0 11h3v1H0zM4 11h4v1H4zM0 12h2v1H0zM4 12h4v1H4zM0 13h1v1H0zM5 13h4v1H5zM5 14h4v1H5zM6 15h2v1H6z'/>" +
  "<path fill='#fbf8f0' d='M1 2h1v1H1zM1 3h2v1H1zM1 4h3v1H1zM1 5h4v1H1zM1 6h5v1H1zM1 7h6v1H1zM1 8h7v1H1zM1 9h5v1H1zM1 10h2v1H1zM4 10h2v1H4zM1 11h1v1H1zM5 11h2v1H5zM5 12h2v1H5zM6 13h2v1H6zM6 14h2v1H6z'/>" +
  "</svg>";

export const ARROW_URL = `data:image/svg+xml,${encodeURIComponent(ARROW_SVG)}`;

export const CURSORS = {
  hand: { label: "Pixel Hand", image: "/cursors/hand.png", hotspot: [11, 1] },
  arrow: { label: "Pixel Arrow", image: ARROW_URL, hotspot: [1, 1] },
  plane: { label: "Paper Plane", image: "/cursors/plane.png", hotspot: [1, 1] },
  pencil: { label: "Pencil", image: "/cursors/pencil.png", hotspot: [2, 2] },
  feather: { label: "Feather", image: "/cursors/feather.png", hotspot: [1, 1] },
  system: { label: "System Cursor", image: ARROW_URL, hotspot: [1, 1] },
};

export const CURSOR_IDS = Object.keys(CURSORS);
export const DEFAULT_CURSOR = "hand";

/** Value for the --st-cursor token; null for System (the sitewide rule is switched off). */
export function cursorToken(id) {
  if (id === "system") return null;
  const { image, hotspot } = CURSORS[id];
  return `url("${image}") ${hotspot[0]} ${hotspot[1]}, default`;
}