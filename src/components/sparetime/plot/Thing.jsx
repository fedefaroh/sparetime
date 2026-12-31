import { useEffect, useRef } from "react";
import { pictureOf } from "@/lib/plot-items";
import { icon } from "@/lib/plot-tiles";

/** A small picture of one thing: a block from above one corner, or the thing itself. */
export default function Thing({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    const { tiles, flat } = pictureOf(id);
    icon(ref.current, tiles, flat);
  }, [id]);
  return <canvas ref={ref} width={64} height={64} aria-hidden="true" className="st-plot-thing" />;
}
