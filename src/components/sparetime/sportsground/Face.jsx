import { useEffect, useRef } from "react";
import { Light } from "@/lib/night-drive-light";

const FACE = 72;

/** A small picture of somebody, beside their name. `draw(picture)` draws it, and has to be the same function each time. */
export default function Face({ draw, className = "h-16 w-16" }) {
  const ref = useRef(null);
  useEffect(() => {
    const picture = new Light(FACE, FACE);
    draw(picture);
    picture.show(ref.current.getContext("2d"));
  }, [draw]);
  return <canvas ref={ref} width={FACE} height={FACE} aria-hidden="true" className={`${className} shrink-0 rounded-[var(--st-radius)] bg-[#0d0d0d]`} style={{ imageRendering: "pixelated" }} />;
}
