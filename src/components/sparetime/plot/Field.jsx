import { useCallback, useEffect, useRef, useState } from "react";
import Keys from "@/components/sparetime/plot/Keys";
import Panel from "@/components/sparetime/plot/Panel";
import Pockets from "@/components/sparetime/plot/Pockets";
import Row from "@/components/sparetime/plot/Row";
import Thumbs from "@/components/sparetime/plot/Thumbs";
import { ONE_PRESS, usePlotHands } from "@/components/sparetime/plot/usePlotHands";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { AWAY_EVENT } from "@/hooks/useGameLoop";
import { H, N } from "@/lib/plot-land";
import { clamp, eyes, step, wait, weather } from "@/lib/plot-rules";
import { SPEEDS } from "@/lib/plot-saved";
import { plotRain, plotSound, quietPlot } from "@/lib/plot-sound";
import { LESSONS, clockOf, foundWords, handOf, hintFor, lookedAt } from "@/lib/plot-words";

const RATE = 120; // steps a second
const KEEP = 8; // seconds between saves
const SEAT = { x: 60.5, y: 22.6, z: 74, yaw: 0.62, pitch: -0.02 }; // where the cottage is seen from before you go in
const same = (a, b) => Object.keys(b).every((key) => a[key] === b[key]);
const under = (w) => {
  const [x, y, z] = eyes(w);
  return w.light.sky[(Math.min(H - 1, Math.floor(y)) * N + Math.floor(z)) * N + Math.floor(x)] < 15;
};
const wet = (w) => weather(w).rain > 0.3;

/** What's written over the picture at this moment. `say` is what's been found or hinted at lately. */
const wordsOf = (w, say, touching) => ({
  lesson: LESSONS[w.learnt]?.[touching ? "thumbs" : "keys"] ?? (w.time < say.hintUntil ? say.hint : ""),
  clock: clockOf(w),
  near: w.time < say.foundUntil ? say.found : lookedAt(w, touching),
  hand: handOf(w),
  careful: w.careful,
  slot: w.slot,
  row: JSON.stringify(w.row.map((id) => (id && w.have[id] > 0 ? [id, w.have[id]] : [null, 0]))),
});

/**
 * The plot, `w`, from the way in onwards. `begun` says whether it's one that was left. `onKeep` saves it, every few seconds and
 * whenever you stop, and `onAfresh` starts again on new ground.
 */
export default function Field({ w, begun, speed, onSpeed, onKeep, onAfresh }) {
  const { reduceMotion } = useSparetime();
  const view = useRef(null);
  const hostRef = useRef(null);
  const gameRef = useRef(null);
  const fieldRef = useRef(null);
  const crossRef = useRef(null);
  const did = useRef(new Set());
  const say = useRef({ found: "", foundUntil: -1, hint: "", hintUntil: -1 });
  const [ready, setReady] = useState("no"); // "no", "yes", or "never" when the browser won't draw it
  const [shown, setShown] = useState("front"); // "front", "again", "play", "stopped" or "pockets"
  const [round, setRound] = useState(0); // the picture's made again after the browser takes it away
  const [filled, setFilled] = useState(false);
  const [words, setWords] = useState(() => wordsOf(w, say.current, false));
  const outside = shown === "front" || shown === "again";
  const playing = shown === "play" && ready === "yes";

  const stop = (next) => {
    if (shown !== "play") return;
    letGo();
    quietPlot();
    onKeep();
    setShown(next);
  };
  const hands = usePlotHands({
    playing, fieldRef, speed, onStop: () => stop("stopped"), onDid: (what) => did.current.add(what),
    onPockets: () => {
      did.current.add("pockets");
      stop("pockets");
    },
  });
  const { read, after, letGo, take, pointing, touching } = hands;
  const go = useCallback(() => {
    letGo();
    setShown("play");
  }, [letGo]);
  const waitFor = (hour, until) => {
    wait(w, hour, until);
    go();
  };
  const raining = shown === "stopped" && wet(w);

  // Whatever happens to the window, the plot's kept as it is.
  const latest = useRef({});
  useEffect(() => {
    latest.current = { stop, onKeep, touching, inside: !outside };
  });
  useEffect(() => {
    const keep = () => latest.current.inside && latest.current.onKeep();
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
      setShown((now) => (now === "play" ? "stopped" : now));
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

  const paint = useCallback((dt) => view.current?.draw(w, dt, reduceMotion, outside ? SEAT : null), [w, reduceMotion, outside]);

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
      }
      w.events.length = 0;
      plotRain(weather(w).rain, under(w));
      while (LESSONS[w.learnt]?.done(w, did.current)) w.learnt += 1;
      if (!LESSONS[w.learnt] && w.time > say.current.hintUntil) {
        const { robin } = view.current;
        const hint = hintFor(w, robin.sure > 0 && Math.hypot(robin.at[0] - w.x, robin.at[2] - w.z) < 14);
        if (hint) Object.assign(say.current, { hint, hintUntil: w.time + 9 });
      }
      crossRef.current.hidden = pointing();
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
    const away = () => latest.current.stop("stopped");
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

  // At the way in the clouds go over and the sheep walk about. While it's stopped, the picture's only drawn when it has to be.
  useEffect(() => {
    if (playing || ready !== "yes") return undefined;
    const observer = new ResizeObserver(() => paint(0));
    observer.observe(fieldRef.current);
    let frame = null;
    let before = null;
    const tick = (now) => {
      const dt = Math.min(0.05, before === null ? 0.016 : (now - before) / 1000);
      before = now;
      w.time += dt;
      if (!document.hidden) paint(dt);
      frame = requestAnimationFrame(tick);
    };
    if (outside && !reduceMotion) frame = requestAnimationFrame(tick);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [playing, ready, paint, outside, reduceMotion, w]);

  // P carries on as well as stopping.
  useEffect(() => {
    if (shown !== "stopped") return undefined;
    const onKeyDown = (event) => {
      if (event.code !== "KeyP" || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      go();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shown, go]);

  useEffect(() => {
    const changed = () => setFilled(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  const fill = () => (document.fullscreenElement ? document.exitFullscreen() : gameRef.current.requestFullscreen()).catch(() => {});
  const screen = !touching && document.fullscreenEnabled ? [{ label: filled ? "Leave full screen" : "Fill the screen", onClick: fill }] : [];
  const row = <Row row={JSON.parse(words.row)} slot={words.slot} onPick={(i) => { w.slot = i; }} />;

  return (
    <div className="st-plot">
      <div ref={gameRef} className={`st-plot-game ${touching ? "st-plot-touch" : ""} ${playing ? "" : "st-plot-stopped"}`}>
        <div className="st-plot-line">
          <p className="text-[15px] font-semibold">Your plot</p>
          <button type="button" onClick={() => stop("stopped")} disabled={!playing} className="st-hand st-button">Stop</button>
        </div>
        <div className="st-plot-stage">
          <div ref={fieldRef} tabIndex={0} role="group" aria-label="Your plot, seen through your own eyes" {...hands.turnProps} className="st-plot-field">
            <div ref={hostRef} className="st-plot-picture" />
            {outside || ready !== "yes" ? null : (
              <div className="st-plot-hud">
                <p className="st-plot-lesson">{playing ? words.lesson : ""}</p>
                <p className="st-plot-clock">{words.clock}</p>
                <div ref={crossRef} aria-hidden="true" className="st-plot-cross" hidden={!playing} />
                <p className="st-plot-near">{playing ? words.near : ""}</p>
                <p className="st-plot-hand">{words.hand}</p>
                {touching ? null : row}
              </div>
            )}
            {ready === "no" ? <p className="st-plot-wait">One moment…</p> : null}
          </div>
          {ready === "never" ? (
            <Panel title="This can’t be drawn here" actions={[{ label: "Try again", onClick: () => { setReady("no"); setRound((now) => now + 1); } }]}>
              <p className="mt-1.5">Plot needs 3D pictures, and this browser won’t give it any. Updating it, or trying another one, may help. Whatever you’ve built is safe.</p>
            </Panel>
          ) : shown === "front" ? (
            <Panel title="Plot" front actions={[{ label: begun ? "Go back to it" : "Go through the gate", onClick: go }, ...(begun ? [{ label: "Start again", onClick: () => setShown("again") }] : [])]}>
              <p className="mt-1.5">Eighty paces by eighty, with a wall round it, a wood, a pond, and a cottage nobody’s finished. It’s yours.</p>
            </Panel>
          ) : shown === "again" ? (
            <Panel title="Start again?" front actions={[{ label: "Keep what I’ve built", onClick: () => setShown("front") }, { label: "Start again", onClick: onAfresh }]}>
              <p className="mt-1.5">Everything you’ve built and gathered goes, and the ground goes back to how it was. It can’t be undone.</p>
            </Panel>
          ) : shown === "pockets" ? (
            <Pockets w={w} onBack={go} />
          ) : shown === "stopped" ? (
            <Panel
              title="Stopped"
              actions={[
                { label: "Carry on", onClick: go },
                { label: "Wait for morning", onClick: () => waitFor(7) },
                { label: "Wait for evening", onClick: () => waitFor(18.4) },
                { label: "Wait for night", onClick: () => waitFor(21.5) },
                { label: raining ? "Wait for it to stop" : "Wait for rain", onClick: () => waitFor(0, (now) => (raining ? weather(now).rain < 0.05 : weather(now).rain > 0.6 && now.hour > 7 && now.hour < 16)) },
                ...screen,
              ]}
            >
              <p className="mt-1.5">It’s kept as you left it.</p>
              {touching ? null : (
                <label className="mt-4 flex items-center gap-3 text-[15px]">
                  Mouse speed
                  <input type="range" min={Math.log2(SPEEDS.least)} max={Math.log2(SPEEDS.most)} step="any" value={Math.log2(speed)} onChange={(event) => onSpeed(2 ** Number(event.target.value))} aria-valuetext={`${Math.round(speed * 100)}%`} className="min-w-0 flex-1 accent-[var(--st-ink)]" />
                </label>
              )}
            </Panel>
          ) : null}
        </div>
        {touching && !outside && ready === "yes" ? row : null}
        {touching && playing ? <Thumbs hands={hands} careful={words.careful} /> : null}
      </div>
      <p role="status" className="sr-only">{playing ? words.near || words.lesson : ""}</p>
      {!playing && shown !== "pockets" && !filled ? <Keys touching={touching} /> : null}
    </div>
  );
}
