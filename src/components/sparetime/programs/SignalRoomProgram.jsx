import { useCallback, useEffect, useRef, useState } from "react";
import { useHydrated, useNavigate, useRouter } from "@tanstack/react-router";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import Bench, { Building } from "@/components/sparetime/signalroom/Bench";
import Sheet, { TABS } from "@/components/sparetime/signalroom/Sheet";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useSignalDesk } from "@/hooks/useSignalDesk";
import { useSignalLog } from "@/hooks/useSignalLog";
import { createActivationGuard } from "@/lib/program-activation";
import { originOf } from "@/lib/program-history";
import { ROOMS, SOLVED, STEPS, UNTOUCHED, heardAt, judgeClean, judgeCut, judgeReport, judgeRoom, judgeTime, judgeTune, mixClean, mixTune } from "@/lib/signal-case";
import { withDone } from "@/lib/signal-log";
import { drawSignalRoom, planSignal } from "@/lib/signal-room";
import { TAPES } from "@/lib/signal-tapes";

const FRESH = { at: 6, taken: UNTOUCHED, room: null, cut: null, time: null, asked: "cause", report: { cause: null, person: null, proof: [] } };
const LOADED = { tune: "tune", clean: "clean", place: "room", cut: "cut", time: "cut", report: "cut" }; // the tape on the machine at each step
const LABELS = { tune: "The line", clean: "Noon tape", room: "Cleaned tape", cut: "The cut", whole: "The whole tape", tonight: "Studio B tonight", ...Object.fromEntries(ROOMS.map(({ id, name }) => [id, name])) };
/** What the last key along the desk does at each step. */
const ENTER = {
  tune: { label: "This is it", name: "This is the signal", judge: ({ at }) => judgeTune(at) },
  clean: { label: "That’s clear", judge: ({ taken }) => judgeClean(taken) },
  place: { label: "It was here", ready: ({ room }) => room, judge: ({ room }) => judgeRoom(room) },
  cut: { label: "Enter it", ready: ({ cut }) => cut, judge: ({ cut }) => judgeCut(cut) },
  time: { label: "Enter it", ready: ({ time }) => time, judge: ({ time }) => judgeTime(time) },
  report: { label: "File it", name: "File the report", ready: ({ report }) => report.cause && report.person && report.proof.length === 2, judge: ({ report }) => judgeReport(report) },
};

/**
 * Signal Room: a mystery solved by listening. Complete for everyone, with no account. The tape machine, what each step is
 * worked with and the clipboard have one place each in the room (signal-room.js); the words and the judging are in
 * signal-case.js. Opened from The Third Channel, the way back goes straight to that article.
 */
export default function SignalRoomProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const router = useRouter();
  const hydrated = useHydrated();
  const { reduceMotion } = useSparetime();
  const desk = useSignalDesk();
  const { log, update } = useSignalLog();
  const [activate] = useState(createActivationGuard);
  const [staying, setStaying] = useState(null); // a step just solved, until Go on is pressed
  const [page, setPage] = useState("case");
  const [work, setWork] = useState(FRESH);
  const [said, setSaid] = useState("");
  const [hinted, setHinted] = useState(0);
  const [started, setStarted] = useState(false);
  const [turned, setTurned] = useState(false);
  const headingRef = useRef(null), enterRef = useRef(null);
  const step = staying ?? log.step, finished = step === SOLVED, solved = staying !== null, { id, hints } = STEPS[step] ?? {};
  const { words } = log, on = desk.tape !== null, { level } = desk, live = useRef(level);
  useEffect(() => { live.current = level; });

  const draw = useCallback((plan) => drawSignalRoom(plan, { on, live: () => live.current() }), [on]);
  useEffect(() => { if (solved) enterRef.current?.focus({ preventScroll: true }); }, [solved]);

  const change = (patch) => {
    const next = { ...work, ...patch }; setWork((was) => ({ ...was, ...patch })); setSaid("");
    if (patch.at !== undefined) { setStarted(true); if (desk.tape === "tune") desk.setMix(mixTune(next.at)); }
    if (patch.taken && desk.tape === "clean") desk.setMix(mixClean(next.taken));
    if (patch.room) { setPage("case"); desk.toggle(patch.room); }
  };
  const loaded = finished ? "whole" : LOADED[id], mix = loaded === "tune" ? mixTune(work.at) : loaded === "clean" ? mixClean(work.taken) : undefined;
  const run = () => { setStarted(true); if (on) desk.stop(); else desk.play(loaded, mix); };
  const goOn = () => { desk.stop(); setStaying(null); setSaid(""); setHinted(0); setPage("case"); requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true })); };
  const enter = () => {
    if (solved) { goOn(); return; }
    const { ready, judge } = ENTER[id]; if (ready && !ready(work)) return;
    setPage("case"); setStarted(true); const { right, text } = judge(work); if (!right) { setSaid(text); return; }
    update((saved) => withDone(saved, step)); setSaid("");
    if (step + 1 === SOLVED) goOn(); else setStaying(step); // the report goes straight to its ending
  };
  const hint = () => { setPage("case"); setStarted(true); setSaid(hints[hinted % hints.length]); setHinted(hinted + 1); };
  // From the article, going back is Close itself (the article is the previous entry). Otherwise the article replaces this entry and keeps its origin.
  const toArchive = () => activate(() => (hydrated && originOf(router.state.location.state, (one) => one === "internet")?.programId === "internet" ? closeProgram() : navigate({ to: "/program/$programId", params: { programId: "internet" }, search: { page: "third-channel" }, replace: true, state: true })));

  const showing = desk.tape ?? loaded, room = ROOMS.find((one) => one.id === showing);
  const heard = words && (on || !finished) ? (showing === "tune" ? heardAt(work.at) : room ? room.heard : TAPES[showing].words) : null;
  const describe = { label: "In words", name: "Describe the sounds in words", on: words, go: () => { update((saved) => ({ ...saved, words: !saved.words })); setPage("case"); setStarted(true); } };
  const { label, name, ready } = ENTER[id] ?? {};
  const keys = finished
    ? [{ label: "Article", name: "Read The Third Channel", go: toArchive }, describe, turned ? { label: desk.tape === "tonight" ? "Stop" : "Studio B tonight", name: desk.tape === "tonight" ? "Stop" : "Listen to Studio B tonight", dark: true, go: () => { setPage("case"); desk.toggle("tonight"); } } : { label: "Turn the card", name: "Turn the card over", dark: true, go: () => { setTurned(true); setPage("case"); } }]
    : [{ label: "Hint", off: solved, go: hint }, describe, solved ? { label: "Go on", dark: true, go: enter } : { label, name, dark: ready ? Boolean(ready(work)) : desk.tape === loaded, off: Boolean(ready) && !ready(work), go: enter }];

  return (
    <Room programId="signal-room" title="Signal Room" hour="lamp" planOf={planSignal} draw={draw} foot={false} onClose={closeProgram}>
      {({ plan, place }) => {
        const { scale, shape, machine, play } = plan, reels = { x: machine.x, y: machine.y, w: machine.w, h: machine.h };
        return (
          <div className="st-vera st-signal" data-shape={shape} data-tight={plan.w < 180 || undefined} data-small={(shape === "wide" && plan.w < 600) || (shape === "low" && plan.w < 380) || undefined}>
            {plan.docks ? <div className="st-notes-desk-docks" style={place({ ...plan.docks })}><RadioDock /></div> : null}
            <button type="button" tabIndex={-1} aria-hidden="true" onClick={run} className="st-hand" style={place(reels)} />
            <p className="st-signal-strip" style={place(plan.strip)}>{LABELS[showing]}</p>
            <div className="st-bench-keys st-signal-play" data-fill style={place(play)}><button type="button" aria-label={on ? "Stop the tape" : `Play: ${LABELS[loaded]}`} onClick={run} data-ready={on ? undefined : ""} className="st-hand st-button"><i aria-hidden="true" data-mark={on ? "stop" : "play"} />{on ? "Stop" : "Play"}</button></div>
            <section aria-label={finished ? "The station" : "The desk"}>
              {finished ? <Building plan={plan} place={place} night alone={desk.tape === "tonight"} still={reduceMotion} /> : <Bench key={id} step={id} plan={plan} place={place} desk={desk} words={words} solved={solved} still={reduceMotion} work={work} onWork={change} />}
            </section>
            {keys.map((key, i) => <div key={i} className="st-bench-keys" data-fill style={place(plan.keys[i])}><button ref={i === 2 ? enterRef : undefined} type="button" aria-label={key.name} aria-pressed={key.on} aria-disabled={key.off || undefined} data-ready={key.dark && !key.off ? "" : undefined} onClick={() => { if (!key.off) key.go(); }} className="st-hand st-button">{key.label}</button></div>)}
            <section id="signal-sheet" aria-label="The clipboard" className="st-signal-sheet" data-page={page} style={{ ...place(plan.says), "--deep": `${plan.says.h * scale}px` }}>
              <Sheet page={page} step={step} solved={solved} said={said} problem={desk.problem} heard={heard} work={work} desk={desk} turned={turned} headingRef={headingRef} started={started} long={plan.says.h >= 92 && plan.says.w >= 160} roomy={shape === "wide" && plan.says.h >= 190} />
            </section>
            <div role="group" aria-label="On the clipboard">
              {TABS.map((tab, i) => <div key={tab.id} className="st-bench-keys st-signal-tab" data-fill style={place(plan.tabs[i])}><button type="button" aria-controls="signal-sheet" aria-pressed={page === tab.id} aria-label={tab.name} onClick={() => setPage(tab.id)} className="st-hand st-button">{plan.tabs[i].w * scale < (shape === "wide" ? 126 : 96) ? tab.short : tab.name}</button></div>)}
            </div>
          </div>
        );
      }}
    </Room>
  );
}
