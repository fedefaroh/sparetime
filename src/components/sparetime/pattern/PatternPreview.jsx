import { useLayoutEffect, useRef } from "react";
import { SIDE } from "@/lib/pattern-math";

/** The paper coming off the roller, printed all over by the same cells as the saved picture. `print` is how many drawn pixels a cell takes. */
export default function PatternPreview({ pixels, box, print, mode, style }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    [canvas.width, canvas.height] = [box.w, box.h];
    const context = canvas.getContext("2d");
    if (!context) return;
    const image = context.createImageData(box.w, box.h), target = new Uint32Array(image.data.buffer);
    for (let y = 0; y < box.h; y += 1) for (let x = 0; x < box.w; x += 1) target[y * box.w + x] = pixels[(Math.floor(y / print) % SIDE) * SIDE + (Math.floor(x / print) % SIDE)] ? 0xff000000 : 0xffffffff;
    context.putImageData(image, 0, 0);
  }, [pixels, box, print]);
  return <canvas ref={ref} role="img" aria-label={`The pattern, printed: ${mode}`} className="block bg-white [image-rendering:pixelated]" style={style} />;
}
