import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Controls from "@/components/sparetime/nightdrive/Controls";
import JobEnd from "@/components/sparetime/nightdrive/JobEnd";
import Finish from "@/components/sparetime/nightdrive/Finish";
import { TrayTop } from "@/components/sparetime/nightdrive/Ready";
import { RuleChoices, ShownChoice, SkyChoices } from "@/components/sparetime/nightdrive/SkyChoices";
import { useDriving } from "@/components/sparetime/nightdrive/useDriving";
import { useSize } from "@/hooks/use-size";
import { useGameLoop } from "@/hooks/useGameLoop";
import { lapSound } from "@/lib/game-sounds";
import { KNOCK, carOf } from "@/lib/night-drive";
import { dashParts } from "@/lib/night-drive-dash";
import { endText, leftOf, leftText, newsText, nextText } from "@/lib/night-drive-jobs";
import { createCamera, drawDrive, follow, dashGrain } from "@/lib/night-drive-draw";
import { Light } from "@/lib/night-drive-light";
import { driveSound, soundOf } from "@/lib/night-drive-sound";
import { findRoad, homeOf, nameAt } from "@/lib/night-drive-roads";
import { VIEWS, gapText, gapTo, nextOf, timeText } from "@/lib/night-drive-saved";
import { TIMES, airOf, easeAir, hourOf, lightningAt, skyName, timeAt } from "@/lib/night-drive-sky";
import { canTurn } from "@/lib/night-drive-turn";
import { changeWorld, gapNow, interrupt, othersOf, passTime, stepTrip, toBeat } from "@/lib/night-drive-trip";
import { recallRadio, selectStation, toggleRadio, useRadio } from "@/lib/playback";
import { STATIONS, stationIndex } from "@/lib/radio-stations";

const PIXELS = [180_000, 100_000, 57_600]; // about how many the picture is drawn with, whatever its size on screen
const [TIMED, TOO_LONG] = [90, 11]; // so many pictures, taking this many ms each, and it moves on to fewer pixels
const WORDS_LAST = 5000; // ms a line of news stays
const LOOK_UP = 30; // steps between one look at how late it's got and the next

const lampLine = ([left, right]) => (!left && !right ? "Both headlights are gone." : `Your ${left ? "right" : "left"} headlight’s gone.`);

/**
 * Behind the wheel. States: driving (which includes waiting to set off), learning before anybody's first drive, paused, controls (looked up while paused), and done once it's been timed.
 * `onLearned` is told once they've seen the controls; without it there's nothing to learn.
 * `view` is where you see it from, and `shown` how much is written on the screen. `driver` is who's driving, with friends. In Just Drive `rules` and `onChange`
 * change the night as you go. `leave` is the buttons once it's paused, and `after()` gives them once it's over.
 */
export default function Drive({ trip, startPaused, view, shown, weather, rules, driver = null, leave, after, onLearned = null, onView, onShown, onFinish, onChange }) {
  const { drive, timed, run } = trip; // `run` is the job, on Night Shift
  const inside = view === "inside";
  const [hour, setHour] = useState(trip.hour); // how late it is: see hourOf
  const time = timeAt(hour);
  const [beat] = useState(() => toBeat(trip));
  const car = carOf(drive.car);
  const { reduceMotion } = useSparetime();
  const { isInstalled } = useInstalledPrograms();
  const radio = useRadio();
  const hasRadio = isInstalled("radio");
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const size = useSize(boxRef);
  const [state, setState] = useState(startPaused ? "paused" : onLearned ? "learning" : "driving");
  const goal = useMemo(() => airOf(hour, weather), [hour, weather]);
  const [camera] = useState(() => ({ ...createCamera(), air: { ...goal } }));
  const [changing, setChanging] = useState(null); // which of the night's controls are open: "sky", or "rules", which only change while it's stopped
  const [clock, setClock] = useState(timed ? drive.time : drive.travelled);
  const [next, setNext] = useState(() => run && nextText(run, drive)); // where the job goes next, and how far
  const [gap, setGap] = useState(null); // ms behind whoever's to beat, as you go
  const [moved, setMoved] = useState(drive.moved);
  const [where, setWhere] = useState(() => nameAt(findRoad(drive.road), drive.at));
  const [news, setNews] = useState(null); // { text }, for a moment
  const [resting, setResting] = useState(false); // stopped, where there's room to turn round
  const driving = state === "driving";
  const road = findRoad(drive.road);

  useEffect(recallRadio, []);

  // Whole pixels, as near as they come to the same number of them on any screen.
  const [plain, setPlain] = useState(0); // how much simpler the picture is, on a machine that needs it
  const scale = size ? Math.max(1, Math.round(Math.sqrt((size.width * size.height) / PIXELS[plain]))) : 1;
  const [width, height] = size ? [Math.max(120, Math.ceil(size.width / scale)), Math.max(120, Math.ceil(size.height / scale))] : [320, 180];
  const picture = useMemo(() => new Light(width, height), [width, height]);

  const dash = useMemo(
    () => (hasRadio ? { on: radio.playing, name: radio.station.name, dial: stationIndex(radio.stationId) / (STATIONS.length - 1) } : null),
    [hasRadio, radio.playing, radio.station, radio.stationId],
  );
  const spent = useRef({ count: 0, sum: 0 });
  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const from = performance.now();
    drawDrive(picture, drive, camera, { view, shown, still: reduceMotion, radio: dash, others: othersOf(trip), call: run?.lamps });
    picture.show(context);
    const taken = spent.current;
    taken.sum += performance.now() - from;
    taken.count += 1;
    if (taken.count < TIMED) return;
    if (taken.sum / TIMED > TOO_LONG) setPlain((step) => Math.min(PIXELS.length - 1, step + 1));
    spent.current = { count: 0, sum: 0 };
  }, [picture, drive, trip, camera, view, shown, reduceMotion, dash]);
  useEffect(() => {
    follow(camera, drive, reduceMotion);
    draw();
  }, [draw, camera, drive, reduceMotion]);
  useEffect(() => {
    if (state === "driving") canvasRef.current?.focus({ preventScroll: true });
  }, [state]);

  // Changed while you're out: the road at once, the sky as weather does, or at once with reduced motion.
  useEffect(() => {
    if (!timed) changeWorld(trip, weather, rules);
  }, [timed, trip, weather, rules]);
  useEffect(() => {
    if (!reduceMotion) return;
    Object.assign(camera.air, goal);
    draw();
  }, [reduceMotion, camera, goal, draw]);

  const pause = useCallback(() => {
    interrupt(trip);
    setState("paused");
  }, [trip]);
  const nextStation = useCallback(() => {
    selectStation(STATIONS[(stationIndex(radio.stationId) + 1) % STATIONS.length].id);
    if (!radio.playing) toggleRadio();
  }, [radio.stationId, radio.playing]);
  const onKey = (code) => {
    if (code === "Escape") pause(); // instead of closing the window
    else if (code === "KeyV") onView();
    else if (code === "KeyH" && !timed) onShown();
    else if (code === "KeyR" && hasRadio) toggleRadio();
    else if (code === "KeyN" && hasRadio) nextStation();
    else return false;
    return true;
  };
  const { read, letGo, thumbProps } = useDriving({ driving, onKey });
  useEffect(() => {
    if (!driving) letGo();
  }, [driving, letGo]);

  // Everything there is to hear, for as long as it's being driven. It ends with it: paused, over or left, nothing goes on.
  const sound = useRef(null);
  const started = useRef(false);
  useEffect(() => {
    if (!driving) return undefined;
    const made = driveSound();
    if (!started.current && !drive.moved) made.start();
    started.current = true;
    sound.current = made;
    return () => {
      sound.current = null;
      made.stop();
    };
  }, [driving, drive]);

  useEffect(() => {
    if (!news) return undefined;
    const timer = setTimeout(() => setNews(null), WORDS_LAST);
    return () => clearTimeout(timer);
  }, [news]);

  const quiet = useRef(0); // steps before another knock is heard
  const pulled = useRef(false); // the handbrake
  useGameLoop({
    running: driving,
    onStep: () => {
      const input = read();
      const [lamps, way] = [drive.lamps.join(), drive.road];
      const { round, passed, what } = stepTrip(trip, input);
      follow(camera, drive, reduceMotion);
      easeAir(camera.air, goal);
      sound.current?.set(soundOf(drive, input, camera.air, inside, car));
      if (input.hand && !pulled.current) sound.current?.handbrake();
      pulled.current = input.hand;
      if (!drive.moved) return;
      const bolt = goal.flash ? lightningAt(drive.ticks) : null;
      if (bolt?.since === 0) sound.current?.thunder(bolt.place);
      passTime(trip, rules);
      if (trip.hour !== hour && drive.ticks % LOOK_UP === 0) {
        setHour(trip.hour);
        const now = timeAt(trip.hour);
        if (now !== time && shown === "all") setNews({ text: `${TIMES.find(({ id }) => id === now).name}.` });
      }
      if (!moved) setMoved(true);
      quiet.current -= 1;
      if (drive.knock > KNOCK && quiet.current <= 0) {
        sound.current?.knock(drive.hit, drive.knock / 12);
        quiet.current = 12;
      }
      const road = findRoad(drive.road); // it changes when you turn round
      if (drive.road !== way) setNews({ text: "Back the way you came." });
      if (what === "end") {
        lapSound(run.end.good && !trip.paused);
        setNews(null);
        setState("done");
        onFinish();
      } else if (what) {
        if (what === "broken") sound.current?.glass();
        const before = what === "call" ? beat?.splits?.[run.next - 1] : undefined;
        setNews({ text: newsText(run, what, trip.rivals.length && before !== undefined ? gapTo(run.made.at(-1).time - before, beat.who) : null) });
      } else if (round && timed && !run) {
        lapSound(!trip.paused && (!beat || trip.time < beat.time));
        setNews(null);
        setState("done");
        onFinish();
      } else if (round && !run) {
        if (lamps !== "true,true") setNews({ text: `Back at ${homeOf(road)}. Your headlights are mended.` });
      } else if (passed) {
        setNews({ text: `${nameAt(road, passed.metres)}, ${timeText(passed.time)}.${passed.gap === null ? "" : ` ${gapTo(passed.gap, beat.who)}.`}` });
      } else if (drive.lamps.join() !== lamps && !drive.lamps.every(Boolean)) {
        sound.current?.glass();
        setNews({ text: `${lampLine(drive.lamps)}${run ? "" : ` It’ll be mended at ${homeOf(road)}.`}` });
      }
      if (drive.ticks % 6 === 0) {
        setClock(timed ? drive.time : drive.travelled);
        if (run && !run.end) setNext(nextText(run, drive));
        if (!run) setGap(gapNow(trip));
        setWhere(nameAt(road, drive.at));
        setResting(!timed && !drive.turn && canTurn(drive));
      }
    },
    onDraw: draw,
    onAway: pause,
  });

  const changeSky = (part) => {
    if (part.time) {
      trip.hour = hourOf(part.time);
      setHour(trip.hour);
    }
    onChange(part);
  };
  const resume = () => {
    if (changing) setChanging("sky");
    setState("driving");
  };
  const learned = useCallback(() => {
    if (state === "learning") onLearned();
    setState(state === "learning" ? "driving" : "paused");
  }, [state, onLearned]);
  const extras = [["V", "Another view"], ["Esc", "Pause"], ...(hasRadio ? [["R", "Radio on or off"], ["N", "Next station"]] : []), ...(timed ? [] : [["H", "What’s on the screen"]])];
  const grain = dashGrain(width, height);
  const box = Object.fromEntries(Object.entries(dashParts(Math.ceil(width / grain), Math.ceil(height / grain)).radio).map(([part, value]) => [part, value * grain]));
  const key = (left, wide) => ({ left: left * scale, top: box.y * scale, width: wide * scale, height: box.height * scale });

  return (
    <div className="relative flex w-full flex-col gap-3">
      <div className={`st-night-drive-top flex items-center justify-between gap-x-3 gap-y-2 ${timed ? "" : "flex-wrap"} ${run ? "st-night-drive-job" : ""}`}>
        <div className={`min-w-0 ${shown === "all" ? "" : "invisible"}`}>
          <p className="font-display text-[1.25rem] leading-tight tabular-nums">{run ? leftText(leftOf(run)) : timed ? timeText(state === "done" ? trip.time : clock * 1000) : `${(clock / 1609.3).toFixed(1)} miles`}</p>
          <p className="text-sm tabular-nums text-[var(--st-ink-soft)]">{driver ? `${driver}. ` : ""}{run ? (state === "done" ? car.name : next) : !beat ? car.name : gap === null || !driving ? `${timeText(beat.time)} to beat` : <>{gapText(gap)}<span className="hidden sm:inline">{gapTo(gap, beat.who).slice(gapText(gap).length)}</span></>}</p>
        </div>
        <div className={`flex justify-end gap-2 ${timed ? "shrink-0" : "flex-wrap"}`}>
          {timed ? null : <button type="button" aria-expanded={Boolean(changing)} aria-controls={changing ? "night-tray" : undefined} onClick={() => setChanging(changing ? null : "sky")} className={`st-hand st-button ${changing ? "st-on" : ""}`}>Sky</button>}
          <button type="button" onClick={onView} className="st-hand st-button">{VIEWS.find(([id]) => id === nextOf(VIEWS, view))[1]}</button>
          <button type="button" disabled={!driving} onClick={pause} className="st-hand st-button">Pause</button>
        </div>
      </div>
      <div ref={boxRef} className={`st-night-drive ${changing ? "st-night-drive-low" : ""} relative w-full overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[#0d0d0d]`}>
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          tabIndex={0}
          aria-label={`${car.name} on ${road.name.toLowerCase()}, ${skyName(time, weather).toLowerCase()}. Drive with the arrow keys. Space is the handbrake.`}
          {...thumbProps}
          className="absolute left-0 top-0 touch-none select-none outline-none"
          style={{ width: width * scale, height: height * scale, imageRendering: "pixelated", WebkitTouchCallout: "none" }}
        />
        {inside && hasRadio && driving ? (
          <>
            <button type="button" onClick={toggleRadio} aria-label={`${radio.playing ? "Pause" : "Play"} radio, ${radio.station.name}`} className="st-hand st-dash-key" style={key(box.x, box.width - box.next - 2)} />
            <button type="button" onClick={nextStation} aria-label="Next station" className="st-hand st-dash-key" style={key(box.x + box.width - box.next, box.next)} />
          </>
        ) : null}
        {state === "paused" ? (
          <GameOverlay title="Paused" actions={[{ label: "Carry on", onClick: resume }, ...leave, { label: "Controls", onClick: () => setState("controls") }]}>
            {trip.paused ? <p className="text-[15px]">You’ve stopped the clock, so this job won’t be marked done. You can still finish it.</p> : null}
          </GameOverlay>
        ) : null}
        {state === "learning" || state === "controls" ? <Controls first={state === "learning"} extras={extras} onDone={learned} /> : null}
        {state === "done" ? (
          <GameOverlay title={run ? endText(run, { paused: trip.paused }).title : timeText(trip.time)} actions={after()}>
            {run ? <JobEnd trip={trip} /> : <Finish trip={trip} driver={driver} />}
          </GameOverlay>
        ) : null}
      </div>
      <p role="status" className="min-h-[1.5rem] text-center text-sm text-[var(--st-ink-soft)]">
        {state === "done" || state === "learning" || state === "controls" ? null : news ? <span className="text-[var(--st-ink)]">{news.text}</span> : moved && resting ? (
          <>
            <span className="st-with-keys">Hold Down and Left or Right to turn round.</span>
            <span className="st-with-thumbs">Keep braking and steer to turn round.</span>
          </>
        ) : moved ? (shown === "all" ? where : null) : (
          <>
            <span className="st-with-keys">Up to go, Down to brake, Left and Right to steer. Space is the handbrake.{timed ? ` The clock starts when you do.${run ? " Pausing means the job won’t be marked done." : ""}` : ""}</span>
            <span className="st-with-thumbs">Your left thumb steers, from wherever you put it. The right side brakes. The car goes by itself{timed ? `, and the clock starts when you touch the road.${run ? " Pausing means the job won’t be marked done" : ""}` : ""}.</span>
          </>
        )}
      </p>
      {changing ? (
        <section id="night-tray" aria-label="The night" className="space-y-3 border-t border-[var(--st-line)] pt-3">
          <TrayTop
            halves={[["sky", "Sky"], ["rules", "How it drives"]]}
            value={changing}
            onChange={(half) => {
              if (half === "rules" && driving) pause();
              setChanging(half);
            }}
          />
          {changing === "sky" ? <SkyChoices time={time} weather={weather} onChange={changeSky} /> : (
            <div className="flex flex-wrap gap-x-8 gap-y-3">
              <RuleChoices rules={rules} onChange={(part) => onChange({ rules: { ...rules, ...part } })} />
              <ShownChoice shown={shown} onChange={onChange} />
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
