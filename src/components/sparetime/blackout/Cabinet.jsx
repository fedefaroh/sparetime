import { useCallback, useEffect, useRef } from "react";
import { DOT, drawCabinet } from "@/lib/blackout-cabinet";

/** Whatever's in it, on the fuse board, or whatever `paint` draws in its place: the switches (`.st-fuse`) and windows (`.st-well`) are drawn wherever they turn out to be. */
export default function Cabinet({ edge = true, paint = drawCabinet, className = "", children, ...rest }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const draw = useCallback(() => {
    const [box, canvas] = [boxRef.current, canvasRef.current];
    if (!box?.clientWidth) return;
    canvas.style.height = "0px"; // or the picture would be measured along with what it's for
    const from = box.getBoundingClientRect();
    const [w, h] = [Math.ceil(box.clientWidth / DOT), Math.ceil(box.scrollHeight / DOT)];
    const place = (one) => {
      const { left, top, width, height } = one.getBoundingClientRect();
      return { x: Math.round((left - from.left) / DOT), y: Math.round((top - from.top + box.scrollTop) / DOT), w: Math.round(width / DOT), h: Math.round(height / DOT) };
    };
    const picture = paint(w, h, {
      edge,
      keys: [...box.querySelectorAll(".st-key")].map((one) => ({ ...place(one), on: one.dataset.does === "true", mouse: one.dataset.mouse === "true" })),
      wells: [...box.querySelectorAll(".st-well")].map((one) => ({ ...place(one), card: "card" in one.dataset, on: one.dataset.on === "true", near: one.matches("button:hover, :focus-visible, [data-hands=pad] :focus") })),
      fuses: [...box.querySelectorAll(".st-fuse")].map((one) => ({ ...place(one), chosen: one.dataset.on === "true", on: one.dataset.on === "true" || (!one.disabled && one.matches(":hover, :focus-visible, [data-hands=pad] :focus")), main: one.classList.contains("st-fuse-main"), off: one.disabled, bare: Boolean(one.closest(".st-fuse-row")?.querySelector("p")), down: one.matches(":active") || one.dataset.down === "true" })),
    });
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    canvas.style.width = `${w * DOT}px`;
    canvas.style.height = `${h * DOT}px`;
    picture.show(canvas.getContext("2d"));
  }, [edge, paint]);
  useEffect(() => {
    const box = boxRef.current;
    draw();
    let frame = null;
    const soon = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const sizes = new ResizeObserver(soon);
    const watch = () => {
      sizes.disconnect();
      for (const one of [box, ...box.querySelectorAll(".st-fuse, .st-well, .st-key")]) sizes.observe(one);
    };
    watch();
    const changes = new MutationObserver((all) => {
      if (all.some((one) => one.type === "childList")) watch();
      soon();
    });
    changes.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-on", "data-down", "disabled"] });
    const events = ["pointerover", "pointerout", "pointerdown", "pointerup", "focusin", "focusout"];
    for (const name of events) box.addEventListener(name, soon);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      changes.disconnect();
      for (const name of events) box.removeEventListener(name, soon);
    };
  }, [draw]);
  return (
    <div ref={boxRef} className={`st-cabinet ${edge ? "st-cabinet-edge" : ""} ${className}`} {...rest}>
      <canvas ref={canvasRef} aria-hidden="true" />
      {children}
    </div>
  );
}
