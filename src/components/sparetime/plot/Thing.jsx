import { useEffect, useRef } from "react";
import { M, MATS } from "@/lib/plot-land";
import { icon } from "@/lib/plot-tiles";

const flat = (m) => Boolean(m.stages || m.thing || ["grass", "daisies", "door", "ladder"].includes(m.id));

/** A small picture of one thing: a block from above one corner, or the thing itself. */
export default function Thing({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    const m = MATS[M[id]];
    icon(ref.current, m.tiles, flat(m));
  }, [id]);
  return <canvas ref={ref} width={64} height={64} aria-hidden="true" />;
}
