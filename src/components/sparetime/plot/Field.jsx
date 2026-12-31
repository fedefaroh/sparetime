import { useCallback, useEffect, useRef, useState } from "react";
import Gauges from "@/components/sparetime/plot/Gauges";
import Goals from "@/components/sparetime/plot/Goals";
import Guide from "@/components/sparetime/plot/Guide";
import PlotMap from "@/components/sparetime/plot/PlotMap";
import Pockets from "@/components/sparetime/plot/Pockets";
import Rail from "@/components/sparetime/plot/Rail";
import Row from "@/components/sparetime/plot/Row";
import Settings from "@/components/sparetime/plot/Settings";
import Thumbs from "@/components/sparetime/plot/Thumbs";
import { ONE_PRESS, TABS, usePlotHands } from "@/components/sparetime/plot/usePlotHands";
import Wood, { Bench } from "@/components/sparetime/plot/Wood";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useEscape, useYard } from "@/components/sparetime/sportsground/useYard";
import { AWAY_EVENT } from "@/hooks/useGameLoop";
import { BEASTS } from "@/lib/plot-beasts";
import { goalsOf } from "@/lib/plot-guide";
import { litAt } from "@/lib/plot-beyond";
import { BREATH, clamp, eyes, guardOf, has, leftOf, step, wait, wake, weather } from "@/lib/plot-rules";
import { plotRain, plotSound, quietPlot } from "@/lib/plot-sound";
import { clockOf, endedBy, foundWords, handOf, hintFor, lookedAt, toldBy } from "@/lib/plot-words";

const RATE = 120; // steps a second
const KEEP = 8; // seconds between saves
const same = (a, b) => Object.keys(b).every((key) => a[key] === b[key]);
const under = (w) => {
  const [x, y, z] = eyes(w);
  return litAt(w, "sky", Math.floor(x), Math.floor(y), Math.floor(z)) < 15;
};
const wet = (w) => weather(w).rain > 0.3;

/** What's written under the picture at this moment. `say` is what's been found, finished or hinted at lately. */
const wordsOf = (w, say, touching) => ({
  clock: clockOf(w),
  near: (w.time < say.foundUntil ? say.found : lookedAt(w, touching)) || (w.time < say.hintUntil ? say.hint : ""),
  hand: handOf(w),
  careful: w.careful,
  slot: w.slot,
  row: JSON.stringify(w.row.map((id) => (id && has(w, id) ? [id, w.mode === "create" ? 0 : w.have[id], Math.round(leftOf(w, id) * 24) / 24] : [null, 0, 1]))),
  flying: w.fly,
  hp: Math.ceil(w.hp),
  food: Math.ceil(w.food),
  breath: Math.ceil((Math.max(0, w.breath) / BREATH) * 20),
  guard: guardOf(w),
});

/**
 * One plot, `w`, from the gate onwards. A rail over it goes to everything else there is, and stops it meanwhile. `onKeep(speed)` saves it, every few seconds and whenever you stop; `onAfresh` starts again on
 * new ground, and `onGate` goes back to choose another.
 */
export default function Field({ w, begun, speed: quick, onKeep: keepIt, onAfresh, onGate }) {
  const { reduceMotion } = useSparetime();
  const { tall } = useYard();
  const [speed, setSpeed] = useState(quick);
  const [hard, setHard] = useState(w.hard);
  const [at, setAt] = useState({ what: "pockets" }); // what's open: your pockets, or the thing you're standing at
  const [night, setNight] = useState(0); // goes up each time you sleep, for the dark to come and go
  const onKeep = () => keepIt(speed);
  const view = useRef(null);
  const hostRef = useRef(null);
  const gameRef = useRef(null);
  const fieldRef = useRef(null);
  const crossRef = useRef(null);
  const compass = useRef(null);
  const did = useRef(new Set());
  const say = useRef({ found: "", foundUntil: -1, hint: "", hintUntil: -1 });
  const [ready, setReady] = useState("no"); // "no", "yes", or "never" when the browser won't draw it
  const [first, setFirst] = useState(!begun); // nobody's been in here before, so it starts with how it's played
  const [shown, setShown] = useState(begun ? "play" : "guide"); // "play", a place on the rail ("pockets", "goals", "guide", "map", "settings"), "again" or "dead"
  const [round, setRound] = useState(0); // the picture's made again after the browser takes it away
  const [filled, setFilled] = useState(false);
  const [words, setWords] = useState(() => wordsOf(w, say.current, false));
  const playing = shown === "play" && ready === "yes";

  const stop = (next) => {
    if (shown !== "play") return;
    letGo();
    quietPlot();
    onKeep();
    setShown(next);
  };
  const hands = usePlotHands({
    playing, fieldRef, speed, onDid: (what) => did.current.add(what), onOpen: (what) => open(what),
  });
  const { read, after, letGo, take, pointing, touching } = hands;
  const go = useCallback(() => {
    letGo();
    setFirst(false);
    setShown("play");
  }, [letGo]);
  /** Goes to a place on the rail, or back to the game from the one that's open. */
  const open = (what) => {
    if (shown === "dead") return;
    if (what === "play" || what === shown) {
      go();
      return;
    }
    if (what === "pockets") {
      did.current.add("pockets");
      setAt({ what: "pockets" });
    }
    if (shown === "play") stop(what);
    else setShown(what);
  };
  const waitFor = (hour, until) => {
    wait(w, hour, until);
    go();
  };
  useEscape(() => {
    if (shown === "again") setShown("settings");
    else if (shown !== "dead") go();
  });
  const raining = shown === "settings" && wet(w);

  // Whatever happens to the window, the plot's kept as it is.
  const latest = useRef({});
  useEffect(() => {
    latest.current = { stop, open, onKeep, touching };
  });
  useEffect(() => {
    const keep = () => latest.current.onKeep();
    window.addEventListener("pagehide", keep);
    return () => {
      window.removeEventListener("pagehide", keep);
      quietPlot();
      keep();
    };
  }, []);

  useEffect(() => {
    let gone = false;
    let made = null;
    const canvas = document.createElement("canvas");
    const lost = (event) => {
      event.preventDefault();
      if (gone) return;
      setShown((now) => (now === "play" ? "settings" : now));
      setReady("no");
      setRound((now) => now + 1);
    };
    canvas.addEventListener("webglcontextlost", lost);
    hostRef.current.append(canvas);
    import("@/lib/plot-view").then(({ createView }) => {
      if (gone) return;
      made = createView(canvas, w);
      view.current = made;
      setReady("yes");
    }).catch(() => !gone && setReady("never"));
    return () => {
      gone = true;
      view.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [round, w]);

  const paint = useCallback((dt) => view.current?.draw(w, dt, reduceMotion, null), [w, reduceMotion]);

  // Every time it carries on, the picture takes the keys and asks for the mouse.
  useEffect(() => {
    if (!playing) return;
    fieldRef.current.focus({ preventScroll: true });
    take();
  }, [playing, take]);

  useEffect(() => {
    if (!playing) return undefined;
    let frame = null;
    let before = null;
    let owed = 0;
    let kept = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, before === null ? 0.016 : (now - before) / 1000);
      before = now;
      const doing = read(w, dt, view.current.toward);
      owed += dt;
      const steps = Math.min(6, Math.floor(owed * RATE + 1e-6));
      if (steps > 0) {
        const each = { ...doing, dyaw: doing.dyaw / steps, dpitch: doing.dpitch / steps };
        for (let i = 0; i < steps; i += 1) {
          step(w, each, 1 / RATE);
          for (const one of ONE_PRESS) delete each[one];
        }
        owed = clamp(owed - steps / RATE, 0, 0.02);
      } else { // a screen quicker than the steps still turns every time
        w.yaw += doing.dyaw;
        w.pitch = clamp(w.pitch + doing.dpitch, -1.54, 1.54);
        after(doing);
      }
      for (const event of w.events) {
        view.current.took(event, w);
        plotSound(event);
        if (event.type === "found") Object.assign(say.current, { found: foundWords(w, event.id), foundUntil: w.time + 7 });
        const told = toldBy(event);
        if (told) Object.assign(say.current, { found: told, foundUntil: w.time + 4 });
        if (event.type === "slept") setNight((n) => n + 1);
        if (event.type === "open") {
          did.current.add(event.what);
          setAt({ what: event.what, i: event.i });
          latest.current.stop("pockets");
        }
        if (event.type === "died") latest.current.stop("dead");
      }
      w.events.length = 0;
      plotRain(weather(w).rain, under(w));
      const goals = goalsOf(w.mode);
      for (let was = w.learnt; goals[was]?.done(w, did.current); was = w.learnt) {
        w.learnt += 1;
        const next = goals[w.learnt];
        if (w.time > say.current.foundUntil || next) Object.assign(say.current, { hint: `Done: ${goals[was].title.toLowerCase()}. ${next ? `Next: ${next.title.toLowerCase()}.` : "That’s all of them."}`, hintUntil: w.time + 7 });
      }
      if (w.learnt > 5 && w.time > say.current.hintUntil) {
        const { robin } = view.current;
        const hint = hintFor(w, robin.sure > 0 && Math.hypot(robin.at[0] - w.x, robin.at[2] - w.z) < 14);
        if (hint) Object.assign(say.current, { hint, hintUntil: w.time + 9 });
      }
      crossRef.current.hidden = pointing();
      compass.current?.();
      paint(dt);
      const next = wordsOf(w, say.current, latest.current.touching);
      setWords((was) => (same(was, next) ? was : next));
      kept += dt;
      if (kept > KEEP) {
        kept = 0;
        latest.current.onKeep();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const away = () => latest.current.stop("settings");
    const hidden = () => document.hidden && away();
    window.addEventListener("blur", away);
    window.addEventListener(AWAY_EVENT, away);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", away);
      window.removeEventListener(AWAY_EVENT, away);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [playing, w, paint, read, after, pointing]);

  // While it's stopped, the picture's only drawn when it has to be.
  useEffect(() => {
    if (playing || ready !== "yes") return undefined;
    const observer = new ResizeObserver(() => paint(0));
    observer.observe(fieldRef.current);
    return () => observer.disconnect();
  }, [playing, ready, paint]);

  // The letters on the rail work from wherever you are.
  useEffect(() => {
    if (shown === "play" || shown === "dead" || shown === "again") return undefined;
    const onKeyDown = (event) => {
      const what = event.code === "Escape" ? "play" : TABS[event.code];
      if (!what || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault(); // Escape goes back to the game, instead of leaving
      event.stopPropagation();
      if (!event.repeat) latest.current.open(what);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [shown]);

  useEffect(() => {
    const changed = () => setFilled(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  const fill = () => (document.fullscreenElement ? document.exitFullscreen() : gameRef.current.requestFullscreen()).catch(() => {});
  const screen = !touching && document.fullscreenEnabled ? [{ label: filled ? "Leave full screen" : "Fill the screen", onClick: fill }] : [];
  const row = <Row row={JSON.parse(words.row)} slot={words.slot} onPick={(i) => { w.slot = i; }} />;
  const survive = w.mode === "survive";
  const waits = survive ? [] : [
    { label: "Wait for morning", onClick: () => waitFor(7) },
    { label: "Wait for evening", onClick: () => waitFor(18.4) },
    { label: "Wait for night", onClick: () => waitFor(21.5) },
    { label: raining ? "Wait for it to stop" : "Wait for rain", onClick: () => waitFor(0, (now) => (raining ? weather(now).rain < 0.05 : weather(now).rain > 0.6 && now.hour > 7 && now.hour < 16)) },
  ];
  const setMonsters = (i) => {
    w.hard = i;
    setHard(i);
    if (!i) w.beasts = w.beasts.filter((b) => !BEASTS[b.id].bad || BEASTS[b.id].stays);
  };
  const name = { quiet: "Your plot", survive: "Survival", create: "Creative" }[w.mode];

  return (
    <div ref={gameRef} className={`st-plot-room ${touching ? "st-plot-touch" : ""} ${tall ? "st-plot-tall" : ""}`}>
      <Rail w={w} open={shown === "again" ? "settings" : shown} clock={words.clock} touching={touching} shut={shown === "dead" || ready !== "yes"} onOpen={open} showRef={compass} />
      <div className="st-plot-stage">
        <div ref={fieldRef} tabIndex={0} role="group" aria-label={`${name}, seen through your own eyes`} {...hands.turnProps} className="st-plot-field">
          <div ref={hostRef} className="st-plot-picture" />
          {ready !== "yes" ? null : (
            <div className="st-plot-hud">
              <div ref={crossRef} aria-hidden="true" className="st-plot-cross" hidden={!playing} />
              <div className="st-plot-foot">
                <p>{playing ? words.near : ""}</p>
                <p>{words.hand}</p>
                {survive ? <Gauges hp={words.hp} food={words.food} breath={words.breath} guard={words.guard} /> : null}
                {touching ? null : row}
              </div>
            </div>
          )}
          {night ? <div key={night} aria-hidden="true" className="st-plot-night" /> : null}
          {ready === "no" ? <p className="st-plot-wait">One moment…</p> : null}
          {ready === "never" ? (
            <Bench title="This can’t be drawn here" actions={[{ label: "Try again", onClick: () => { setReady("no"); setRound((now) => now + 1); } }, { label: "Back to the gate", onClick: onGate }]}>
              <p>Plot needs 3D pictures, and this browser won’t give it any. Updating it, or trying another one, may help. Whatever you’ve built is safe.</p>
            </Bench>
          ) : shown === "again" ? (
            <Bench title="Start again?" actions={[{ label: "Keep it", onClick: () => setShown("settings") }, { label: "Start again", onClick: onAfresh }]}>
              <p>Everything you’ve built and gathered here goes, and the ground goes back to how it was. It can’t be undone. {survive ? "Your quiet plot and Creative" : w.mode === "create" ? "Your quiet plot and Survival" : "Survival and Creative"} aren’t touched.</p>
            </Bench>
          ) : shown === "dead" ? (
            <Bench title={endedBy(w.by)} actions={[{ label: "Wake up", onClick: () => { wake(w); setNight((n) => n + 1); go(); } }]}>
              <p>You’ll be {w.home ? "in your bed" : "at the gate"}, and it’ll be morning. What you were carrying is where it fell, and it’s marked on the map.</p>
            </Bench>
          ) : null}
        </div>
        {touching && ready === "yes" ? (
          <Wood className="st-plot-deck">
            {row}
            <Thumbs hands={hands} mode={w.mode} careful={words.careful} flying={words.flying} />
          </Wood>
        ) : null}
        {shown === "pockets" ? <Pockets w={w} at={at} onBack={go} /> : null}
        {shown === "goals" ? <Goals w={w} touching={touching} onBack={go} /> : null}
        {shown === "guide" ? <Guide mode={w.mode} touching={touching} first={first} onBack={go} /> : null}
        {shown === "map" ? <PlotMap w={w} touching={touching} onBack={go} /> : null}
        {shown === "settings" ? <Settings mode={w.mode} hard={hard} onHard={setMonsters} speed={speed} onSpeed={setSpeed} waits={waits} screen={screen} touching={touching} onAgain={() => setShown("again")} onGate={onGate} onBack={go} /> : null}
      </div>
      <p role="status" className="sr-only">{playing ? words.near : ""}</p>
    </div>
  );
}
