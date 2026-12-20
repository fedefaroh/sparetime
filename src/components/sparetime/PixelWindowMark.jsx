/**
 * The Sparetime mark: an original four-pane pixel window with a few rain marks.
 * Drawn on a 32 unit grid so every edge stays crisp at any size.
 */
export default function PixelWindowMark({ size = 56, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <g fill="currentColor">
        {/* rain */}
        <rect x="9" y="2" width="1" height="3" />
        <rect x="13" y="4" width="1" height="2" />
        <rect x="19" y="1" width="1" height="3" />
        <rect x="23" y="4" width="1" height="2" />
        {/* frame */}
        <rect x="6" y="8" width="20" height="2" />
        <rect x="6" y="22" width="20" height="2" />
        <rect x="6" y="10" width="2" height="12" />
        <rect x="24" y="10" width="2" height="12" />
        {/* four panes */}
        <rect x="15" y="10" width="2" height="12" />
        <rect x="8" y="15" width="16" height="2" />
      </g>
    </svg>
  );
}