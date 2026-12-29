const Key = ({ wide = false, children }) => <kbd className={`st-sport-key ${wide ? "st-sport-key-wide" : ""}`}>{children}</kbd>;
const ARROWS = ["←", "↑", "↓", "→"];

/** Everything you can do, on one card. `rows` is [[key, what it does], …], and one with no key is a heading. */
export function Manual({ touching, rows }) {
  return (
    <dl className="st-sport-manual">
      {rows.map(([key, does]) => (key === null ? <div key={does} className="contents"><dt className="st-sport-part">{does}</dt></div> : (
        <div key={`${key}${does}`} className="contents">
          <dt className="font-semibold">{touching ? key : <Key>{key}</Key>}</dt>
          <dd>{does}</dd>
        </div>
      )))}
    </dl>
  );
}

/** The keys under the picture, each with what it does at this moment. */
export function KeyBar({ down, arrows = "Run", fast, pass, shoot, want = [] }) {
  const running = ["up", "down", "left", "right"].some((way) => down.has(way));
  const one = (id, keys, words, on = down.has(id)) => (
    <li key={id} className={`st-sport-does ${on ? "st-on" : ""} ${want.includes(id) ? "st-sport-want" : ""}`}>
      <span className="flex gap-[3px]">{keys}</span>
      <span className="font-semibold">{words}</span>
    </li>
  );
  return (
    <ul aria-label="Keys" className="st-sport-keys">
      {one("arrows", ARROWS.map((arrow) => <Key key={arrow}>{arrow}</Key>), arrows, running)}
      {one("fast", <Key wide>Space</Key>, fast)}
      {one("pass", <Key>A</Key>, pass)}
      {one("shoot", <Key>S</Key>, shoot)}
    </ul>
  );
}

/** For a phone: a stick for the left thumb, and three buttons for the right. */
export function Thumbs({ hands, fast, pass, shoot, want = [] }) {
  const { down, knob, stickProps, padProps } = hands;
  const pad = (what, words, main = false) => (
    <button type="button" tabIndex={-1} {...padProps(what)} className={`st-button st-sport-pad st-sport-pad-${what} ${main ? "st-button-primary" : ""} ${down.has(what) ? "st-sport-down" : ""} ${want.includes(what) ? "st-sport-want" : ""}`}>{words}</button>
  );
  return (
    <>
      <div aria-hidden="true" {...stickProps} className={`st-sport-stick ${want.includes("arrows") ? "st-sport-want" : ""}`}><i ref={knob} /></div>
      <div className="st-sport-pads">
        {pad("fast", fast)}
        {pad("pass", pass)}
        {pad("shoot", shoot, true)}
      </div>
    </>
  );
}
