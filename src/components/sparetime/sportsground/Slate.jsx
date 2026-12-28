import { useEffect, useRef } from "react";
import { Light } from "@/lib/night-drive-light";
import { drawPlay } from "@/lib/sports-ground-field";
import { PLAYS, kickFrom } from "@/lib/sports-ground-football";

const [WIDE, HIGH] = [132, 72];

function Chalk({ play, flip }) {
  const ref = useRef(null);
  useEffect(() => {
    const picture = new Light(WIDE, HIGH);
    drawPlay(picture, play, flip);
    picture.show(ref.current.getContext("2d"));
  }, [play, flip]);
  return <canvas ref={ref} width={WIDE} height={HIGH} aria-hidden="true" style={{ imageRendering: "pixelated" }} />;
}

/** The plays you can choose from, in chalk on the clubhouse slate. The arrow keys choose too, so the picture keeps the focus. */
export default function Slate({ match, plays, picked, onCall }) {
  return (
    <div role="group" aria-label="Choose a play" className="st-sport-slate">
      {plays.map((play) => (
        <button key={play} type="button" tabIndex={-1} aria-pressed={play === picked} onPointerDown={(event) => event.preventDefault()} onClick={() => onCall(play)} className="st-hand st-sport-play">
          <Chalk play={play} flip={match.flip} />
          <b>{PLAYS[play]?.name ?? "Kick"}</b>
          <span>{PLAYS[play]?.says ?? `${kickFrom(match)} yards, for three.`}</span>
        </button>
      ))}
    </div>
  );
}
