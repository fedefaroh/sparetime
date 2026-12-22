import { useEffect, useState } from "react";

/**
 * The space the program body really has for its picture: the body's inner
 * size, minus the block of controls under the picture and the gap above it.
 * Measured with ResizeObserver, so it follows the Workspace, not the viewport.
 */
export function useStageSpace(bodyRef, belowRef, gap = 16) {
  const [space, setSpace] = useState(null);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return undefined;
    const measure = () => {
      const style = getComputedStyle(body);
      const width = body.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const inner = body.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const height = inner - (belowRef.current?.offsetHeight ?? 0) - gap;
      setSpace((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    if (belowRef.current) observer.observe(belowRef.current);
    measure();
    return () => observer.disconnect();
  }, [bodyRef, belowRef, gap]);

  return space;
}