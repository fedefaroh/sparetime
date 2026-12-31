import { useLayoutEffect, useRef } from "react";
import { Light } from "@/lib/night-drive-light";

/** Something small drawn once, with nothing behind it: `draw(light)` on a piece `w` by `h`. Whatever it leaves alone stays clear. */
export default function Drawn({ w, h, scale, draw, className, style }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const canvas = ref.current, context = canvas.getContext("2d");
    if (!context) return;
    [canvas.width, canvas.height] = [w, h];
    const light = new Light(w, h); light.level.fill(-1);
    draw(light);
    const image = context.createImageData(w, h);
    light.onto(new Uint32Array(image.data.buffer));
    light.level.forEach((value, i) => { if (value < 0) image.data[i * 4 + 3] = 0; });
    context.putImageData(image, 0, 0);
  }, [w, h, draw]);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ display: "block", width: w * scale, height: h * scale, imageRendering: "pixelated", ...style }} />;
}
