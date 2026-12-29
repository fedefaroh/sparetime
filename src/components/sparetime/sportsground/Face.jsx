import { useEffect, useRef } from "react";
import { Light } from "@/lib/night-drive-light";

const FACE = 72;

/** A small picture of somebody, beside their name. `draw(picture)` draws it, and has to be the same function each time. */
export default function Face({ draw }) {
  const ref = useRef(null);
  useEffect(() => {
    const picture = new Light(FACE, FACE);
    draw(picture);
    picture.show(ref.current.getContext("2d"));
  }, [draw]);
  return <canvas ref={ref} width={FACE} height={FACE} aria-hidden="true" className="st-sport-portrait" />;
}
