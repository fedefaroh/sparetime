import { useEffect, useRef } from "react";
import { paintSprig } from "@/lib/windowsill-draw";

/** One plant, full grown, on paper. `faint` is a page with nothing pressed on it yet. */
export default function Sprig({ kind, faint = false }) {
  const ref = useRef(null);
  useEffect(() => paintSprig(ref.current.getContext("2d"), kind, faint), [kind, faint]);
  return <canvas ref={ref} width={60} height={84} aria-hidden="true" className="st-sprig" />;
}
