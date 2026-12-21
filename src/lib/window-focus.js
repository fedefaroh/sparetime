const SELECTOR = 'a[href], area[href], button, input, select, textarea, summary, [contenteditable="true"], [tabindex]';

export function getTabStops(scope) {
  return Array.from(scope.querySelectorAll(SELECTOR)).filter((node) =>
    node.tabIndex >= 0 && !node.matches(':disabled, input[type="hidden"]') &&
    !node.closest('[hidden], [inert], [aria-hidden="true"]') &&
    node.getClientRects().length > 0 && getComputedStyle(node).visibility === "visible"
  ).sort((a, b) => (a.tabIndex || Infinity) - (b.tabIndex || Infinity));
}

// Returning null lets native Tab navigation proceed. Start from the dialog
// itself (including Shift+Tab) and wrap only at a real, visible boundary.
export function tabDestination(stops, active, backwards, scope) {
  if (!stops.length) return scope;
  const index = stops.indexOf(active);
  if (index < 0) return backwards ? stops.at(-1) : stops[0];
  if (backwards && index === 0) return stops.at(-1);
  if (!backwards && index === stops.length - 1) return stops[0];
  return null;
}
