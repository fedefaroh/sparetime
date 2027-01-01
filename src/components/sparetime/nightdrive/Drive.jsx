import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Controls from "@/components/sparetime/nightdrive/Controls";
import JobEnd from "@/components/sparetime/nightdrive/JobEnd";
import Finish from "@/components/sparetime/nightdrive/Finish";
import { RuleChoices, ShownChoice } from "@/components/sparetime/nightdrive/SkyChoices";
import { useAround } from "@/components/sparetime/nightdrive/useAround";
import { useDriving } from "@/components/sparetime/nightdrive/useDriving";
import { useRadioKey } from "@/components/sparetime/nightdrive/useRadioKey";
import Wheel from "@/components/sparetime/nightdrive/Wheel";
import { useGameLoop } from "@/hooks/useGameLoop";
import { lapSound } from "@/lib/game-sounds";
import { KNOCK, carOf } from "@/lib/night-drive";
import { dashParts } from "@/lib/night-drive-dash";
import { isWide, scaleFor } from "@/lib/night-drive-dashboard";
import { clockText, endText, leftOf, leftText, newsText, nextText } from "@/lib/night-drive-jobs";
import { createCamera, drawDrive, follow, dashGrain } from "@/lib/night-drive-draw";
import { Light } from "@/lib/night-drive-light";
import { hasField } from "@/lib/night-drive-field";
import { hasPeak } from "@/lib/night-drive-peak";
import { blinking, drawPulledOver } from "@/lib/night-drive-pulled-over";
import { inHand } from "@/components/sparetime/nightdrive/usePad";
import { shakePad } from "@/lib/gamepad";
import { feelThrough } from "@/lib/night-drive-feel";
import { nearestOf, passedOver, placeOf, spotIn } from "@/lib/night-drive-heard";
import { driveSound, soundOf } from "@/lib/night-drive-sound";
import { goOn, noteOf } from "@/lib/night-drive-onward";
import { findRoad, homeOf, isMade, nameAt, slopeAt } from "@/lib/night-drive-roads";
import { followAround, isAround } from "@/lib/night-drive-seen";
import { createShare, nextSize, nextStep, workersFor } from "@/lib/night-drive-share";
import { VIEWS, gapTo, nextOf, timeText } from "@/lib/night-drive-saved";
import { TIMES, WEATHERS, airOf, easeAir, hourOf, lightningAt, skyName, timeAt } from "@/lib/night-drive-sky";
import { canTurn } from "@/lib/night-drive-turn";
import { seeTraffic } from "@/lib/night-drive-traffic";
import { changeWorld, gapNow, interrupt, othersOf, passTime, stepTrip, toBeat } from "@/lib/night-drive-trip";
import { recallRadio, selectStation, toggleRadio, useRadio } from "@/lib/playback";
import { STATIONS, stationIndex } from "@/lib/radio-stations";

const PIXELS = [900_000, 520_000, 330_000, 180_000, 100_000, 57_600]; // about how many the picture is drawn with, whatever its size on screen
const ALONE = 3; // where in that list a machine starts that has to draw it all by itself
const [TIMED, TOO_LONG] = [90, 11]; // so many pictures, taking this many ms each, and on its own it moves on to fewer pixels
const [SLOW, EASY, STOPPED, FEWEST] = [24, 17.5, 100, 3]; // where the graphics chip draws it: ms between pictures that are too many, that are few enough to try for more, that mean the page was put aside, and the furthest along that list it goes
let settled = {}; // where in the list this machine came to rest on each road, for the next drive on it
const WORDS_LAST = 5000; // ms a line of news stays
const STARTS = { "data-pad-start": "" }; // what a controller's start button presses
const INSTRUCTIONS = [["st-with-keys", "Up to go, Left and Right to steer."], ["st-with-thumbs", "Left thumb steers. The right side brakes."], ["st-with-pad", "Right trigger to go, left stick to steer."]];
const SHORT = { late: "Late", dawn: "Dawn" }; // what won't go on a key
const LOOK_UP = 30; // steps between one look at how late it's got and the next

const lampLine = ([left, right]) => (!left && !right ? "Both headlights are gone." : `Your ${left ? "right" : "left"} headlight’s gone.`);

/** Makes a canvas the size of a picture, only when there's one to go straight onto it, because changing its size empties it. */
function sizedTo(canvas, { width, height }) {
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  return canvas.getContext("2d");
}

/** What's outside: the road from where you're sitting, or the car from the side of it once you've pulled over. `drawing` is told how to draw it, for the loop that drives: at once or not, how much of the next step has gone by, and where everything was a step ago. */
function Outside({ box: { width: W, height: H, stage, dots }, trip, camera, goal, view, shown, pulled, around, drawing, thumbProps, canvasRef, label, radio, children }) {
  const { drive, timed, run } = trip;
  const { reduceMotion } = useSparetime();
  // Whole pixels, as near as they come to the same number of them on any screen.
  const helpers = typeof navigator === "undefined" ? 0 : workersFor(navigator.hardwareConcurrency ?? 2);
  // How much simpler the picture is, on a machine that needs it. Rain takes more drawing than a clear night does, and some roads more than others.
  const round = around && (!pulled || isMade(drive.road) || hasField(findRoad(drive.road)) || hasPeak(findRoad(drive.road))); // it can be looked at all the way round
  const where = `${drive.road}${goal.rain > 0.3 ? ", wet" : ""}${round ? ", all round" : ""}`;
  const [steps, setSteps] = useState(settled);
  const start = round ? 0 : helpers ? (helpers < 4 ? 1 : 0) : ALONE;
  const plain = steps[where] ?? start;
  const place = useRef(null);
  useEffect(() => {
    place.current = { where, start };
    settled = steps;
  }, [where, start, steps]);
  const setPlain = useCallback((change) => {
    const { where: at, start: usual } = place.current;
    setSteps((all) => {
      const [now, next] = [all[at] ?? usual, change(all[at] ?? usual)];
      return now === next ? all : { ...all, [at]: next };
    });
  }, []);
  const scale = scaleFor(...stage, PIXELS[plain], dots);
  const [width, height] = [Math.max(120, Math.ceil(W / scale)), Math.max(60, Math.ceil(H / scale))];
  const picture = useMemo(() => new Light(width, height), [width, height]);
  const spent = useRef({ count: 0, sum: 0, at: null });
  const tick = useRef(0);
  // The picture's shared out between workers where there are any, and drawn here where there aren't, or when it's wanted at once.
  const share = useRef(null);
  useEffect(() => {
    const made = createShare(helpers, {
      onPicture: (strips, size) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = sizedTo(canvas, size);
        for (const { from, to, pixels } of strips) context.putImageData(new ImageData(new Uint8ClampedArray(pixels), to - from, size.height), from, 0);
      },
      onPace: (pace) => setPlain((step) => nextSize(PIXELS, step, pace)),
      onFail: () => {
        share.current = null;
        setPlain((step) => Math.max(step, ALONE));
      },
    });
    share.current = made;
    return () => {
      share.current = null;
      made?.close();
    };
  }, [helpers, canvasRef, setPlain]);
  const begun = useRef(false);
  const draw = useCallback((atOnce = false, part = 0, note = null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const lookNow = () => (pulled ? { view: "out", shown: "nothing", tick: tick.current, still: reduceMotion, call: run?.lamps }
      : { view, shown, still: reduceMotion, radio, others: othersOf(trip), call: run?.lamps, unlit: Boolean(run?.job.unlit), reading: run ? leftText(leftOf(run)).split(" ") : timed ? [clockText(drive.time * 1000), "time"] : null });
    if (round) {
      const context = sizedTo(canvas, { width, height });
      if (!around.world) { // for a moment, if you set off before it was ready
        context.fillRect(0, 0, width, height);
        return;
      }
      const putBack = goOn(trip, camera, note, part);
      context.drawImage(around.world.draw({ width, height, drive, camera, look: { ...lookNow(), part } }), 0, 0);
      putBack();
      if (pulled) return;
      const [now, taken] = [performance.now(), spent.current];
      const since = taken.at === null ? STOPPED : now - taken.at;
      taken.at = now;
      if (since >= STOPPED) return;
      taken.sum += since;
      taken.count += 1;
      if (taken.count < TIMED) return;
      const next = nextStep({ ...taken.pace, step: plain }, taken.sum / TIMED, { slow: SLOW, easy: EASY, fewest: FEWEST });
      taken.pace = next;
      if (next.step !== plain) setPlain(() => next.step);
      Object.assign(taken, { count: 0, sum: 0 });
      return;
    }
    if (share.current && !atOnce) {
      share.current.draw(() => ({ width, height, scene: { drive, camera, look: lookNow(), pulled }, road: findRoad(drive.road.replace(/-back$/, "")) }));
      return;
    }
    const from = performance.now();
    if (pulled) drawPulledOver(picture, drive, camera, lookNow());
    else drawDrive(picture, drive, camera, lookNow());
    picture.show(sizedTo(canvas, picture));
    if (pulled || atOnce) return;
    const taken = spent.current;
    taken.sum += performance.now() - from;
    taken.count += 1;
    if (taken.count < TIMED) return;
    if (taken.sum / TIMED > TOO_LONG) setPlain((step) => Math.min(PIXELS.length - 1, step + 1));
    spent.current = { ...taken, count: 0, sum: 0, at: null };
  }, [round, around, picture, plain, width, height, drive, trip, run, timed, camera, view, shown, pulled, reduceMotion, radio, canvasRef, setPlain]);
  useLayoutEffect(() => {
    drawing.current = draw;
    if (!pulled || (round && !camera.around)) (round ? followAround : follow)(camera, drive, reduceMotion);
    // The first is wanted at once. After that the last one stays up until the next is ready.
    draw(!begun.current);
    begun.current = true;
  }, [draw, drawing, camera, drive, pulled, round, reduceMotion]);
  // Stopped at the side, only the hazard lights and the weather go on, and a few pictures a second are enough for that.
  const last = useRef({ at: 0, lit: false });
  useGameLoop({
    running: pulled && !reduceMotion,
    onStep: () => {
      tick.current += 1;
      easeAir(camera.air, goal);
    },
    onDraw: () => {
      const lit = blinking(tick.current, false);
      if (lit === last.current.lit && tick.current - last.current.at < 6) return;
      last.current = { at: tick.current, lit };
      draw();
    },
  });
  return (
    <>
      <canvas ref={canvasRef} tabIndex={pulled ? -1 : 0} aria-label={label} {...thumbProps} className="touch-none select-none outline-none" style={{ width: width * scale, height: height * scale, WebkitTouchCallout: "none" }} />
      {children?.({ width, height, scale })}
    </>
  );
}

/**
 * Behind the wheel. States: driving (which includes waiting to set off), learning before anybody's first drive, paused, controls (looked up while paused), and done once it's been timed.
 * `onLearned` is told once they've seen the controls; without it there's nothing to learn.
 * `view` is where you see it from, and `shown` how much is written on the screen. `driver` is who's driving, with friends. In Just Drive `rules` and `onChange`
 * change the night as you go. `leave` is the keys once it's paused, and `after()` gives them once it's over: { label, short, onClick }.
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
  const radioKey = useRadioKey();
  const canvasRef = useRef(null);
  const drawing = useRef(null);
  const [state, setState] = useState(startPaused ? "paused" : onLearned ? "learning" : "driving");
  const goal = useMemo(() => airOf(hour, weather), [hour, weather]);
  const [camera] = useState(() => ({ ...createCamera(), air: { ...goal } }));
  const made = useAround(drive.road);
  const around = isAround(drive.road) && !made.failed ? made : null; // painted, where there's nothing to draw it with
  const [open, setOpen] = useState(null); // which of the night's controls are out: "sky", or "rules", which only change while it's stopped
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

  const dash = useMemo(
    () => (hasRadio ? { on: radio.playing, name: radio.station.name, dial: stationIndex(radio.stationId) / (STATIONS.length - 1) } : null),
    [hasRadio, radio.playing, radio.station, radio.stationId],
  );
  const draw = useCallback((part, before) => drawing.current?.(false, part, before), []);
  const note = useRef(null); // where everything was a step ago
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
  const { mainRef, keyProps } = useFreshKeys(driving ? null : state);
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
  const heard = useRef({}); // what there was to hear a step ago
  useEffect(() => {
    if (!driving) return undefined;
    const made = driveSound(car);
    if (!started.current && !drive.moved) made.start();
    started.current = true;
    heard.current = {};
    sound.current = made;
    return () => {
      sound.current = null;
      made.stop();
    };
  }, [driving, drive, car]);

  useEffect(() => {
    if (!news) return undefined;
    const timer = setTimeout(() => setNews(null), WORDS_LAST);
    return () => clearTimeout(timer);
  }, [news]);

  /** Everything to be heard at this step, and whatever has only just happened. */
  const hear = (input) => {
    const made = sound.current;
    if (!made) return [];
    const was = heard.current;
    const here = findRoad(drive.road);
    const near = nearestOf(seeTraffic(trip.traffic, drive), drive, was.near);
    made.set(soundOf(drive, input, camera.air, inside, car, { place: placeOf(here, drive), near, slope: slopeAt(here, drive.at) }));
    const over = passedOver(here, was.spot, drive);
    over.forEach(made.over);
    if (drive.gear > was.gear) made.gear();
    const foot = drive.ride?.gas ?? input.gas;
    if (was.foot > 0.8 && foot <= 0.8 && drive.revs > 0.66) made.pops();
    heard.current = { near, spot: spotIn(drive), gear: drive.gear, foot };
    return over;
  };
  const quiet = useRef(0); // steps before another knock is heard
  const pulled = useRef(false); // the handbrake
  const shook = useRef(0); // the step a knock has finished shaking the controller
  const stepped = useRef(false); // whether anything's moved since the last picture: on a fast screen, not always
  useGameLoop({
    running: driving,
    onStep: () => {
      stepped.current = true;
      const input = read();
      const [lamps, way] = [drive.lamps.join(), drive.road];
      if (around) note.current = noteOf(trip, camera);
      const { round, passed, what } = stepTrip(trip, input);
      (around ? followAround : follow)(camera, drive, reduceMotion);
      easeAir(camera.air, goal);
      const over = hear(input);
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
      const hit = drive.knock > KNOCK && quiet.current <= 0;
      if (!reduceMotion && inHand()) {
        const felt = feelThrough(drive, over, hit ? drive.knock / 12 : 0);
        if (felt && (hit || drive.ticks >= shook.current)) shakePad(felt);
        if (hit) shook.current = drive.ticks + 12;
      }
      if (hit) {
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
    onDraw: (part) => {
      if (around && drive.moved) draw(part, note.current); // as often as the screen can show it
      else if (stepped.current) draw();
      stepped.current = false;
    },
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
    if (open === "rules") setOpen(null);
    setState("driving");
  };
  const learned = useCallback(() => {
    if (state === "learning") onLearned();
    setState(state === "learning" ? "driving" : "paused");
  }, [state, onLearned]);
  const extras = [["V", "Another view", "y"], ["Esc", "Pause", "start"], ...(hasRadio ? [["R", "Radio on or off", "lb"], ["N", "Next station", "rb"]] : []), ...(timed ? [] : [["H", "What’s on the screen", "x"]])];
  const reading = run ? leftText(leftOf(run)) : timed ? timeText(clock * 1000) : `${(clock / 1609.3).toFixed(1)} miles`; // what the dashboard says, in words
  // What the dashboard's window says: the news, or how to drive until you do, or where you are.
  const said = news ? news.text : !moved ? run ? "The clock starts when you go. If you pause, the job won’t be marked done." : INSTRUCTIONS.map(([who, how]) => (
    <span key={who} className={who}>{how}{timed ? " The clock starts when you do." : ""}</span>
  )) : resting ? (
    <>
      <span className="st-with-keys">Hold Down and Left or Right to turn round.</span>
      <span className="st-with-thumbs">Keep braking and steer to turn round.</span>
      <span className="st-with-pad">Keep braking and steer to turn round.</span>
    </>
  ) : run ? next : shown === "all" ? <b>{where}</b> : null;
  const chasing = driver || (beat && !run) ? `${driver ? `${driver}. ` : ""}${!beat ? car.name : gap === null ? `${timeText(beat.time)} to beat` : gapTo(gap, beat.who)}` : null;
  const side = driving ? <>{inside && shown === "all" ? reading : <span className="sr-only">{reading}</span>}{chasing ? ` ${chasing}` : null}</> : null;

  const toggle = (what) => () => setOpen(open === what ? null : what);
  const sky = { id: "sky", label: "Sky", on: open === "sky", onClick: toggle("sky"), more: { "aria-expanded": open === "sky" } };
  const skies = [
    TIMES.map(({ id, name }) => ({ id: `time-${id}`, label: name, words: SHORT[id], on: time === id, onClick: () => changeSky({ time: id }), more: { "aria-pressed": time === id } })),
    WEATHERS.map(({ id, name }) => ({ id: `weather-${id}`, label: name, on: weather === id, onClick: () => onChange({ weather: id }), more: { "aria-pressed": weather === id } })),
  ];
  const keyOf = ({ label, short, onClick }) => ({ id: label, label, words: short, onClick });
  const seenFrom = VIEWS.find(([id]) => id === view)[1];
  /** The keys there are now, for a screen this size. */
  const rows = (W, H) => {
    const wide = isWide(W, H);
    const inRows = (...lists) => (wide ? [lists.flat()] : lists.filter((list) => list.length));
    if (state === "learning") return [[{ id: "go", label: "Set off", mainRef, onClick: learned, more: STARTS }]];
    if (state === "controls") return [[{ id: "go", label: "Back to the car", mainRef, onClick: learned, more: STARTS }]];
    if (state === "done") return [after().map((each, i) => ({ ...keyOf(each), ...(i ? {} : { mainRef }) }))];
    const nights = open === "sky" && !timed ? inRows(...skies) : [];
    if (driving) return [...nights, [...(timed ? [] : [sky]), { id: "view", label: `Seen from: ${seenFrom}. Change it`, words: seenFrom, onClick: onView }, { id: "pause", label: "Pause", onClick: pause }]];
    const on = { id: "on", label: "Carry on", mainRef, onClick: resume, more: STARTS };
    const rules = { id: "rules", label: "Rules, how it drives", words: "Rules", on: open === "rules", onClick: toggle("rules"), more: { "aria-expanded": open === "rules" } };
    if (open === "sky") return [...nights, [on, sky, rules]];
    if (open === "rules") return [[on, sky, rules]];
    const [first, ...others] = [...leave].sort((a, b) => (b.label === "Start again") - (a.label === "Start again"));
    const controls = { id: "controls", label: "Controls", onClick: () => setState("controls") };
    return inRows([on, keyOf(first)], [...(timed ? [] : [sky, rules]), controls, ...(radioKey ? [radioKey] : [])], others.map(keyOf));
  };
  const title = { learning: "Before you set off", controls: "Controls", paused: "Pulled over" }[state] ?? (state !== "done" ? null : run ? endText(run, { paused: trip.paused }).title : timeText(trip.time));
  const body = state === "learning" || state === "controls" ? <Controls title={title} extras={extras} onDone={learned} />
    : state === "done" ? <><h2>{title}</h2>{run ? <JobEnd trip={trip} /> : <Finish trip={trip} driver={driver} />}</>
      : state === "paused" && open === "rules" ? (
        <div className="st-wheel-rules">
          <RuleChoices rules={rules} onChange={(part) => onChange({ rules: { ...rules, ...part } })} />
          <ShownChoice shown={shown} onChange={onChange} />
        </div>
      ) : null;
  const line = driving ? said : trip.paused ? "You’ve stopped the clock, so this job won’t be marked done. You can still finish it." : <><b>Pulled over.</b> {where}, {reading}{timed ? "" : " in"}.</>;

  return (
    <Wheel heading={driving ? "Driving" : title} rows={rows} line={line} side={side} body={body} edge={!driving || view !== "behind"} dialog={driving ? null : title} keyProps={keyProps} onEscape={state === "paused" ? resume : null}>
      {(box) => (
        <Outside
          box={box}
          trip={trip}
          camera={camera}
          goal={goal}
          view={view}
          shown={shown}
          pulled={state === "paused" || state === "controls" || state === "done"}
          around={around}
          drawing={drawing}
          canvasRef={canvasRef}
          thumbProps={thumbProps}
          radio={dash}
          label={`${car.name} on ${road.name.toLowerCase()}, ${skyName(time, weather).toLowerCase()}. Drive with the arrow keys. Space is the handbrake.`}
        >
          {inside && hasRadio && driving ? ({ width, height, scale }) => {
            const grain = dashGrain(width, height);
            const at = Object.fromEntries(Object.entries(dashParts(Math.ceil(width / grain), Math.ceil(height / grain)).radio).map(([part, value]) => [part, value * grain]));
            const key = (left, across) => ({ left: left * scale, top: at.y * scale, width: across * scale, height: at.height * scale });
            return (
              <>
                <button type="button" onClick={toggleRadio} aria-label={`${radio.playing ? "Pause" : "Play"} radio, ${radio.station.name}`} className="st-hand st-dash-key" style={key(at.x, at.width - at.next - 2)} />
                <button type="button" onClick={nextStation} aria-label="Next station" className="st-hand st-dash-key" style={key(at.x + at.width - at.next, at.next)} />
              </>
            );
          } : null}
        </Outside>
      )}
    </Wheel>
  );
}
