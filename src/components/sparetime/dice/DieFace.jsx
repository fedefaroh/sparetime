// Pip positions on a 3 by 3 grid, by face.
const PIPS = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

/** One die. With no face yet it is blank. Decorative: the result is also given as text. */
export default function DieFace({ face }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="h-20 w-20 text-[var(--st-ink)]">
      <rect x="1" y="1" width="62" height="62" rx="8" fill="var(--st-field)" stroke="var(--st-border-strong)" />
      {(PIPS[face] ?? []).map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={16 + x * 16} cy={16 + y * 16} r="5.5" fill="currentColor" />
      ))}
    </svg>
  );
}
