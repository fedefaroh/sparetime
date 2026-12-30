import { useLayoutEffect, useRef } from "react";
import { CLEAR, SHADOW } from "@/lib/journal-art";
import { opaque } from "@/lib/joinery";

const SHADE = 0x5c000000; // black, a third there

/**
 * One drawn thing, a pixel for a pixel. `draw(moment, n)` gives it as it is then. With `every`, in milliseconds, it goes on
 * keeping time by itself, except while the page is hidden; without, it's drawn again when `now` or `draw` changes.
 */
export default function Instrument({ draw, scale, every = 0, now = 0, className = "" }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const canvas = ref.current, context = canvas.getContext("2d");
    if (!context) return undefined;
    let image = null, n = 0;
    const paint = () => {
      const piece = draw(every ? Date.now() : now, n);
      n += 1;
      if (!image || image.width !== piece.width || image.height !== piece.height) {
        [canvas.width, canvas.height] = [piece.width, piece.height];
        canvas.style.width = `${piece.width * scale}px`;
        canvas.style.height = `${piece.height * scale}px`;
        image = context.createImageData(piece.width, piece.height);
      }
      const target = new Uint32Array(image.data.buffer);
      piece.pixels.forEach((gray, i) => { target[i] = gray === CLEAR ? 0 : gray === SHADOW ? SHADE : opaque(gray); });
      context.putImageData(image, 0, 0);
    };
    paint();
    if (!every) return undefined;
    const timer = setInterval(() => !document.hidden && paint(), every);
    return () => clearInterval(timer);
  }, [draw, scale, every, now]);
  return <canvas ref={ref} aria-hidden="true" width="0" height="0" className={`st-vera-art ${className}`} />;
}
