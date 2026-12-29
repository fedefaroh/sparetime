import { useCallback, useEffect, useRef, useState } from "react";
import Keys from "@/components/sparetime/blackout/Keys";
import Panel from "@/components/sparetime/blackout/Panel";
import Thumbs from "@/components/sparetime/blackout/Thumbs";
import { useNightHands } from "@/components/sparetime/blackout/useNightHands";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { AWAY_EVENT } from "@/hooks/useGameLoop";
import { DARK, again, clamp, createMorning, createNight, step } from "@/lib/blackout-rules";
import { SPEEDS, keepNight } from "@/lib/blackout-saved";
import { blackoutSound, quietBlackout } from "@/lib/blackout-sound";
import { LESSONS, gunsOf, lightOf, nearOf, saidOf, stoppedWords, taskOf } from "@/lib/blackout-words";

const RATE = 120; // steps a second
export const newNight = (mode, hard, place, before) => (mode === "morning" ? createMorning({ hard }) : createNight({ hard, place, before }));
const same = (a, b) => Object.keys(b).every((key) => a[key] === b[key]);
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** What's written over the picture at this moment. */
const wordsOf = (w, lesson, touching) => ({
  task: taskOf(w),
  dark: Boolean(w.morning && !w.power && !w.back),
  near: nearOf(w, touching),
  pulling: Boolean(w.pulling),
  light: lightOf(w),
  said: saidOf(w),
  lesson: w.back ? "" : LESSONS[lesson]?.[touching ? "thumbs" : "keys"] ?? "",
  crouch: w.crouch,
  over: Boolean(w.back),
  ...gunsOf(w),
});
/** Whether the night has come to one of its ends, once there's been time to see it. */
function endOf(w) {
  if (w.state === "lost") return w.time - w.offAt > DARK + 0.1 ? "lost" : null;
  if (w.state === "done") return w.time - w.back > (w.morning ? 7.5 : 8.5) ? "done" : null;
  return w.state === "down" && !w.morning && w.downFor > 1.1 ? "down" : null;
}

/**
 * One night, `first`, from wherever it was left. `mode` is "night" or "morning". `onDone` is told the moment the lights are
 * back or the morning's come, and `onFront` goes back to the valley. It opens stopped when `stopped` says so.
 */
export default function Night({ first, mode, hard, stopped, speed, onSpeed, onDone, onFront }) {
  const { reduceMotion } = useSparetime();
  const night = useRef(first);
  const view = useRef(null);
  const hostRef = useRef(null);
  const gameRef = useRef(null);
  const fieldRef = useRef(null);
  const crossRef = useRef(null);
  const markRef = useRef(null);
  const fromRef = useRef(null);
  const learnt = useRef({ at: 0, did: new Set() });
  const [ready, setReady] = useState("no"); // "no", "yes", or "never" when the browser won't draw it
  const [shown, setShown] = useState(stopped ? "paused" : "play"); // "play", "paused", "down", "lost" or "done"
  const [round, setRound] = useState(0); // the picture's made again after the browser takes it away
  const [filled, setFilled] = useState(false);
  const [words, setWords] = useState(() => wordsOf(first, 0, false));
  const playing = shown === "play" && ready === "yes";

  const pause = () => shown === "play" && stop("paused");
  const hands = useNightHands({ playing, fieldRef, speed, onStop: () => pause() });
  const { read, after, letGo, hold, touching } = hands;
  const stop = (next) => {
    letGo();
    quietBlackout();
    setShown(next);
  };
  const go = () => {
    letGo();
    setShown("play");
  };
  const begin = (w) => {
    if (w) night.current = w;
    view.current?.reset(night.current);
    go();
  };
  const afresh = () => begin(newNight(mode, hard, night.current.place.id, night.current.before));

  // Closing the window keeps a night that isn't over.
  useEffect(() => {
    keepNight(null);
    return () => {
      quietBlackout();
      if (["play", "down"].includes(night.current.state)) keepNight({ w: night.current, mode });
    };
  }, [mode]);

  useEffect(() => {
    let gone = false;
    let made = null;
    const canvas = document.createElement("canvas");
    const lost = (event) => {
      event.preventDefault();
      if (gone) return;
      setShown((now) => (now === "play" ? "paused" : now));
      setReady("no");
      setRound((now) => now + 1);
    };
    canvas.addEventListener("webglcontextlost", lost);
    hostRef.current.append(canvas);
    import("@/lib/blackout-view").then(({ createView }) => {
      if (gone) return;
      made = createView(canvas, night.current);
      view.current = made;
      setReady("yes");
    }).catch(() => !gone && setReady("never"));
    return () => {
      gone = true;
      view.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [round]);

  const paint = useCallback((dt) => {
    const w = night.current;
    if (!view.current) return;
    view.current.draw(w, dt, reduceMotion);
    const high = fieldRef.current.clientHeight;
    const cross = crossRef.current;
    cross.style.setProperty("--gap", `${(9 + view.current.gap(w) * high).toFixed(1)}px`);
    cross.style.opacity = w.back || w.state === "down" ? 0 : Math.max(0, 1 - w.aim * 1.6 - w.run);
    // Where the last few shots that hit you came from.
    [...fromRef.current.children].forEach((mark, i) => {
      const hit = w.hits.at(-1 - i);
      mark.style.opacity = hit ? Math.max(0, 1 - (w.time - hit.at) / 1.3).toFixed(2) : 0;
      if (hit) mark.style.transform = `rotate(${(w.yaw - Math.atan2(-(hit.x - w.x), -(hit.z - w.z))).toFixed(3)}rad) translateY(${-high * 0.3}px)`;
    });
  }, [reduceMotion]);

  // Every time it starts or carries on, the picture takes the keys and asks for the mouse.
  useEffect(() => {
    if (!playing) return;
    fieldRef.current.focus({ preventScroll: true });
    hold();
  }, [playing, hold]);

  const latest = useRef({});
  useEffect(() => {
    latest.current = { stop, pause, onDone, touching };
  });
  useEffect(() => {
    if (!playing) return undefined;
    let frame = null;
    let before = null;
    let owed = 0;
    let marked = { at: -9, long: 0 };
    let done = Boolean(night.current.back);
    const tick = (now) => {
      const w = night.current;
      const dt = Math.min(0.05, before === null ? 0.016 : (now - before) / 1000);
      before = now;
      const doing = read(w, dt);
      if (w.state === "done") { // it's out of your hands: you turn to look
        Object.assign(doing, { mx: 0, my: 0, fire: 0, dyaw: angle(Math.PI - w.yaw) * dt * 2.2, dpitch: (0.06 - w.pitch) * dt * 2.2 });
      }
      owed += dt;
      const steps = Math.min(6, Math.floor(owed * RATE + 1e-6));
      if (steps > 0) {
        const each = { ...doing, dyaw: doing.dyaw / steps, dpitch: doing.dpitch / steps };
        for (let i = 0; i < steps; i += 1) {
          step(w, each, 1 / RATE);
          for (const one of ["tap", "jump", "crouch", "reload", "torch", "swap", "slot", "take"]) delete each[one];
        }
        owed = clamp(owed - steps / RATE, 0, 0.02);
      } else { // a screen quicker than the steps still turns every time
        w.yaw += doing.dyaw;
        w.pitch = clamp(w.pitch + doing.dpitch, -1.35, 1.35);
        after(doing);
      }
      const learning = learnt.current;
      if (w.aim > 0.8) learning.did.add("aim");
      for (const event of w.events) {
        learning.did.add(event.type);
        view.current?.took(event, w, reduceMotion);
        blackoutSound(event, w);
        if (event.type === "hit" || event.type === "down") marked = { at: w.time, long: event.type === "down" ? 0.32 : 0.14 };
      }
      w.events.length = 0;
      while (LESSONS[learning.at]?.done(w, learning.did)) learning.at += 1;
      markRef.current.style.opacity = w.time - marked.at < marked.long ? 1 : 0;
      markRef.current.dataset.down = String(marked.long > 0.2);
      paint(dt);
      const next = wordsOf(w, learning.at, latest.current.touching);
      setWords((was) => (same(was, next) ? was : next));
      if (w.state === "done" && !done) {
        done = true;
        latest.current.onDone(mode, w.place.id);
      }
      const end = endOf(w);
      if (end) latest.current.stop(end);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const away = () => latest.current.pause();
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
  }, [playing, mode, paint, read, after, reduceMotion]);

  // While it's stopped the picture's only drawn when it has to be.
  useEffect(() => {
    if (playing || ready !== "yes") return undefined;
    const observer = new ResizeObserver(() => paint(0));
    observer.observe(fieldRef.current);
    return () => observer.disconnect();
  }, [playing, ready, paint]);

  useEffect(() => {
    const changed = () => setFilled(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  const fill = () => (document.fullscreenElement ? document.exitFullscreen() : gameRef.current.requestFullscreen()).catch(() => {});

  const valley = { label: "Back to the valley", onClick: () => onFront(shown === "done" && mode === "morning" ? "front" : mode) };
  const over = { label: mode === "morning" ? "Another night" : "Play it again", onClick: afresh };
  const screen = !touching && document.fullscreenEnabled ? [{ label: filled ? "Leave full screen" : "Fill the screen", onClick: fill }] : [];
  const actions = {
    paused: [{ label: "Carry on", onClick: go }, { label: "Start again", onClick: afresh }, valley, ...screen],
    down: [{ label: "Get up", onClick: () => { again(night.current); begin(); } }, { label: "Start again", onClick: afresh }, valley],
    lost: [{ label: "Try again", onClick: afresh }, valley],
    done: [valley, over],
  };
  const wait = ready === "no" && shown === "play";
  const { title, text } = shown === "play" ? {} : stoppedWords(night.current, shown);
  return (
    <div className="st-blackout">
      <div ref={gameRef} className={`st-blackout-game ${touching ? "st-blackout-touch" : ""} ${playing ? "" : "st-blackout-stopped"}`}>
        <div className="st-blackout-line">
          <p className="text-[15px] font-semibold">{mode === "morning" ? "Until Morning" : `The Night: ${first.place.name}`}</p>
          <button type="button" onClick={pause} disabled={!playing} className="st-hand st-button">Stop</button>
        </div>
        <div className="st-blackout-stage">
          <div ref={fieldRef} tabIndex={0} role="group" aria-label={`${first.place.name.replace("the", "The")} at night, seen through your own eyes`} {...hands.turnProps} className={`st-blackout-field ${playing && !touching ? "st-blackout-on" : ""}`}>
            <div ref={hostRef} className="st-blackout-picture" />
            <div aria-hidden="true" className="st-blackout-hud" hidden={ready !== "yes"}>
              <p className="st-blackout-task" data-now={words.dark}>{words.task}</p>
              <p className="st-blackout-lesson">{playing ? words.lesson : ""}</p>
              <div ref={crossRef} className="st-blackout-cross"><i /><i /><i /><i /></div>
              <div ref={markRef} className="st-blackout-mark" />
              <div ref={fromRef} className="st-blackout-from"><b /><b /><b /></div>
              <p className="st-blackout-said">{words.said}</p>
              <p className="st-blackout-near" data-now={words.pulling}>{words.near}</p>
              <p className="st-blackout-light">{words.light}</p>
              {words.over ? null : <p className="st-blackout-gun"><span>{words.name} <b>{words.ammo}</b> of {words.mag}</span><span>{touching ? "" : "Q: "}{words.other}</span></p>}
            </div>
            {wait ? <p className="st-blackout-wait">One moment…</p> : null}
          </div>
          {ready === "never" ? (
            <Panel title="This can’t be drawn here" actions={[{ label: "Back to the valley", onClick: () => onFront("front") }]}>
              <p className="mt-1.5">Blackout needs 3D pictures, and this browser won’t give it any. Updating it, or trying another one, may help.</p>
            </Panel>
          ) : shown === "play" ? null : (
            <Panel title={title} actions={actions[shown]}>
              <p className="mt-1.5">{text}</p>
              {touching || shown !== "paused" ? null : (
                <label className="mt-4 flex items-center gap-3 text-[15px]">
                  Mouse speed
                  <input type="range" min={Math.log2(SPEEDS.least)} max={Math.log2(SPEEDS.most)} step="any" value={Math.log2(speed)} onChange={(event) => onSpeed(2 ** Number(event.target.value))} aria-valuetext={`${Math.round(speed * 100)}%`} className="min-w-0 flex-1 accent-[var(--st-ink)]" />
                </label>
              )}
            </Panel>
          )}
        </div>
        {touching && playing ? <Thumbs hands={hands} crouch={words.crouch} /> : null}
      </div>
      <p role="status" className="sr-only">{playing ? words.near || words.task : ""}</p>
      {shown === "paused" && !filled ? <Keys touching={touching} /> : null}
    </div>
  );
}
