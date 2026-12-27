import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import PotTools from "@/components/sparetime/windowsill/PotTools";
import PressedBook from "@/components/sparetime/windowsill/PressedBook";
import SillView from "@/components/sparetime/windowsill/SillView";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { sillSound } from "@/lib/game-sounds";
import { readStoredString, writeStoredString } from "@/lib/storage";
import { WINDOWSILL_KEY, canWater, empty, give, giftFor, lookAtPot, parseSill, pick, sinceThen, sow, turn, water } from "@/lib/windowsill";
import { plantOf } from "@/lib/windowsill-plants";

const never = () => () => {};

/**
 * Windowsill: five pots that grow over real days, and wait whenever nobody's there. How they grow is
 * in windowsill.js, the plants in windowsill-plants.js and the picture in windowsill-draw.js. The
 * server can't know what is saved, so the window fills in on the device.
 */
export default function WindowsillProgram() {
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return (
    <ProgramWindow title="Windowsill" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="54rem">
      {onDevice ? <Windowsill bodyRef={bodyRef} /> : <div />}
    </ProgramWindow>
  );
}

function Windowsill({ bodyRef }) {
  const [now, setNow] = useState(Date.now);
  const [sill, setSill] = useState(() => parseSill(readStoredString(WINDOWSILL_KEY)));
  const [news] = useState(() => sinceThen(sill, now));
  const [chosen, setChosen] = useState(1);
  const [reading, setReading] = useState(false);
  const [said, setSaid] = useState("");
  const [saved, setSaved] = useState(true);
  const views = useMemo(() => sill.pots.map((pot) => (pot ? { kind: pot.kind, ...lookAtPot(pot, now) } : null)), [sill, now]);
  const thirsty = sill.pots.flatMap((pot, index) => (pot && !views[index].full && canWater(pot, now) ? [index] : []));

  // Time passes while it's open, and all at once when somebody comes back to it.
  useEffect(() => {
    const tick = () => document.hidden || setNow(Date.now());
    const timer = setInterval(tick, 30000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  // Remembers when it was last looked at, for "While you were away". An untouched sill isn't saved.
  useEffect(() => {
    if (sill.pots.some((pot) => pot?.watered) || sill.pressed.length || sill.given.length) writeStoredString(WINDOWSILL_KEY, JSON.stringify({ ...sill, seen: now }));
  }, [sill, now]);

  const act = (change, sound, words) => {
    const time = Date.now();
    const next = { ...change(sill, time), seen: time };
    setNow(time);
    setSill(next);
    setSaid(words);
    setSaved(writeStoredString(WINDOWSILL_KEY, JSON.stringify(next)));
    if (sound) sillSound(sound);
  };
  const choose = (index) => {
    setChosen(index);
    setSaid("");
  };
  const look = (book) => {
    setReading(book);
    setSaid("");
    bodyRef.current?.scrollTo({ top: 0 });
  };
  const pot = sill.pots[chosen];
  const name = pot ? plantOf(pot.kind).name : "";

  return (
    <div className="st-windowsill mx-auto w-full max-w-[46rem] space-y-4">
      {saved ? null : <p role="status" className="text-[15px]">This device isn’t saving, so this lasts only until you leave.</p>}
      <div role="group" aria-label="Look at" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!reading} onClick={() => look(false)} className={`st-hand st-button ${reading ? "" : "st-on"}`}>The sill</button>
        <button type="button" aria-pressed={reading} onClick={() => look(true)} className={`st-hand st-button ${reading ? "st-on" : ""}`}>The book</button>
        {!reading && thirsty.length > 1 ? <button type="button" onClick={() => act((from, time) => thirsty.reduce((all, index) => water(all, index, time), from), "water", "All watered.")} className="st-hand st-button ml-auto">Water them all</button> : null}
      </div>
      {reading ? <PressedBook sill={sill} /> : (
        <>
          {news.length ? <p className="text-[15px]"><span className="font-semibold">While you were away. </span>{news.map(({ kind, words }) => `${plantOf(kind).name}: ${words}`).join(" ")}</p> : null}
          <SillView views={views} now={now} chosen={chosen} onChoose={choose} />
          <p role="status" className="min-h-[1.4em] text-[15px]">{said}</p>
          <PotTools
            key={`${chosen}-${pot?.kind}`}
            sill={sill}
            index={chosen}
            view={views[chosen]}
            now={now}
            onSow={(kind) => act((from, time) => sow(from, chosen, kind, time), "sow", "Sown, and watered in.")}
            onWater={() => act((from, time) => water(from, chosen, time), "water", "Watered.")}
            onTurn={() => act((from, time) => turn(from, chosen, time), "turn", "Turned round. It’ll lean back to the light, a day at a time.")}
            onPick={() => act((from, time) => pick(from, chosen, time), "pick", plantOf(pot.kind).picked)}
            onGive={() => act((from, time) => give(from, chosen, time), "turn", giftFor(sill, pot.kind).words)}
            onEmpty={() => act((from) => empty(from, chosen), "sow", `The ${name.toLowerCase()} is out, and the pot’s ready.`)}
          />
        </>
      )}
    </div>
  );
}
