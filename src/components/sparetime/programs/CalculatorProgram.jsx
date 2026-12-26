import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Convert from "@/components/sparetime/calculator/Convert";
import Days from "@/components/sparetime/calculator/Days";
import Machine from "@/components/sparetime/calculator/Machine";
import Split from "@/components/sparetime/calculator/Split";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { CALCULATOR_KEY, deskText, parseDesk, press } from "@/lib/calculator-desk";
import { keyToAction, valueOf } from "@/lib/calculator-engine";
import { readStoredString, writeStoredString } from "@/lib/storage";
import { keySound, paperSound } from "@/lib/system-sounds";

const VIEWS = { sums: "Sums", split: "Split a bill", convert: "Convert", days: "Days between" };
const never = () => () => {};

/**
 * Calculator: a desk machine with a roll of paper, and three helpers. It opens ready to type.
 * The machine is in calculator-engine.js, the paper and memory in calculator-desk.js. The
 * server can't know what is saved, so the window fills in on the device.
 */
export default function CalculatorProgram() {
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return (
    <ProgramWindow title="Calculator" bodyRef={bodyRef} onClose={closeProgram}>
      {onDevice ? <Desk bodyRef={bodyRef} /> : <div />}
    </ProgramWindow>
  );
}

function Desk({ bodyRef }) {
  const [desk, setDesk] = useState(() => parseDesk(readStoredString(CALCULATOR_KEY)));
  const [view, setView] = useState("sums");
  const [saved, setSaved] = useState(true);
  const latest = useRef(desk);

  const act = useCallback((action) => {
    const now = latest.current;
    const next = press(now, action);
    if (next === now) return;
    latest.current = next;
    setDesk(next);
    if (deskText(next) !== deskText(now)) setSaved(writeStoredString(CALCULATOR_KEY, deskText(next)));
    if (!next.sound || action.type === "word" || action.type === "choose") return;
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
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [act, view]);

  const value = valueOf(desk.machine);
  const start = value !== null && value > 0 && value < 1e9 ? value : null; // the display comes along
  const show = (id) => {
    setView(id);
    bodyRef.current?.scrollTo({ top: 0 });
  };
  return (
    <div className="st-calc-desk mx-auto w-full max-w-[26rem] space-y-4">
      <nav aria-label="Calculator" className="flex flex-wrap gap-x-4 border-b border-[var(--st-line)]">
        {Object.entries(VIEWS).map(([id, name]) => <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => show(id)} className="st-hand st-view-tab !text-[15px]">{name}</button>)}
      </nav>
      {saved ? null : <p role="status" className="text-[15px]">This device isn’t saving, so the tape lasts only until you leave.</p>}
      {view === "sums" ? <Machine desk={desk} onAction={act} /> : null}
      {view === "split" ? <Split desk={desk} start={start} onAction={act} /> : null}
      {view === "convert" ? <Convert desk={desk} start={start} onAction={act} /> : null}
      {view === "days" ? <Days onAction={act} /> : null}
      {view === "sums" ? <div className="flex justify-center"><button type="button" onClick={() => act({ type: "choose", choice: { sound: !desk.sound } })} className="st-hand st-button st-button-quiet">{desk.sound ? "Turn sound off" : "Turn sound on"}</button></div> : null}
    </div>
  );
}
