import { useCallback, useEffect, useRef, useState } from "react";
import { Carried, Here, Job, You } from "@/components/sparetime/blackout/Around";
import { COMPASS_HIGH, drawCompass, wayTo } from "@/components/sparetime/blackout/Compass";
import Controls from "@/components/sparetime/blackout/Controls";
import FuseBoard from "@/components/sparetime/blackout/FuseBoard";
import GunWall from "@/components/sparetime/blackout/GunWall";
import ShotNote from "@/components/sparetime/blackout/ShotNote";
import Thumbs from "@/components/sparetime/blackout/Thumbs";
import { useNightHands } from "@/components/sparetime/blackout/useNightHands";
import { inHand, usePadInHand } from "@/components/sparetime/game/usePad";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useEscape } from "@/components/sparetime/sportsground/useYard";
import { AWAY_EVENT } from "@/hooks/useGameLoop";
import { createDead } from "@/lib/blackout-dead";
import { OTHERS, createEverybody } from "@/lib/blackout-everybody";
import { DARK, again, arm, clamp, clear, createMorning, createNight, step, tallOf } from "@/lib/blackout-rules";
import { keepNight } from "@/lib/blackout-saved";
import { OUT, heardOut, openWay, outAt } from "@/lib/blackout-out";
import { blackoutAir, blackoutSound, quietBlackout, readyBlackout } from "@/lib/blackout-sound";
import { createTeams } from "@/lib/blackout-teams";
import { holdPad, shakePad } from "@/lib/gamepad";
import { LESSONS, YARD_LESSONS, aboutOf, freshOf, goalsOf, gunSays, gunsOf, hereOf, lessonsOf, lightOf, listOf, nearOf, readOn, risingOf, spotOf, stoppedWords, taskOf, wantsTorch, warnOf } from "@/lib/blackout-words";

const RATE = 120; // steps a second
const LEARN = 7; // seconds a lesson stays if you don't do it
const facing = (w) => Object.assign(w, { yaw: openWay(w) }); // you can come out anywhere there, and it might have been at a wall
export const newNight = (mode, { hard, kit, home, each, to, lights }, place, before) => (mode === "dead" ? createDead({ hard, kit }) : mode === "everybody" ? facing(createEverybody({ hard, kit, place, who: OTHERS.map((_, n) => n).filter((n) => !home.includes(n)), lights })) : mode === "teams" ? createTeams({ hard, kit, place, each, to, lights }) : mode === "morning" ? createMorning({ hard, kit }) : createNight({ hard, place, before, kit }));
const COMPASS_WIDE = 170;
const CURVE = "M -21 -32 Q 0 -44 21 -32 L 19 -28 Q 0 -39 -19 -28 Z"; // over the middle, pointing at whoever hit you once it's turned
/** What comes through a controller when you shoot, and when you're hit. */
const KICKS = { rifle: [0.3, 0.35, 70], smg: [0.25, 0.2, 50], pistol: [0.3, 0.25, 70], revolver: [0.4, 0.6, 110], shotgun: [0.6, 1, 160], long: [0.5, 0.9, 150] };
const HURT = [0.6, 0.8, 180];
const same = (a, b) => Object.keys(b).every((key) => a[key] === b[key]);
/** True for `long` milliseconds after `what` changes. */
function useBriefly(what, long) {
  const [gone, setGone] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => setGone(what), long);
    return () => clearTimeout(timer);
  }, [what, long]);
  return gone !== what;
}
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** What's written over the picture at this moment. */
const wordsOf = (w, lesson, how) => {
  const touching = how === "thumbs";
  return {
    slot: w.slot,
    kind: w.guns[w.slot].kind,
    task: taskOf(w),
    fresh: w.all || w.sides ? freshOf(w) : taskOf(w),
    dark: Boolean(w.morning && !w.power && !w.back),
    near: nearOf(w, touching),
    here: hereOf(w, touching),
    warn: warnOf(w),
    gun: gunSays(w, touching),
    torch: w.torch,
    wanted: wantsTorch(w),
    rising: risingOf(w)?.name ?? "",
    stalled: Boolean(((w.pump?.started && !w.pump.on) || w.raise?.tripped) && !w.back),
    light: lightOf(w),
    about: aboutOf(w),
    ours: w.sides?.[0] ?? null,
    theirs: w.sides?.[1] ?? null,
    list: JSON.stringify(listOf(w)),
    news: w.news?.at(-1)?.text ?? "",
    downed: Boolean(w.sides && w.state === "down"),
    lesson: (!w.back && !warnOf(w) && lessonsOf(w)[lesson]?.[how]) || null,
    note: w.yard?.note ?? null,
    crouch: w.crouch,
    over: Boolean(w.back),
    ...gunsOf(w),
  };
};
/** Whether the night has come to one of its ends, once there's been time to see it. */
function endOf(w) {
  if (w.state === "lost" && w.sides) return "lost";
  if (w.state === "lost") return w.time - w.offAt > DARK + 0.1 ? "lost" : null;
  if (w.state === "done") return w.time - w.back > (w.morning || w.game ? 7.5 : 8.5) ? "done" : null;
  return w.state === "down" && !w.morning && !w.sides && w.downFor > 1.1 ? "down" : null;
}

/**
 * One night, `first`, from wherever it was left. `mode` is "night", "morning", "dead", "everybody", "teams", or "yard" for the practice yard. `onDone` is told the moment the lights are
 * back or the morning's come, `onSet` saves how you like it, `onFront` goes back to the valley and `onLeave` goes home. It opens stopped when `stopped` says so. `ahead` is its picture, if it was made
 * while you were in the shed, and then it begins with you walking out of there.
 */
export default function Night({ first, mode, all, stopped, ahead = null, onSet, onDone, onFront, onLeave }) {
  const { reduceMotion } = useSparetime();
  const night = useRef(first);
  const view = useRef(null);
  const hostRef = useRef(null);
  const compassRef = useRef(null);
  const fieldRef = useRef(null);
  const crossRef = useRef(null);
  const markRef = useRef(null);
  const fromRef = useRef(null);
  const withRef = useRef(null); // a mark over each of the ones with you
  const hereRef = useRef(null); // what you could do, which goes wherever you'd do it
  const fillRef = useRef(null); // how far through holding something down you are
  const risingRef = useRef(null);
  const learnt = useRef({ at: mode === "yard" ? (all.knows ? YARD_LESSONS.length - 1 : 0) : all.knows ? LESSONS.length : 0, long: 0, did: new Set() });
  const [ready, setReady] = useState("no"); // "no", "yes", or "never" when the browser won't draw it
  const [shown, setShown] = useState(stopped ? "paused" : "play"); // "play", "paused", "down", "lost" or "done"
  const [round, setRound] = useState(0); // the picture's made again after the browser takes it away
  const [filled, setFilled] = useState(false);
  const [words, setWords] = useState(() => wordsOf(first, LESSONS.length, "keys"));
  const [told, setTold] = useState(0); // counts up each time you ask what the job is
  const [leaving, setLeaving] = useState(Boolean(ahead) && !reduceMotion); // still on your way out of the shed
  const made0 = useRef(ahead);
  const playing = shown === "play" && ready === "yes" && !leaving;

  const tell = () => setTold((n) => n + 1);
  const pause = () => shown === "play" && stop("paused");
  const hands = useNightHands({ playing, fieldRef, speed: all.speed, aim: all.aim, by: all.by, onStop: () => pause(), onTask: () => tell() });
  const { read, after, letGo, hold, touching } = hands;
  const pad = usePadInHand(); // which kind of controller you're holding, if it's that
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
  const afresh = () => begin(newNight(mode, all, night.current.place.id, night.current.before));

  const getUp = (kit) => {
    again(night.current);
    if (Array.isArray(kit)) arm(night.current, kit);
    begin();
  };
  /** Back out to the yard, with whatever's been chosen. */
  const carryOut = () => {
    arm(night.current, all.kit);
    setPage(null);
    go();
  };
  // The job shows for a while whenever it changes or you ask, and the gun's name whenever that does.
  const telling = useBriefly(`${words.dark ? "dark" : mode === "morning" ? "" : words.fresh} ${told} ${playing}`, 6000);
  const naming = useBriefly(`${words.kind} ${words.slot} ${playing}`, 2200);

  const freed = useBriefly(`${hands.grip} ${playing}`, 6000);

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
    const kept = made0.current; // made already, and only used once
    made0.current = null;
    const canvas = kept?.canvas ?? document.createElement("canvas");
    const lost = (event) => {
      event.preventDefault();
      if (gone) return;
      setShown((now) => (now === "play" ? "paused" : now));
      setLeaving(false);
      setReady("no");
      setRound((now) => now + 1);
    };
    canvas.addEventListener("webglcontextlost", lost);
    hostRef.current.append(canvas);
    if (kept) {
      made = kept.made;
      made.reset(night.current);
      view.current = made;
      setReady("yes");
    } else import("@/lib/blackout-view").then(async ({ createView }) => {
      if (gone) return;
      made = createView(canvas, night.current);
      await Promise.all([made.prepare(), readyBlackout(night.current)]);
      if (gone) return;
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
    [...fromRef.current.children].forEach((mark, k) => {
      const hit = w.hits.at(-1 - k);
      mark.style.opacity = hit ? Math.min(1, 1.6 * (1 - (w.time - hit.at) / 2.4)).toFixed(2) : 0;
      if (hit) mark.setAttribute("transform", `rotate(${((wayTo(w, hit) * 180) / Math.PI).toFixed(1)})`);
    });
    if (w.sides) {
      const mates = w.crew.filter((e) => e.side === 0 && !e.dead);
      [...withRef.current.children].forEach((mark, k) => {
        const e = mates[k], at = e && !w.back ? view.current.seen(e.x, tallOf(e) + 0.34, e.z) : null;
        mark.style.opacity = !at ? 0 : clear(w.x, w.eye, w.z, e.x, tallOf(e) - 0.2, e.z) ? 1 : 0.4;
        if (at) mark.style.translate = `${(at[0] * fieldRef.current.clientWidth).toFixed(1)}px ${(at[1] * high).toFixed(1)}px`;
      });
    }
    // What to press sits on the thing itself, and never over what you're aiming at.
    const at = spotOf(w), seen = at && view.current.seen(at.x, at.y, at.z), wide = fieldRef.current.clientWidth;
    hereRef.current.dataset.on = String(Boolean(at));
    hereRef.current.style.translate = at ? `calc(${(clamp(seen ? seen[0] : 0.5, 0.24, 0.76) * wide).toFixed(1)}px - 50%) ${(clamp(seen ? seen[1] : 1, 0.5 + 44 / high, 0.68) * high).toFixed(1)}px` : "";
    fillRef.current.style.setProperty("--full", w.back || w.state === "down" ? 0 : Math.min(1, w.use).toFixed(3));
    risingRef.current?.style.setProperty("--full", (risingOf(w)?.full ?? 0).toFixed(3));
    drawCompass(compassRef.current.getContext("2d"), COMPASS_WIDE, w, goalsOf(w));
  }, [reduceMotion]);

  const latest = useRef({});
  useEffect(() => {
    if (!leaving && ready === "yes") view.current?.out(null);
  }, [leaving, ready]);
  // Out of the shed. Nothing out there moves on until you're through the door, and anything you press is there at once.
  useEffect(() => {
    if (!leaving || ready !== "yes") return undefined;
    const w = night.current;
    let frame = null;
    let before = null;
    let t = 0;
    fieldRef.current.focus({ preventScroll: true });
    hold(true); // while the click that sent you is still fresh
    const out = () => setLeaving(false);
    const tick = (now) => {
      const was = t;
      t += before === null ? 0 : Math.min(0.05, (now - before) / 1000);
      before = now;
      if (t >= OUT) {
        out();
        return;
      }
      for (const what of heardOut(was, t)) blackoutSound({ type: "out", what }, w);
      if (outAt(t).open > 0) blackoutAir(w);
      const { time, run } = w;
      Object.assign(w, { time: time - OUT + t, run: outAt(t).low * 0.9 }); // the wind's been blowing all along, and the gun comes up as you get there
      view.current.out(t);
      paint(t - was);
      Object.assign(w, { time, run });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const skip = (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || ["Shift", "Tab"].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      out();
    };
    const away = () => {
      if (document.pointerLockElement) document.exitPointerLock();
      out();
      latest.current.stop("paused");
    };
    const hidden = () => document.hidden && away();
    const release = holdPad(out);
    window.addEventListener("keydown", skip, true);
    window.addEventListener("pointerdown", skip, true);
    window.addEventListener("blur", away);
    window.addEventListener(AWAY_EVENT, away);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      cancelAnimationFrame(frame);
      release();
      window.removeEventListener("keydown", skip, true);
      window.removeEventListener("pointerdown", skip, true);
      window.removeEventListener("blur", away);
      window.removeEventListener(AWAY_EVENT, away);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [leaving, ready, paint, hold]);

  // Every time it starts or carries on, the picture takes the keys and asks for the mouse.
  useEffect(() => {
    if (!playing) return;
    fieldRef.current.focus({ preventScroll: true });
    hold();
  }, [playing, hold]);

  useEffect(() => {
    latest.current = { stop, pause, wall: () => { stop("paused"); setPage("guns"); }, onDone, onSet, knows: all.knows, how: touching ? "thumbs" : pad ? "pad" : "keys", loose: !touching && !pad && hands.grip === "loose" };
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
        Object.assign(doing, { mx: 0, my: 0, fire: 0, dyaw: angle((w.fuse ? 0 : Math.PI) - w.yaw) * dt * 2.2, dpitch: (0.06 - w.pitch) * dt * 2.2 });
      }
      owed += dt;
      const steps = Math.min(6, Math.floor(owed * RATE + 1e-6));
      if (steps > 0) {
        const each = { ...doing, dyaw: doing.dyaw / steps, dpitch: doing.dpitch / steps };
        for (let i = 0; i < steps; i += 1) {
          step(w, each, 1 / RATE);
          for (const one of ["tap", "jump", "crouch", "reload", "torch", "swap", "slot", "take", "throw"]) delete each[one];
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
        const felt = event.type === "shot" ? KICKS[event.gun] : event.type === "hurt" ? HURT : null;
        if (felt && inHand() && !reduceMotion) shakePad({ weak: felt[0], strong: felt[1], long: felt[2] });
        if (event.type === "hit" || event.type === "down") marked = { at: w.time, long: event.type === "down" ? 0.32 : 0.14 };
      }
      blackoutAir(w);
      const wall = w.events.some((event) => event.type === "rack");
      w.events.length = 0;
      // One after another: each is done with once you've done it, has nothing to say on a phone, or has had its few seconds.
      for (let one = lessonsOf(w)[learning.at]; one; one = lessonsOf(w)[learning.at]) {
        if (!one.done(w, learning.did) && one[latest.current.how] && (one.stay || learning.long < LEARN)) break;
        learning.at += 1;
        learning.long = 0;
      }
      if (!w.yard && learning.at >= LESSONS.length && !latest.current.knows) {
        latest.current.knows = true;
        latest.current.onSet({ knows: true });
      }
      markRef.current.style.opacity = w.time - marked.at < marked.long ? 1 : 0;
      markRef.current.dataset.down = String(marked.long > 0.2);
      paint(dt);
      const next = wordsOf(w, learning.at, latest.current.how);
      if (next.lesson && !next.here && !latest.current.loose) learning.long += dt; // only while it can be seen
      setWords((was) => (same(was, next) ? was : next));
      if (w.state === "done" && !done) {
        done = true;
        latest.current.onDone(mode, w.place.id);
      }
      const end = endOf(w);
      if (end) latest.current.stop(end);
      else if (wall) latest.current.wall();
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
    if (playing || leaving || ready !== "yes") return undefined;
    const observer = new ResizeObserver(() => paint(0));
    observer.observe(fieldRef.current);
    return () => observer.disconnect();
  }, [playing, leaving, ready, paint]);

  useEffect(() => {
    const changed = () => setFilled(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  const fill = () => (document.fullscreenElement ? document.exitFullscreen() : fieldRef.current.closest("[data-sparetime-program-window]").requestFullscreen()).catch(() => {});

  const [page, setPage] = useState(null); // "controls" or "guns", over a stopped night
  const paused = shown === "paused";
  useEscape(first.yard && page === "guns" ? carryOut : page ? () => setPage(null) : paused ? go : shown === "play" ? pause : undefined);
  const match = Boolean(first.all || first.sides); // played on one of the maps, which is where you go back to
  const valley = { label: match ? `Back to ${first.place.name.replace("The", "the")}` : "Back to the valley", onClick: () => onFront(shown === "done") };
  const home = { label: "Home", onClick: onLeave };
  const shed = { label: "To the shed", onClick: () => onFront(false) };
  const guns = { label: "Change guns", onClick: () => setPage("guns") };
  const screen = !touching && !pad && document.fullscreenEnabled ? [{ label: filled ? "Leave full screen" : "Fill the screen", onClick: fill }] : [];
  const actions = {
    paused: first.yard ? [{ label: "Carry on", onClick: go }, guns, { label: "How to Play", onClick: () => setPage("controls") }, ...screen, shed, home] : [{ label: "Carry on", onClick: go }, { label: "How to Play", onClick: () => setPage("controls") }, { label: "Start again", onClick: afresh }, ...screen, valley, home],
    down: first.all ? [{ label: "Go again", onClick: afresh }, guns, valley] : [{ label: "Get up", onClick: getUp }, guns, { label: "Start again", onClick: afresh }, valley],
    lost: [{ label: "Try again", onClick: afresh }, guns, valley],
    done: match ? [{ label: "Go again", onClick: afresh }, guns, valley, home] : [valley, { label: mode !== "night" ? "Another night" : "Play it again", onClick: afresh }, guns, home],
  };
  const { title, text } = shown === "play" ? {} : stoppedWords(night.current, shown);
  const urgent = words.dark || words.warn || words.stalled || words.downed;
  const hint = touching || pad || words.over || hands.grip === "held" || (hands.grip === "never" && !freed) ? "" : hands.grip === "never" ? "Take the mouse to an edge to keep turning" : "Click to hold the mouse";
  const task = words.warn || words.task;
  return (
    <div className="st-blackout-game" data-touch={touching ? "true" : undefined} data-stopped={playing ? undefined : "true"}>
      <div ref={fieldRef} tabIndex={playing ? 0 : -1} role="group" aria-label={`${first.place.name.replace("the", "The")} at night, seen through your own eyes`} {...hands.turnProps} className={`st-blackout-field ${playing && !touching && (pad || hands.grip !== "loose") ? "st-blackout-on" : ""}`}>
        <div ref={hostRef} className="st-blackout-picture" />
        <div aria-hidden="true" className="st-blackout-hud" hidden={ready !== "yes" || !playing}>
          <canvas ref={compassRef} width={COMPASS_WIDE} height={COMPASS_HIGH} className="st-blackout-compass" data-over={words.over ? "true" : undefined} />
          <div className="st-blackout-top">
            {task && !words.note && (telling || urgent) ? <Job key={words.downed ? "down" : task} line={task} urgent={Boolean(words.warn)} /> : null}
            {words.rising ? <p className="st-blackout-rising"><span>{words.rising}</span><i ref={risingRef} /></p> : null}
          </div>
          {first.sides ? <div ref={withRef} className="st-blackout-with"><i /><i /><i /><i /></div> : null}
          <div ref={crossRef} className="st-blackout-cross"><i /><i /><i /><i /></div>
          <div ref={markRef} className="st-blackout-mark" />
          <svg ref={fromRef} viewBox="-50 -50 100 100" className="st-blackout-from">{[0, 1, 2].map((i) => <g key={i}><path d={CURVE} /><path d={CURVE} /></g>)}</svg>
          {words.over ? null : (
            <>
              {first.yard ? <ShotNote note={words.note} /> : <You list={words.list} light={words.light} torch={words.torch} wanted={words.wanted} about={words.about} ours={words.ours} theirs={words.theirs} touching={touching} plain={mode === "dead"} />}
              <Carried words={words} naming={naming} touching={touching} />
            </>
          )}
          <Here line={words.here} lesson={!touching && !pad && hands.grip === "loose" ? null : words.lesson} hint={hint} hereRef={hereRef} fillRef={fillRef} />
        </div>
        {ready === "no" && shown === "play" ? <p className="st-blackout-wait">One moment…</p> : null}
      </div>
      {playing ? (
        <>
          {touching ? <button type="button" tabIndex={-1} aria-label="What there is to do" onClick={tell} className="st-blackout-tell" /> : null}
          <button type="button" aria-label="Stop" title="Stop (P)" onClick={pause} className="st-hand st-blackout-stop"><i /><i /></button>
        </>
      ) : null}
      {touching && playing ? <Thumbs hands={hands} crouch={words.crouch} throws={words.bottles !== null} /> : null}
      {ready === "never" ? (
        <FuseBoard title="This can’t be drawn here" over actions={[{ label: "Back to the valley", onClick: () => onFront(false) }]}><p>Blackout needs 3D pictures, and this browser won’t give it any. Updating it, or trying another one, may help.</p></FuseBoard>
      ) : shown === "play" ? null : page === "controls" ? (
        <Controls all={all} mode={mode} place={first.place.id} over onSet={onSet} onBack={() => setPage(null)} />
      ) : page === "guns" ? (
        <div className="st-blackout-wall">
          {first.yard ? <GunWall kit={all.kit} go="Practice" back="Leave the yard" onKit={(kit) => onSet({ kit })} onGo={carryOut} onBack={() => onFront(false)} /> : <GunWall kit={all.kit} go={shown === "down" && !first.all ? "Get up" : "Start again"} onKit={(kit) => onSet({ kit })} onGo={() => { setPage(null); if (shown === "down" && !first.all) getUp(all.kit); else afresh(); }} onBack={() => setPage(null)} />}
        </div>
      ) : (
        <FuseBoard title={title} over actions={actions[shown]}>
          <p>{text}</p>
          {paused && words.task ? <p className="st-blackout-job">{words.task}</p> : null}
        </FuseBoard>
      )}
      <p role="status" className="sr-only">{playing ? (words.note && !words.near ? `${words.note.title}. ${words.note.line}` : readOn(pad, words.near) || words.news || words.task) : ""}</p>
    </div>
  );
}
