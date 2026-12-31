import { useCallback } from "react";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { drawPacket, drawTool } from "@/lib/sill-things";

/** One of the tools, or with `packet` a packet of seeds, drawn to fill `box`. */
export default function Thing({ id, box: { w, h }, scale, packet = false, up = false }) {
  const draw = useCallback((p) => (packet ? drawPacket(p, w, h, id, { up }) : drawTool(p, w, h, id)), [id, w, h, packet, up]);
  return <Drawn w={w} h={h} scale={scale} draw={draw} />;
}
