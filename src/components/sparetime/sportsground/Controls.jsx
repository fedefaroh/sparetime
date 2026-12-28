const Key = ({ wide = false, children }) => <kbd className={`st-sport-key ${wide ? "st-sport-key-wide" : ""}`}>{children}</kbd>;
const ARROWS = ["←", "↑", "↓", "→"];

const WITH_KEYS = [
  ["Arrows", "Run"], ["Space", "Sprint, until the ring round your feet is empty"], ["A", "With the ball, pass. Without it, switch player"],
  ["S", "With the ball, hold and let go to shoot. Without it, steal"], ["P", "Pause"],
];
const WITH_THUMBS = [
  ["Left thumb", "Run"], ["Sprint", "Run flat out, until the ring round your feet is empty"], ["Pass", "Pass to whoever has the arrow"],
  ["Shoot", "Hold for power, then let go. Point up or down for a corner"], ["Switch", "When they have it, become another player"], ["Steal", "When you’re close to the ball, take it"],
];
/** Everything you can do, on one card. */
export function Manual({ touching }) {
  return (
    <dl className="st-sport-manual">
      {(touching ? WITH_THUMBS : WITH_KEYS).map(([key, does]) => (
        <div key={key} className="contents">
          <dt className="font-semibold">{touching ? key : <Key>{key}</Key>}</dt>
          <dd>{does}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The keys under the picture, each with what it does at this moment. */
export function KeyBar({ down, pass, shoot, want = [] }) {
  const running = ["up", "down", "left", "right"].some((way) => down.has(way));
  const one = (id, keys, words, on = down.has(id)) => (
    <li key={id} className={`st-sport-does ${on ? "st-on" : ""} ${want.includes(id) ? "st-sport-want" : ""}`}>
      <span className="flex gap-[3px]">{keys}</span>
      <span className="font-semibold">{words}</span>
    </li>
  );
  return (
    <ul aria-label="Keys" className="st-sport-keys">
      {one("arrows", ARROWS.map((arrow) => <Key key={arrow}>{arrow}</Key>), "Run", running)}
      {one("fast", <Key wide>Space</Key>, "Sprint")}
      {one("pass", <Key>A</Key>, pass)}
      {one("shoot", <Key>S</Key>, shoot)}
    </ul>
  );
}

/** For a phone: a stick for the left thumb, and three buttons for the right. */
export function Thumbs({ hands, pass, shoot, want = [] }) {
  const { down, knob, stickProps, padProps } = hands;
  const pad = (what, words, main = false) => (
    <button type="button" tabIndex={-1} {...padProps(what)} className={`st-button st-sport-pad st-sport-pad-${what} ${main ? "st-button-primary" : ""} ${down.has(what) ? "st-sport-down" : ""} ${want.includes(what) ? "st-sport-want" : ""}`}>{words}</button>
  );
  return (
    <>
      <div aria-hidden="true" {...stickProps} className={`st-sport-stick ${want.includes("arrows") ? "st-sport-want" : ""}`}><i ref={knob} /></div>
      <div className="st-sport-pads">
        {pad("fast", "Sprint")}
        {pad("pass", pass)}
        {pad("shoot", shoot, true)}
      </div>
    </>
  );
}
