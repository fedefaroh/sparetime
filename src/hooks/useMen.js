import { useMemo } from "react";
import { MEN, menSheet } from "@/lib/chess-men";

/** The men drawn for squares `size` across. Gives the style that shows one, `size` times `scale` CSS pixels each way. */
export function useMen(size, scale) {
  return useMemo(() => {
    const { w, h, pixels } = menSheet(size), canvas = Object.assign(document.createElement("canvas"), { width: w, height: h }), context = canvas.getContext("2d");
    if (context) { const image = context.createImageData(w, h); new Uint32Array(image.data.buffer).set(pixels); context.putImageData(image, 0, 0); }
    const backgroundImage = context ? `url(${canvas.toDataURL()})` : "none", side = size * scale;
    return (type, color) => ({ width: side, height: side, backgroundImage, backgroundSize: `${side * 6}px ${side * 2}px`, backgroundPosition: `${-MEN.indexOf(type) * side}px ${color === "w" ? 0 : -side}px` });
  }, [size, scale]);
}
