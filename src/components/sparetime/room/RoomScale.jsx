import { createContext, useContext } from "react";
import { useSize } from "@/hooks/use-size";

/** How many CSS pixels wide a drawn pixel is in this room, or null outside one. */
export const RoomScale = createContext(null);

/** How big to draw a small picture on the canvas `ref`: `usual` ([w, h]), or in a room exactly as many of its pixels as there's room for. */
export function useDrawnSize(ref, usual) {
  const scale = useContext(RoomScale);
  const size = useSize(ref);
  if (!scale || !size?.width) return usual;
  const width = Math.max(40, Math.round(size.width / scale));
  return [width, Math.round((width * usual[1]) / usual[0])];
}
