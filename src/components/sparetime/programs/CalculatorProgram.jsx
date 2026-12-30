import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Convert from "@/components/sparetime/calculator/Convert";
import Days from "@/components/sparetime/calculator/Days";
import Machine from "@/components/sparetime/calculator/Machine";
import Split from "@/components/sparetime/calculator/Split";
import { Sheet } from "@/components/sparetime/calculator/Helper";
import OnCounter from "@/components/sparetime/calculator/OnCounter";
import { Hour } from "@/components/sparetime/bulletin/Drawn";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { drawBlocks, drawMachineSmall, drawScales, drawSpike } from "@/lib/calculator-pieces";
import { drawCounter, planCounter } from "@/lib/calculator-room";
import { useMinute } from "@/hooks/useMinute";
import { CALCULATOR_KEY, deskText, parseDesk, press } from "@/lib/calculator-desk";
import { keyToAction, valueOf } from "@/lib/calculator-engine";
import { readStoredString, writeStoredString } from "@/lib/storage";
import { keySound, paperSound } from "@/lib/system-sounds";

// What's on the counter: what it's called, the word cut into the edge under it, and how it's drawn.
const VIEWS = [
  { id: "sums", name: "Sums", label: "Sums", draw: drawMachineSmall },
  { id: "split", name: "Split a bill", label: "Split", draw: drawSpike },
  { id: "convert", name: "Convert", label: "Convert", draw: drawScales },
  { id: "days", name: "Days between", label: "Days", draw: (w, h, part, today) => drawBlocks(w, h, { month: Math.floor(today / 100), day: today % 100 }, part) },
];
const never = () => () => {};

/**
 * Calculator: the counter of the valley's hardware shop, with an old adding machine on it and three helpers beside it. It
 * opens ready to type. The machine is in calculator-engine.js, the paper and memory in calculator-desk.js, and where
 * everything stands in calculator-room.js. The server can't know what is saved, so it fills in on the device.
 */
export default function CalculatorProgram() {
  const closeProgram = useCloseProgram();
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return (
    <Room programId="calculator" title="Calculator" planOf={planCounter} draw={drawCounter} foot={false} onClose={closeProgram}>
      {({ plan, place, part }) => (onDevice ? <Hour.Provider value={part}><Desk plan={plan} place={place} part={part} /></Hour.Provider> : null)}
    </Room>
  );
}

function Desk({ plan, place, part }) {
  const { reduceMotion } = useSparetime();
  const date = useMinute() ?? new Date();
  const [down, setDown] = useState(null); // the key the keyboard has just pressed
  const lift = useRef(0);
  const [desk, setDesk] = useState(() => parseDesk(readStoredString(CALCULATOR_KEY)));
  const [view, setView] = useState("sums");
  const [saved, setSaved] = useState(true);
  const latest = useRef(desk);
  const navRef = useRef(null);

  const act = useCallback((action) => {
    const now = latest.current;
    const next = press(now, action);
    if (next === now) return;
    latest.current = next;
    setDesk(next);
    if (deskText(next) !== deskText(now)) setSaved(writeStoredString(CALCULATOR_KEY, deskText(next)));
    if (action.type === "word" || action.type === "choose") return;
    if (next.tape.length > now.tape.length || action.type === "tear") paperSound(action.type === "tear");
    else keySound();
  }, []);

  // A sum printed in another tab shows here too, so neither writes over the other.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== CALCULATOR_KEY && event.key !== null) return;
      latest.current = press(latest.current, { type: "replace", desk: parseDesk(event.newValue) });
      setDesk(latest.current);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // One keypress is one action. Enter on a focused button, and typing in a field, are left alone.
  useEffect(() => {
    if (view !== "sums") return undefined;
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      if (!(event.target instanceof Element) || !event.target.closest("[data-sparetime-program-window]") || event.target.closest("input, select, textarea")) return;
      const held = event.ctrlKey || event.metaKey;
      const action = held ? (event.key.toLowerCase() === "z" && !event.shiftKey ? { type: "undo" } : null) : keyToAction(event.key);
      if (!action || (event.key === "Enter" && event.target.closest("button"))) return;
      event.preventDefault();
      act(action);
      setDown(action);
      clearTimeout(lift.current);
      lift.current = setTimeout(() => setDown(null), 110);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      clearTimeout(lift.current);
      setDown(null);
    };
  }, [act, view]);

  const value = valueOf(desk.machine);
  const start = value !== null && value > 0 && value < 1e9 ? value : null; // the display comes along
  const { name } = VIEWS.find(({ id }) => id === view), away = () => {
    setView("sums");
    navRef.current.querySelector("button").focus({ preventScroll: true });
  };
  // Escape puts a helper's sheet away first, wherever the focus is. With none out, it leaves.
  const putAway = (event) => {
    if (event.key !== "Escape" || view === "sums" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    away();
  };
  return (
    <div className="st-vera st-till" data-shape={plan.shape} data-tight={plan.tight || undefined} onKeyDown={putAway}>
      {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
      <Machine desk={desk} plan={plan} place={place} down={down} quiet={reduceMotion} covered={view !== "sums"} onAction={act} />
      {view === "sums" ? null : (
        <Sheet plan={plan} place={place} title={name} onClose={away} key={view}>
          {view === "split" ? <Split desk={desk} start={start} onAction={act} /> : null}
          {view === "convert" ? <Convert desk={desk} start={start} wide={plan.shape !== "narrow"} onAction={act} /> : null}
          {view === "days" ? <Days onAction={act} /> : null}
        </Sheet>
      )}
      <nav ref={navRef} aria-label="On the counter">
        {VIEWS.map((item, i) => <OnCounter key={item.id} {...item} draw={plan.shape === "wide" && !i ? null : item.draw} plan={plan} place={place} box={plan.bench[i]} held={item.id === view} part={part} today={date.getMonth() * 100 + date.getDate()} onOpen={() => setView(item.id)} />)}
      </nav>
      {saved ? null : <p role="status" className="st-vera-unsaved">This device isn’t saving, so the paper lasts only until you leave.</p>}
    </div>
  );
}
