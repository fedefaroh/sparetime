import { useEffect, useRef } from "react";
import Girder, { Plate } from "@/components/sparetime/roundhouse/Girder";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { useEscape, useYard } from "@/components/sparetime/sportsground/useYard";
import { FIGHTERS } from "@/lib/roundhouse-engine";
import { KEY_HELP } from "@/lib/roundhouse-keys";
import { DOT, paintLesson, paintWall } from "@/lib/roundhouse-shed";

const RULES = [
  ["strike", "Strike beats throw", "It lands before the grab does."],
  ["throw", "Throw beats block", "Nobody can block a grab."],
  ["block", "Block beats strike", "It costs nothing, and pushes them back."],
];

function Lesson({ kind }) {
  const ref = useRef(null);
  useEffect(() => paintLesson(kind).show(ref.current.getContext("2d")), [kind]);
  return <canvas ref={ref} width={150} height={92} style={{ width: 150 * DOT, height: 92 * DOT }} aria-hidden="true" />;
}

function Wall() {
  const { w, h } = useYard();
  const ref = useRef(null);
  const [wide, high] = [Math.ceil(w / DOT), Math.ceil(h / DOT)];
  useEffect(() => paintWall(wide, high).show(ref.current.getContext("2d")), [wide, high]);
  return <canvas ref={ref} width={wide} height={high} style={{ width: wide * DOT, height: high * DOT }} className="st-how-wall" aria-hidden="true" />;
}

/** The three rules in pictures, then the keys and what each fighter does best. */
export default function HowToPlay({ onDone }) {
  const { mainRef, keyProps } = useFreshKeys("how");
  useEscape(onDone);
  const touching = window.matchMedia("(pointer: coarse)").matches;
  return (
    <section aria-label="How to play" {...keyProps} className="st-hall">
      <Wall />
      <div className="st-how-scroll">
        <div className="st-how">
          <h2>How to play</h2>
          <ul className="st-how-rules">{RULES.map(([kind, title, text]) => <li key={kind}><Lesson kind={kind} /><b>{title}</b><p>{text}</p></li>)}</ul>
          <div>
            <h3>{touching ? "Your thumbs" : "Keys"}</h3>
            {touching ? (
              <p>Left thumb: walk, jump, and hold Block. Right thumb: strike, throw, and your special once it’s ready.</p>
            ) : (
              <table>
                <thead><tr>{["", "On your own", "Player one", "Player two"].map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
                <tbody>{KEY_HELP.map(([action, ...keys]) => <tr key={action}><th scope="row">{action}</th>{keys.map((key, i) => <td key={i}>{key}</td>)}</tr>)}</tbody>
              </table>
            )}
            <p>Win two rounds. If a minute goes by, whoever has more left takes it. {touching ? "" : "Escape stops the fight."}</p>
          </div>
          <div>
            <h3>Specials</h3>
            <dl>{FIGHTERS.map(({ id, name, special }) => <div key={id}><dt>{name}</dt><dd><b>{special.name}.</b> {special.text}</dd></div>)}</dl>
          </div>
        </div>
      </div>
      <Girder className="st-how-girder"><Plate mainRef={mainRef} main label="Back" onClick={onDone} /></Girder>
    </section>
  );
}
