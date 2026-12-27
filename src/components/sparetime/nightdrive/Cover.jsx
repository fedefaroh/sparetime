import { useEffect, useRef } from "react";
import { useSize } from "@/hooks/use-size";
import { drawCover } from "@/lib/night-drive-covers";
import { Light } from "@/lib/night-drive-light";

const ACROSS = 380; // about how many pixels wide it's drawn, whatever its size on screen

/** One of the three pictures on the front. It's still, so it's only drawn when its size or the car changes. */
export default function Cover({ which, car }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const size = useSize(boxRef);
  const scale = size ? Math.max(1, Math.round(size.width / ACROSS)) : 1;
  const [width, height] = size ? [Math.max(120, Math.ceil(size.width / scale)), Math.max(68, Math.ceil(size.height / scale))] : [0, 0];
  useEffect(() => {
    if (!width) return;
    const picture = new Light(width, height);
    drawCover(picture, which, car);
    picture.show(canvasRef.current.getContext("2d"));
  }, [which, car, width, height]);
  return (
    <span ref={boxRef} aria-hidden="true" className="st-night-cover relative block overflow-hidden bg-[#0d0d0d]">
      <canvas ref={canvasRef} width={width} height={height} className="absolute left-0 top-0" style={{ width: width * scale, height: height * scale, imageRendering: "pixelated" }} />
    </span>
  );
}
