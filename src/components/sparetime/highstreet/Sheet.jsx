import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Something to read over the street, which waits until it's put away. Escape, the button and a press outside all do that. */
export default function Sheet({ title, onClose, foot, children }) {
  const markRef = useRef(null);
  const boxRef = useRef(null);
  const [frame, setFrame] = useState(null);
  const [before] = useState(() => document.activeElement);
  useEffect(() => setFrame(markRef.current.closest(".st-program-frame")), []);
  useEffect(() => {
    if (!frame) return undefined;
    boxRef.current.focus({ preventScroll: true });
    return () => { if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, [frame, before]);
  const onKeyDown = (event) => {
    if (event.key === "Tab") return; // the window keeps it inside
    event.stopPropagation(); // the street behind never hears these keys
    if (event.key !== "Escape") return;
    event.preventDefault();
    onClose();
  };
  return (
    <>
      <span ref={markRef} hidden />
      {frame ? createPortal(
        <div className="st-reset-over" onKeyDown={onKeyDown} onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
          <div ref={boxRef} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="st-panel st-street-sheet">
            <h3 className="font-display text-[1.25rem] leading-tight">{title}</h3>
            {children}
            <div className="st-street-sheet-foot">{foot ?? <button type="button" onClick={onClose} className="st-hand st-button st-button-primary">Back to the street</button>}</div>
          </div>
        </div>, frame) : null}
    </>
  );
}
