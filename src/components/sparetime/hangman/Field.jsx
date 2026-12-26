import { useCallback } from "react";
import { useArt } from "@/hooks/useArt";
import { FIELD, drawField } from "@/lib/hangman-draw";

const PIECES = ["", "his head", "his coat", "one arm", "both arms", "his trousers", "his hat"];

/** Said with each miss, so the picture isn't the only place it shows. */
export const pieceOf = (misses) => PIECES[misses];

export default function Field({ misses, crows, status }) {
  const draw = useCallback((ctx, palette, t) => drawField(ctx, palette, { misses, crows, status }, t), [misses, crows, status]);
  const ref = useArt(draw, true);
  const him = misses === 0 ? "an empty post" : misses === 6 ? "a finished scarecrow" : `a scarecrow, ${misses} of 6 pieces up`;
  const them = !crows ? "no crows yet" : `${crows} ${crows === 1 ? "crow" : "crows"} ${{ won: "in the corn", lost: "flying away", playing: "on the fence" }[status]}`;
  return <canvas ref={ref} width={FIELD.width} height={FIELD.height} role="img" aria-label={`A cornfield with ${him}, and ${them}.`} className="st-field-art" />;
}
