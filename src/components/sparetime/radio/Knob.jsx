import { useCallback, useRef } from "react";
import Drawn from "@/components/sparetime/bulletin/Drawn";
import { drawKnob } from "@/lib/radio-room";

const angleAt = (event) => {
  const box = event.currentTarget.getBoundingClientRect();
  return (Math.atan2(event.clientX - box.left - box.width / 2, box.top + box.height / 2 - event.clientY) * 180) / Math.PI;
};

/** A knob you take hold of and turn. `onTurn(by, angle)` hears how far it went round and where the hand is now; anything for the keyboard goes inside. */
export default function Knob({ angle, marks, at, onTurn, onHold, onLetGo, children, ...rest }) {
  const last = useRef(null);
  const draw = useCallback((w, h) => drawKnob(w, h, angle, marks, at), [angle, marks, at]);
  const letGo = () => {
    if (last.current === null) return;
    last.current = null;
    onLetGo?.();
  };
  return (
    <div
      {...rest}
      className="st-hand st-set-knob"
      onPointerDown={(event) => {
        if (event.button) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.querySelector("input")?.focus({ focusVisible: false });
        last.current = angleAt(event);
        onHold?.();
      }}
      onPointerMove={(event) => {
        if (last.current === null) return;
        const now = angleAt(event), by = ((now - last.current + 540) % 360) - 180;
        last.current = now;
        if (by) onTurn(by, now);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onLostPointerCapture={letGo}
    >
      <Drawn draw={draw} />
      {children}
    </div>
  );
}
