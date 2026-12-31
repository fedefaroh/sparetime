import { useEffect, useMemo, useRef, useState } from "react";
import { Board, WoodKey } from "@/components/sparetime/plot/Wood";
import { MAP, SCALES, cornerOf, mapOf, marksOf, wayToGo } from "@/lib/plot-map";

const K = 5; // of the picture's dots to a pace
const WHAT = { flag: "Your flag", bed: "Your bed", pack: "What you dropped", cottage: "The cottage", town: "The town", mast: "The mast" };
/** Each mark as it's drawn, on the map and beside it. */
function drawMark(c, x, y, what, yaw = 0) {
  const shape = (grow) => {
    c.save();
    c.translate(x, y);
    if (what === "you") {
      c.rotate(-yaw);
      c.beginPath();
      c.moveTo(0, -11 - grow);
      c.lineTo(8 + grow, 9 + grow);
      c.lineTo(0, 5);
      c.lineTo(-8 - grow, 9 + grow);
      c.fill();
    } else if (what === "bed") c.fillRect(-7 - grow, -5 - grow, 14 + grow * 2, 10 + grow * 2);
    else if (what === "flag") {
      c.fillRect(-2 - grow, -16 - grow, 3 + grow * 2, 18 + grow * 2);
      c.fillRect(1 - grow, -16 - grow, 11 + grow * 2, 8 + grow * 2);
    } else if (what === "cottage" || what === "town") {
      const wide = what === "town" ? 6 : 0; // a roof, or two side by side
      for (const at of wide ? [-wide, wide] : [0]) {
        c.beginPath();
        c.moveTo(at - 8 - grow, grow / 2);
        c.lineTo(at, -9 - grow * 1.4);
        c.lineTo(at + 8 + grow, grow / 2);
        c.fill();
        c.fillRect(at - 6 - grow, 0, 12 + grow * 2, 7 + grow);
      }
    } else if (what === "mast") {
      c.beginPath();
      c.moveTo(-7 - grow, 10 + grow);
      c.lineTo(0, -14 - grow * 2);
      c.lineTo(7 + grow, 10 + grow);
      c.fill();
    } else {
      c.rotate(Math.PI / 4);
      c.fillRect(-6 - grow, -6 - grow, 12 + grow * 2, 12 + grow * 2);
    }
    c.restore();
  };
  c.fillStyle = "#0a0a0a";
  shape(3);
  c.fillStyle = "#ffffff";
  shape(0);
}
function Mark({ what }) {
  const ref = useRef(null);
  useEffect(() => drawMark(ref.current.getContext("2d"), 18, what === "flag" ? 25 : 18, what), [what]);
  return <canvas ref={ref} width={36} height={36} aria-hidden="true" />;
}

/** The land from above with you in the middle: where you are, your bed, anything you left behind, and what's a long way off. Pressing it puts a flag there, for the compass. */
export default function PlotMap({ w, touching, onBack }) {
  const ref = useRef(null);
  const [flag, setFlag] = useState(w.flag);
  const [scale, setScale] = useState(SCALES[0]);
  const { step } = scale;
  const [X, Z] = cornerOf(w, step);
  const plant = (to) => {
    w.flag = to;
    setFlag(to);
  };
  const land = useMemo(() => mapOf(w, step), [w, step]);
  const marks = marksOf(w);
  useEffect(() => {
    const c = ref.current.getContext("2d"), [x0, z0] = cornerOf(w, step);
    land.forEach((v, i) => {
      c.fillStyle = `rgb(${v},${v},${v})`;
      c.fillRect((i % MAP) * K, Math.floor(i / MAP) * K, K, K);
    });
    for (const { x, z, what, yaw } of marksOf(w)) {
      const [a, b] = [((x - x0) / step) * K + 2, ((z - z0) / step) * K + 2];
      if (a >= 0 && b >= 0 && a <= MAP * K && b <= MAP * K && (what !== "cottage" || step > 1)) drawMark(c, a, b, what, yaw);
    }
  }, [w, land, step, flag]);
  const press = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [x, z] = [[X, (event.clientX - box.left) / box.width], [Z, (event.clientY - box.top) / box.height]].map(([from, v]) => from + Math.floor(Math.max(0, Math.min(0.9999, v)) * MAP * step));
    plant(w.flag && Math.hypot(x - w.flag[0], z - w.flag[1]) < 4 * step ? null : [x, z]);
  };
  const others = marks.filter(({ what }) => what !== "you");
  return (
    <Board name="Map" says={`${touching ? "Press" : "Click"} anywhere to put your flag there, and the compass will show you the way.`} onBack={onBack}>
      <div className="st-plot-map">
        <div>
          <div className="st-well"><canvas ref={ref} width={MAP * K} height={MAP * K} onClick={press} role="img" aria-label={`The land from above, ${MAP * step} paces across, north at the top. ${others.map((one) => `${WHAT[one.what]} is ${wayToGo(w, one)}`).join(". ")}`} /></div>
          <div className="st-plot-keys-row" role="group" aria-label="How much of it to see">
            {SCALES.map((one) => <WoodKey key={one.id} on={one === scale} onClick={() => setScale(one)}>{one.name}</WoodKey>)}
          </div>
        </div>
        <div>
          <ul>
            <li><Mark what="you" /><div><b>You</b><p>The arrow’s pointing the way you’re facing.</p></div></li>
            {others.map((one, i) => <li key={`${one.what}${i}`}><Mark what={one.what} /><div><b>{WHAT[one.what]}</b><p>{wayToGo(w, one)}</p></div></li>)}
          </ul>
          <div className="st-plot-keys-row">
            <WoodKey onClick={() => plant([Math.floor(w.x), Math.floor(w.z)])}>Flag where I am</WoodKey>
            {flag ? <WoodKey onClick={() => plant(null)}>Take the flag up</WoodKey> : null}
          </div>
        </div>
      </div>
    </Board>
  );
}
