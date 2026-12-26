import { PICTURE_SIZE, findPicture, pathOf } from "@/lib/bulletin-pictures";

/** One of the twelve profile pictures. Decorative: the person's name is always beside it. */
export default function Picture({ id, size = 48 }) {
  const picture = findPicture(id);
  return (
    <svg
      aria-hidden="true"
      viewBox={`-1 -1 ${PICTURE_SIZE + 2} ${PICTURE_SIZE + 2}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className="shrink-0 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)]"
    >
      <path d={pathOf(picture, "+")} fill="var(--st-ink-soft)" opacity="0.55" />
      <path d={pathOf(picture, "#")} fill="var(--st-ink)" />
    </svg>
  );
}
