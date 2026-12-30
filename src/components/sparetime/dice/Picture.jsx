import { useLayoutEffect, useRef } from "react";

/**
 * A picture `box` big, kept drawn by `paint(target, time)`, which returns whether it's still moving. While it moves it's
 * drawn thirty times a second, and otherwise `idle` times (0 for not at all). Nothing is drawn while the page is hidden.
 */
export default function Picture({ box, scale, paint, idle = 0, still = false }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const canvas = ref.current, context = canvas.getContext("2d");
    if (!context) return undefined;
    [canvas.width, canvas.height] = [box.w, box.h];
    const image = context.createImageData(box.w, box.h), target = new Uint32Array(image.data.buffer);
    const show = () => { const moving = paint(target, performance.now()); context.putImageData(image, 0, 0); return moving; };
    let moving = show(), at = 0;
    if (still || (!moving && !idle)) return undefined;
    let frame = requestAnimationFrame(function tick(time) {
      if (!moving && !idle) return;
      frame = requestAnimationFrame(tick);
      if (document.hidden || time - at < (moving ? 32 : 1000 / idle) - 4) return;
      at = time;
      moving = show();
    });
    return () => cancelAnimationFrame(frame);
  }, [box.w, box.h, paint, idle, still]);
  return <canvas ref={ref} aria-hidden="true" style={{ display: "block", width: box.w * scale, height: box.h * scale, imageRendering: "pixelated" }} />;
}
