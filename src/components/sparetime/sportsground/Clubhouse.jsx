import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import Face from "@/components/sparetime/sportsground/Face";
import { MATCH_SPORTS } from "@/components/sparetime/sportsground/sports";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useSize } from "@/hooks/use-size";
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
const row = "flex gap-3 border-t border-[var(--st-line)] py-1.5 text-[15px] tabular-nums";

/** The chalkboard again, in words. */
function Board({ week, past }) {
  const now = week.evenings.length;
  return (
    <div className="st-cup-board mt-6">
      <section aria-labelledby="st-cup-week">
        <h3 id="st-cup-week" className="mb-1 font-semibold">The week</h3>
        <ol>
          {NIGHTS.map(({ sport, name, foe }, i) => {
            const evening = week.evenings[i];
            const [ours, theirs] = evening?.score ?? [];
            return (
              <li key={sport} className={`${row} ${i === now ? "font-semibold" : ""}`}>
                <span className="w-[5.5rem] shrink-0">{name}</span>
                <span>{up(TEAMS[foe].the)}</span>
                <span className="ml-auto text-right">{evening ? `${evening.won ? "Won" : "Lost"} ${ours} – ${theirs}${ours === theirs ? ", penalties" : ""}` : i === now ? "Tonight" : ""}</span>
              </li>
            );
          })}
        </ol>
      </section>
      <section aria-labelledby="st-cup-won">
        <h3 id="st-cup-won" className="mb-1 font-semibold">Evenings won</h3>
        <ol>{standings(week).map(({ id, wins }) => <li key={id} className={`${row} justify-between ${id === "harbour" ? "font-semibold" : ""}`}><span>{TEAMS[id].name}</span><span>{wins}</span></li>)}</ol>
      </section>
      <section aria-labelledby="st-cup-past">
        <h3 id="st-cup-past" className="mb-1 font-semibold">Who’s had the mug</h3>
        {past.length ? <ol>{[...past].reverse().map(({ week: number, winner, wins }) => <li key={number} className={`${row} justify-between`}><span>Week {number}</span><span>{TEAMS[winner].name}, {wins} won</span></li>)}</ol> : <p className={row}>Nobody yet.</p>}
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
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const size = useSize(boxRef);
  const width = size && size.width < 560 ? 450 : 800;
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
  const { mainRef, keyProps } = useFreshKeys(title);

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
    <section ref={boxRef} aria-label="The Cup" className="st-sport st-cup" {...keyProps}>
      <div className="st-sport-line">
        <button type="button" onClick={onLeave} className="st-hand st-button">The ground</button>
        <h3 className="min-w-0 text-center font-display text-[1.125rem] leading-tight">{title}</h3>
        <span />
      </div>
      <div className="st-cup-stage" style={{ "--wide": width, "--high": HIGH }}>
        <canvas
          ref={canvasRef}
          width={width}
          height={HIGH}
          role="img"
          aria-label={`Inside the clubhouse. There’s a chalkboard with the week on it, five nails for pictures, the stove, and a shelf, ${carrying ? "waiting for somebody" : holder === "harbour" ? "with the mug on it" : "with a clean ring in the dust where the mug goes"}.`}
          onClick={() => setHeard(lines.length)}
          className="st-cup-picture"
        />
        <div className="st-cup-below">
          {lines.length ? (
            <ol aria-live="polite" className="st-cup-talk">
              {lines.map(([who, words], i) => (
                <li key={words} className={i < said ? "" : "invisible"}>
                  <Face draw={faceOf(who)} className="h-11 w-11" />
                  <b className="font-semibold">{who === "Radio" ? "Alder Street" : who}</b>
                  <span>{words}</span>
                </li>
              ))}
            </ol>
          ) : null}
          {children}
          <div className="mt-4 flex flex-wrap gap-2">
            {actions.map(({ label, onClick }, i) => <button key={label} ref={i === 0 ? mainRef : undefined} type="button" onClick={onClick} className={`st-hand st-button ${i === 0 ? "st-button-primary" : ""}`}>{label}</button>)}
          </div>
        </div>
      </div>
      <Board week={week} past={past} />
    </section>
  );
}
