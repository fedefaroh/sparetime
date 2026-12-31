import { useEffect, useRef } from "react";

/** A still picture, drawn once each time `picture` is a new one. It's decoration unless it has a `label`. */
export default function Drawn({ picture, label, className, style }) {
  const ref = useRef(null);
  useEffect(() => {
    picture.show(ref.current.getContext("2d"));
  }, [picture]);
  const about = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  return <canvas ref={ref} width={picture.width} height={picture.height} className={className} style={style} {...about} />;
}
