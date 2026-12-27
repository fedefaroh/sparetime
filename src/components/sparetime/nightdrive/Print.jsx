import { useEffect, useMemo, useRef } from "react";
import { useOpened } from "@/components/sparetime/nightdrive/useOpened";
import { showTones } from "@/lib/night-drive-light";
import { frameOf } from "@/lib/night-drive-shoot";

/** A kept photograph. `label` says what it is, or it's left for what's around it to say. */
export default function Print({ print, label = null, className = "" }) {
  const ref = useRef(null);
  const [picture] = useOpened(useMemo(() => [print], [print]));
  const [, , width, height] = frameOf(print.shot.frame);
  useEffect(() => {
    if (picture) showTones(ref.current.getContext("2d"), picture);
  }, [picture]);
  if (picture === null) return <span className={`grid place-items-center p-2 text-center text-sm text-[#f3f3f3] ${className}`}>This one is damaged.</span>;
  return <canvas ref={ref} width={width} height={height} role={label ? "img" : undefined} aria-label={label ?? undefined} aria-hidden={label ? undefined : "true"} className={className} />;
}
