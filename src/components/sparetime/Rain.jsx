/** Rain on the glass: sparse pixel drops. Falls in hard steps only when `falling`. Hidden from screen readers. */
export default function Rain({ falling = false }) {
  return (
    <span
      aria-hidden="true"
      className={falling ? "st-glass st-glass-falling pointer-events-none absolute inset-0" : "st-glass pointer-events-none absolute inset-0"}
    />
  );
}