const PADS = [["dig", "Dig"], ["lay", "Lay"], ["Space", "Jump"], ["KeyC", "Careful"], ["KeyQ", "Shape"], ["KeyR", "Turn"], ["KeyZ", "Undo"], ["KeyE", "Pockets"]];

/** For a phone: a stick for the left thumb, and everything else for the right. Looking round is a drag on the picture. */
export default function Thumbs({ hands, careful }) {
  const { knob, stickProps, padProps } = hands;
  return (
    <>
      <div aria-hidden="true" {...stickProps} className="st-plot-stick"><i ref={knob} /></div>
      <div className="st-plot-pads">
        {PADS.map(([what, words]) => (
          <button key={what} type="button" tabIndex={-1} {...padProps(what)} className={`st-button ${what === "dig" ? "st-button-primary" : ""} ${what === "KeyC" && careful ? "st-on" : ""}`}>{words}</button>
        ))}
      </div>
    </>
  );
}
