// The sky out of a window somewhere else, by the part of the day there.
const SKIES = {
  morning: { sky: "#8f8f8f", ground: "#4d4d4d", dots: "M6 7h4v1h-4zM5 8h6v1H5z", dot: "#f7f7f7" },
  day: { sky: "#d9d9d9", ground: "#8a8a8a", dots: "M10 2h2v1h1v2h-1v1h-2V5H9V3h1zM2 4h3v1H2zM3 3h1v1H3z", dot: "#ffffff" },
  evening: { sky: "#5c5c5c", ground: "#2b2b2b", dots: "M5 8h6v1H5zM12 2h1v1h-1z", dot: "#d9d9d9" },
  night: { sky: "#1f1f1f", ground: "#0f0f0f", dots: "M10 2h2v1h-2zM11 3h2v2h-2zM10 5h2v1h-2zM3 3h1v1H3zM6 5h1v1H6zM2 7h1v1H2z", dot: "#f7f7f7" },
};

export default function SkyPane({ part }) {
  const { sky, ground, dots, dot } = SKIES[part];
  return (
    <svg viewBox="0 0 16 12" aria-hidden="true" shapeRendering="crispEdges" className="h-9 w-12 shrink-0 rounded-[2px] border border-[var(--st-border-strong)]">
      <path fill={sky} d="M0 0h16v12H0z" />
      <path fill={dot} d={dots} />
      <path fill={ground} d="M0 9h16v3H0z" />
    </svg>
  );
}
