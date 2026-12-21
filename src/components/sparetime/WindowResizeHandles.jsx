const DIRECTIONS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];

export default function WindowResizeHandles({ handlers }) {
  return DIRECTIONS.map(direction => (
    <span key={direction} aria-hidden="true" data-window-resize={direction} {...handlers(direction)} />
  ));
}
