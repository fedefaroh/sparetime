import { useCallback, useContext } from "react";
import { RoomScale } from "@/components/sparetime/room/RoomScale";
import { useArt } from "@/hooks/useArt";
import { cleanPicture, drawnPicture } from "@/lib/bulletin";
import { GRAYS, PICTURE, drawPicture } from "@/lib/bulletin-art";
import { drawPostmark, drawStamp } from "@/lib/bulletin-paper";
import { PORTRAIT, PORTRAITS } from "@/lib/bulletin-portraits";
import { unpacked } from "@/lib/bulletin-shares";
import { paintPiece } from "@/lib/piece";

const SIDE = 32;
/** How many of its own pixels across a picture is. The older ones are smaller, and hang in a mount. */
export const sideOf = (id) => (drawnPicture(id) ? SIDE : PORTRAITS[cleanPicture(id)] ? PORTRAIT : PICTURE);

function paint(ctx, id, t) {
  const cells = drawnPicture(id);
  if (cells) {
    ctx.fillStyle = GRAYS.surface;
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.fillStyle = GRAYS.ink;
    unpacked(cells).forEach((on, i) => on && ctx.fillRect(i % SIDE, Math.floor(i / SIDE), 1, 1));
  } else if (PORTRAITS[id]) {
    const image = ctx.createImageData(PORTRAIT, PORTRAIT);
    PORTRAITS[id](t).pixels.forEach((gray, i) => image.data.set([gray, gray, gray, 255], i * 4));
    ctx.putImageData(image, 0, 0);
  } else drawPicture(ctx, GRAYS, id, t);
}

/** A profile picture, as large as what holds it. Decorative: the person's name is always beside it. `fine` is for one drawn a pixel for a pixel. */
export default function Picture({ id, alive = false, fine = false }) {
  const scene = cleanPicture(id), side = sideOf(scene);
  const ref = useArt(useCallback((ctx, _palette, t) => paint(ctx, scene, t), [scene]), alive);
  return <canvas key={side} ref={ref} aria-hidden="true" width={side} height={side} className="st-picture" data-fine={fine || side === SIDE || undefined} />;
}

const STAMP = 28;
const paper = drawStamp(STAMP), mark = drawPostmark(23);
const stampRef = (canvas) => canvas && paintPiece(canvas, paper);
const markRef = (canvas) => canvas && paintPiece(canvas, mark);
/** The same picture on a stamp, for whoever put a paper up. `posted` has been through the mail. */
export function Stamp({ id, posted = false, large = false }) {
  const scale = useContext(RoomScale) ?? 2;
  return (
    <span aria-hidden="true" className="st-stamp" style={{ "--stamp": `${STAMP * scale * (large ? 1.5 : 1)}px` }}>
      <canvas ref={stampRef} /><Picture id={id} />{posted ? <canvas ref={markRef} className="st-postmark" /> : null}
    </span>
  );
}
