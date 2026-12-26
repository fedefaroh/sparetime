import { useCallback, useEffect, useRef } from "react";
import { useMistedGlass } from "@/hooks/useMistedGlass";
import { createGlass } from "@/lib/misted-glass";

const WIDTH = 160;
const HEIGHT = 120;

/** The drawn pixels of a cover, back from its picture. */
function graysOf(image) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
  const { data } = ctx.getImageData(0, 0, WIDTH, HEIGHT);
  return Uint8Array.from({ length: WIDTH * HEIGHT }, (_, i) => data[i * 4]);
}

/** An app's cover under a thin mist that clears where it is wiped. Until it can be drawn, the plain cover. */
export default function MistedCover({ src, moving }) {
  const imageRef = useRef(null);
  const canvasRef = useRef(null);
  const glassRef = useRef(null);
  const wake = useRef(() => {});

  useEffect(() => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    let frame = 0;
    let gone = false;
    const begin = () => {
      const ctx = gone ? null : canvas.getContext("2d");
      if (!ctx) return;
      const glass = createGlass({ width: WIDTH, height: HEIGHT, gray: graysOf(image), mist: 150, full: 0.62, back: 14, reach: 15 });
      const picture = ctx.createImageData(WIDTH, HEIGHT);
      const target = new Uint32Array(picture.data.buffer);
      const paint = () => {
        glass.paint(target);
        ctx.putImageData(picture, 0, 0);
      };
      let last = 0;
      const tick = (time) => {
        const busy = moving && glass.step(Math.min(50, time - (last || time)) / 1000);
        last = time;
        paint();
        frame = busy ? requestAnimationFrame(tick) : 0;
      };
      glassRef.current = { glass, canvas };
      wake.current = () => {
        if (frame) return;
        last = 0;
        frame = requestAnimationFrame(tick);
      };
      paint();
      canvas.dataset.ready = "true";
    };
    image.decode().then(begin, () => {}); // a cover that can't be fetched is left out, its name stays
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      glassRef.current = null;
      wake.current = () => {};
    };
  }, [src, moving]);

  const current = useCallback(() => glassRef.current, []);
  const onWipe = useCallback(() => wake.current(), []);
  const wiping = useMistedGlass(current, { onWipe });

  return (
    <span className="st-entrance-cover" {...wiping}>
      <img ref={imageRef} src={src} alt="" width={640} height={480} draggable={false} />
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-hidden="true" />
    </span>
  );
}
