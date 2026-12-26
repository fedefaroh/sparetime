import { useCallback } from "react";
import { useArt } from "@/hooks/useArt";
import { ABOUT_PICTURE, PICTURE, drawPicture } from "@/lib/internet-draw";
import { isOpenAt } from "@/lib/internet-web";

const OPEN = { tern: { from: 17, to: 2 }, wren: { from: 10, to: 18 } };

/** The drawing at the top of a site: it knows whether it is dark, and whether anybody is in. */
export default function SitePicture({ id, now }) {
  const dark = Boolean(now) && isOpenAt({ from: 19, to: 7 }, now);
  const open = Boolean(now) && Object.hasOwn(OPEN, id) && isOpenAt(OPEN[id], now);
  const draw = useCallback((ctx, palette, t) => drawPicture(ctx, palette, id, t, { dark, open }), [id, dark, open]);
  const ref = useArt(draw, true);
  return <canvas ref={ref} width={PICTURE.width} height={PICTURE.height} role="img" aria-label={ABOUT_PICTURE[id]} className="st-site-picture" />;
}
