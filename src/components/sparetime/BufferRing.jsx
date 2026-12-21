import { RING_DOTS, RING_SIZE_PX } from "@/lib/entrance-transition";

const DOT = 6;
const RADIUS = (RING_SIZE_PX - DOT) / 2;
const TAIL = [1, 0.85, 0.7, 0.55, 0.42, 0.3, 0.2, 0.12]; // head, then the fading tail

/** The sharp pixel ring shown while the desktop loads. Hidden from screen readers. */
export default function BufferRing({ head }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      style={{ width: RING_SIZE_PX, height: RING_SIZE_PX }}
    >
      {Array.from({ length: RING_DOTS }, (_, i) => {
        const angle = (i / RING_DOTS) * 2 * Math.PI - Math.PI / 2;
        const behind = (head - i + RING_DOTS) % RING_DOTS;
        return (
          <span
            key={i}
            className="absolute bg-[var(--st-ink)]"
            style={{
              width: DOT,
              height: DOT,
              left: Math.round(RADIUS + RADIUS * Math.cos(angle)),
              top: Math.round(RADIUS + RADIUS * Math.sin(angle)),
              opacity: TAIL[behind] ?? 0,
            }}
          />
        );
      })}
    </div>
  );
}