/** How far a price moved, said and not only drawn. */
export default function Change({ percent, className = "" }) {
  const by = Math.abs(percent).toFixed(1);
  const way = by === "0.0" ? "same" : percent > 0 ? "up" : "down";
  if (way === "same") return <span className={className}>No change</span>;
  return (
    <span className={`whitespace-nowrap tabular-nums ${className}`}>
      <span aria-hidden="true">{way === "up" ? "▲" : "▼"} {by}%</span>
      <span className="sr-only">{way} {by} percent</span>
    </span>
  );
}
