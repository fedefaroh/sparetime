import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Board from "@/components/sparetime/sportsground/Board";
import Face from "@/components/sparetime/sportsground/Face";
import { MATCH_SPORTS } from "@/components/sparetime/sportsground/sports";
import { useEscape, useYard } from "@/components/sparetime/sportsground/useYard";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { clubhouseSound } from "@/lib/game-sounds";
import { Light } from "@/lib/night-drive-light";
import { bust } from "@/lib/sports-ground-athletes";
import { HIGH, chalkingAt, coat, drawRoom, radioFace, small } from "@/lib/sports-ground-clubhouse";
import { NIGHTS, TEAMS, standings } from "@/lib/sports-ground-cup";
import { up } from "@/lib/sports-ground-cup-words";

const EVERY = 3; // sixtieths between one picture and the next
const PACE = 100; // sixtieths before the next person says something, and a little more after a long line
const CHALKING = 150; // sixtieths to write an evening up
const LANDS = 10; // when the picture's on its nail

const shrunk = new Map();
/** Each evening's own team picture, small enough for its frame. They're worked out again rather than saved. */
function pictureOf({ weather, won }, i) {
  const { sport } = NIGHTS[i];
  const key = `${sport} ${weather} ${won}`;
  if (!shrunk.has(key)) {
    const { createScene, photo } = MATCH_SPORTS[sport].draw;
    const picture = new Light(450, HIGH);
    photo(picture, createScene(weather), "after", won ? 0 : 1, 0);
    shrunk.set(key, small(picture));
  }
  return shrunk.get(key);
}
const faces = new Map([["Radio", radioFace]]);
const faceOf = (who) => {
  if (!faces.has(who)) faces.set(who, (picture) => bust(picture, who, coat(who)));
  return faces.get(who);
};
/** The chalkboard again, in words. */
function Week({ week, past }) {
  const now = week.evenings.length;
  return (
    <div className="st-cup-week">
      <section aria-label="The week">
        <ol>
          {NIGHTS.map(({ sport, name, foe }, i) => {
            const evening = week.evenings[i];
            const [ours, theirs] = evening?.score ?? [];
            return (
              <li key={sport} data-now={i === now ? "true" : undefined}>
                <b>{name}</b>
                <span>{up(TEAMS[foe].the)}</span>
                <span>{evening ? `${evening.won ? "Won" : "Lost"} ${ours} – ${theirs}${ours === theirs ? ", penalties" : ""}` : i === now ? "Tonight" : ""}</span>
              </li>
            );
          })}
        </ol>
      </section>
      <section aria-labelledby="st-cup-won">
        <h3 id="st-cup-won">Evenings won</h3>
        <ol>{standings(week).map(({ id, wins }) => <li key={id} data-now={id === "harbour" ? "true" : undefined}><span>{TEAMS[id].name}</span><span>{wins}</span></li>)}</ol>
      </section>
      <section aria-labelledby="st-cup-past">
        <h3 id="st-cup-past">Who’s had the mug</h3>
        {past.length ? <ol>{[...past].reverse().map(({ week: number, winner, wins }) => <li key={number}><span>Week {number}</span><span>{TEAMS[winner].name}, {wins} won</span></li>)}</ol> : <p>Nobody yet.</p>}
      </section>
    </div>
  );
}

/**
 * Inside the clubhouse. `scene` is { title, lines: [[who, what]], people, carrying, holder, weather, night, fresh }, where `fresh` means the
 * evening's just been and is still to be written up. `actions` is what there is to press, and `children` goes above that.
 */
export default function Clubhouse({ scene, week, past, actions, onLeave, children }) {
  const { reduceMotion } = useSparetime();
  const { title, lines, carrying = null, holder, weather, night, fresh = false } = scene;
  const canvasRef = useRef(null);
  const { w, h, tall, short } = useYard();
  const width = tall ? 450 : 800;
  // The whole room's always in sight: across the top, or beside the table on a phone held sideways.
  const high = Math.round(short ? Math.min(h, (w * 0.54 * HIGH) / width) : Math.min((w * HIGH) / width, h * (tall ? 0.46 : 0.62)));
  const [reading, setReading] = useState(false); // the week, on the other side of the board
  useEscape(() => (reading ? setReading(false) : onLeave()));
  const picture = useMemo(() => new Light(width, HIGH), [width]);
  const pictures = useMemo(() => week.evenings.map(pictureOf), [week.evenings]);
  const people = useMemo(() => scene.people ?? [...new Set(lines.map(([who]) => who).filter((who) => who !== "Radio"))], [scene.people, lines]);
  const ticks = useRef(0);
  // When each of them speaks, and when they've all finished.
  const [when, quiet] = useMemo(() => {
    let at = fresh ? 40 : 20;
    return [lines.map(([, words]) => { const mine = at; at += PACE + words.length * 1.1; return mine; }), at];
  }, [lines, fresh]);
  const [heard, setHeard] = useState(0); // how many have spoken
  const said = reduceMotion ? lines.length : heard;

  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const at = ticks.current;
    const speaking = !reduceMotion && at < quiet ? lines[when.findLastIndex((time) => at >= time)]?.[0] : null;
    drawRoom(picture, { week, evening: weather, night, people, speaking, holder, pictures, carrying, fresh: fresh && !reduceMotion ? Math.min(1, at / CHALKING) : 1, hung: fresh && !reduceMotion ? at : Infinity }, reduceMotion ? 0 : at + 1);
    picture.show(context);
  }, [picture, week, weather, night, people, holder, pictures, carrying, fresh, lines, when, quiet, reduceMotion]);
  useEffect(draw, [draw]);
  useGameLoop({
    running: !reduceMotion,
    onStep: () => {
      ticks.current += 1;
      const at = ticks.current;
      if (fresh && at === LANDS) clubhouseSound("picture");
      if (fresh && at < CHALKING && chalkingAt(at / CHALKING, 1 / CHALKING)) clubhouseSound("chalk");
      if (carrying && at === LANDS) clubhouseSound("mug");
      const now = when.filter((time) => at >= time).length;
      if (now > heard) setHeard(now);
    },
    onDraw: () => {
      if (ticks.current % EVERY === 0) draw();
    },
  });

  return (
    <div className="st-cup">
      <div className="st-cup-room" style={{ height: high }}>
        <canvas
          ref={canvasRef}
          width={width}
          height={HIGH}
          role="img"
          aria-label={`Inside the clubhouse. There’s a chalkboard with the week on it, five nails for pictures, the stove, and a shelf, ${carrying ? "waiting for somebody" : holder === "harbour" ? "with the mug on it" : "with a clean ring in the dust where the mug goes"}.`}
          onClick={() => setHeard(lines.length)}
        />
      </div>
      {reading ? <Board title="The week" long className="st-cup-table" actions={[{ label: "Turn it back", onClick: () => setReading(false) }]}><Week week={week} past={past} /></Board> : (
        <Board title={title} className="st-cup-table" actions={[...actions, { label: "The week so far", onClick: () => setReading(true) }, { label: "Back up the hill", onClick: onLeave }]}>
          {lines.length ? (
            <ol aria-live="polite" className="st-cup-talk">
              {lines.map(([who, words], i) => (
                <li key={words} className={i < said ? "" : "invisible"}>
                  <Face draw={faceOf(who)} />
                  <b>{who === "Radio" ? "Alder Street" : who}</b>
                  <span>{words}</span>
                </li>
              ))}
            </ol>
          ) : null}
          {children}
        </Board>
      )}
    </div>
  );
}
