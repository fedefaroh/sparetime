import { useLayoutEffect, useRef, useState } from "react";

/** The last you saw of the road as you drove into the next room: it goes on past you and lets the room through. `picture` is a canvas, or null for nothing. */
export default function GoneBy({ picture }) {
  const ref = useRef(null);
  const [gone, setGone] = useState(false);
  useLayoutEffect(() => {
    if (!picture || !ref.current) return;
    Object.assign(ref.current, { width: picture.width, height: picture.height });
    ref.current.getContext("2d").drawImage(picture, 0, 0);
  }, [picture]);
  if (!picture || gone) return null;
  return <div aria-hidden="true" className="st-gone-by" onAnimationEnd={() => setGone(true)}><canvas ref={ref} style={{ width: picture.style.width, height: picture.style.height }} /></div>;
}
