import { useCallback } from "react";
import { useArt } from "@/hooks/useArt";
import { cleanPicture } from "@/lib/bulletin";
import { PICTURE, drawPicture } from "@/lib/bulletin-art";

/** A profile picture. Decorative: the person's name is always beside it. */
export default function Picture({ id, size = 48, alive = false }) {
  const scene = cleanPicture(id);
  const ref = useArt(useCallback((ctx, palette, t) => drawPicture(ctx, palette, scene, t), [scene]), alive);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      width={PICTURE}
      height={PICTURE}
      className="block shrink-0 rounded-[var(--st-radius)] border border-[var(--st-border-strong)]"
      style={{ width: size, height: size, imageRendering: "pixelated" }}
    />
  );
}
