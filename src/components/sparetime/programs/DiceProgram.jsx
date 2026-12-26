import { useRef, useState, useSyncExternalStore } from "react";
import Game from "@/components/sparetime/dice/Game";
import Roll from "@/components/sparetime/dice/Roll";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { GAMES, GAMES_KEY, parseGames } from "@/lib/dice-games";
import { DICE_KEY, parseDice } from "@/lib/dice-logic";
import { readStoredString, writeStoredString } from "@/lib/storage";

const VIEWS = [["roll", "Roll"], ...Object.entries(GAMES)];
const never = () => () => {};

/**
 * Dice: a table to throw them on, and three small games played on it. It opens ready to roll.
 * The rules are in dice-games.js and how dice move is in dice-table.js. The server can't know
 * what is saved, so the window fills in on the device.
 */
export default function DiceProgram() {
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return (
    <ProgramWindow title="Dice" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="56rem">
      {onDevice ? <Dice bodyRef={bodyRef} /> : <div />}
    </ProgramWindow>
  );
}

function Dice({ bodyRef }) {
  const [view, setView] = useState("roll");
  const [state, setState] = useState(() => parseDice(readStoredString(DICE_KEY)));
  const [all, setAll] = useState(() => parseGames(readStoredString(GAMES_KEY)));
  const [saved, setSaved] = useState(true);
  const keep = (key, set) => (next) => {
    set(next);
    setSaved(writeStoredString(key, JSON.stringify(next)));
  };
  const changeGames = keep(GAMES_KEY, setAll);

  return (
    <div className="st-dice mx-auto w-full max-w-[52rem] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-5 border-b border-[var(--st-line)]">
        <nav aria-label="Dice" className="flex flex-wrap gap-x-5">
          {VIEWS.map(([id, name]) => (
            <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => { setView(id); bodyRef.current?.scrollTo({ top: 0 }); }} className="st-hand st-view-tab">{name}</button>
          ))}
        </nav>
        <button type="button" onClick={() => changeGames({ ...all, sound: !all.sound })} className="st-hand st-button st-button-quiet -ml-2.5 window-wide:ml-0">{all.sound ? "Turn sound off" : "Turn sound on"}</button>
      </div>
      {saved ? null : <p role="status" className="text-[15px]">This device isn’t saving, so this lasts only until you leave.</p>}
      {view === "roll" ? <Roll state={state} onChange={keep(DICE_KEY, setState)} sound={all.sound} /> : <Game key={view} id={view} all={all} onChange={changeGames} sound={all.sound} />}
    </div>
  );
}
