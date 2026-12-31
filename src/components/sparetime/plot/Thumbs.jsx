const PADS = {
  quiet: [["dig", "Dig"], ["lay", "Lay"], ["Space", "Jump"], ["KeyC", "Careful"], ["KeyQ", "Shape"], ["KeyR", "Turn"], ["KeyZ", "Undo"]],
  survive: [["dig", "Dig"], ["lay", "Use"], ["Space", "Jump"], ["KeyC", "Careful"], ["KeyQ", "Shape"], ["KeyR", "Turn"], ["KeyG", "Drop"], ["KeyX", "Tool"]],
  create: [["dig", "Dig"], ["lay", "Use"], ["Space", "Jump"], ["KeyC", "Careful"], ["KeyQ", "Shape"], ["KeyR", "Turn"], ["KeyZ", "Undo"]],
};

/** For a phone: a stick for the left thumb, and everything else for the right, on the wood round the picture. Looking round is a drag on the picture. */
export default function Thumbs({ hands, mode, careful, flying }) {
  const { knob, stickProps, padProps } = hands;
  return (
    <>
      <div aria-hidden="true" {...stickProps} className="st-well st-plot-stick"><i ref={knob} /></div>
      <div className="st-plot-pads">
        {PADS[mode].map(([what, words]) => <button key={what} type="button" tabIndex={-1} {...padProps(what)} data-pad={what} data-on={what === "KeyC" && careful && !flying ? "true" : undefined} className="st-fuse"><span>{what === "KeyC" && flying ? "Down" : words}</span></button>)}
      </div>
    </>
  );
}
