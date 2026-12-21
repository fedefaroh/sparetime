/**
 * Pixel rain on the dark display, kept from Phase 1C and reused by the home
 * workspace and the entrance. Falls slowly in hard steps when `falling`
 * (never with reduced motion). Hidden from screen readers.
 */
export default function Rain({ falling = false }) {
  return (
    <span
      aria-hidden="true"
      className={`st-glass st-glass-display pointer-events-none absolute inset-0 ${falling ? "st-glass-falling" : ""}`}
    />
  );
}