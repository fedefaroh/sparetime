import { useEffect, useRef, useState } from "react";
import ProgramGlyph from "@/components/sparetime/ProgramGlyph";
import { FROM, heightFor, shrink } from "@/lib/whole-picture";

const loading = new Map();
/** A program's cover as its own grays, once. Null if it can't be had. */
function graysOf(id) {
  if (!loading.has(id)) {
    loading.set(id, new Promise((done) => {
      const image = new Image();
      image.onload = () => {
        const canvas = Object.assign(document.createElement("canvas"), FROM);
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.imageSmoothingEnabled = false;
        context.drawImage(image, 0, 0, FROM.width, FROM.height);
        const { data } = context.getImageData(0, 0, FROM.width, FROM.height);
        done(Float32Array.from({ length: FROM.width * FROM.height }, (_, i) => data[i * 4]));
      };
      image.onerror = () => {
        loading.delete(id); // it may be there next time
        done(null);
      };
      image.src = `/covers/${id}.png`;
    }));
  }
  return loading.get(id);
}

/** A program's own picture, never cropped, `width` drawn pixels wide. Its icon stands in if there's no picture. */
export default function WholePicture({ program, width }) {
  const ref = useRef(null);
  const [missing, setMissing] = useState(null);

  useEffect(() => {
    let here = true;
    graysOf(program.id).then((grays) => {
      if (!here) return;
      setMissing(grays ? null : program.id);
      const canvas = ref.current;
      if (!grays || !canvas) return;
      canvas.width = width;
      canvas.height = heightFor(width);
      const context = canvas.getContext("2d");
      const image = context.createImageData(canvas.width, canvas.height);
      shrink(grays, width).forEach((tone, i) => image.data.set([tone, tone, tone, 255], i * 4));
      context.putImageData(image, 0, 0);
    });
    return () => {
      here = false;
    };
  }, [program.id, width]);

  return missing === program.id ? <ProgramGlyph program={program} size={48} /> : <canvas ref={ref} aria-hidden="true" />;
}
