import { useEffect, useMemo, useRef, useState } from "react";
import StoreConfirm from "@/components/sparetime/more/StoreConfirm";
import StoreGoesWith from "@/components/sparetime/more/StoreGoesWith";
import { releaseDate } from "@/lib/app-releases";
import { builderNote, closedNote } from "@/lib/availability";
import { boards } from "@/lib/joinery";
import { hasSavedData } from "@/lib/saved-data";
import { sheetOf } from "@/lib/sheet";
import { HOUR } from "@/lib/wood";

/**
 * One app's page in the App Store, laid open where the shelves were: what it is, a simple picture of its inside, how to use
 * it, and what goes well with it. The app itself stays on the counter beside it, with its keys.
 */
export default function StoreAppPage({ program, installed, plan, place, part, onBack, onShow, onDeleteData }) {
  const nameRef = useRef(null);
  const boxRef = useRef(null);
  const { shelf } = plan;
  const wood = useMemo(() => sheetOf(boards(shelf.w, shelf.h, HOUR[part])), [shelf.w, shelf.h, part]);
  const closed = closedNote(program.id);
  const [saved, setSaved] = useState(false);
  const [erasing, setErasing] = useState(false);

  useEffect(() => {
    setSaved(hasSavedData(program.id));
    setErasing(false);
  }, [program.id, installed]);
  useEffect(() => {
    boxRef.current.scrollTop = 0;
    nameRef.current.focus({ preventScroll: true });
  }, [program.id]);

  const erase = () => {
    setErasing(false);
    nameRef.current?.focus();
    if (onDeleteData(program)) setSaved(false);
  };

  return (
    <article ref={boxRef} aria-labelledby="store-app-name" className="st-planks st-shop-page" style={{ ...place(shelf), backgroundImage: wood }}>
      {plan.roomy ? null : <button type="button" onClick={onBack} className="st-hand st-button">Shelves</button>}
      {closed ? <p>{closed.text}</p> : null}
      {saved && !installed ? (
        erasing ? (
          <StoreConfirm
            label={`Delete what you saved in ${program.name}`}
            question={`Permanently delete everything you saved in ${program.name} on this device? This can't be undone.`}
            action="Delete permanently"
            onConfirm={erase}
            onCancel={() => setErasing(false)}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-[14rem] flex-1">This device still has what you saved in {program.name}.{closed ? "" : ` Download it again to carry on.`}</p>
            <button type="button" onClick={() => setErasing(true)} className="st-hand st-button">Delete saved data</button>
          </div>
        )
      ) : null}
      <div className="st-planks-two">
        <section aria-labelledby="store-app-name" className="space-y-3">
          <h2 ref={nameRef} id="store-app-name" tabIndex={-1}>About {program.name}</h2>
          {program.details.map((text) => <p key={text}>{text}</p>)}
          <p>{program.saves ? `Keeps on this device: ${program.saves[0].toLowerCase()}${program.saves.slice(1)}.` : "Keeps nothing on this device."}</p>
          <p className="st-fine">{builderNote(program.id) ?? closed?.label ?? program.note}. Version {program.latest.version}, {releaseDate(program.latest.date)}.</p>
        </section>
        <img src={program.inside} alt={`A drawing of ${program.name} open in Sparetime`} width={640} height={480} draggable={false} className="st-shop-inside" />
        <section aria-labelledby="store-app-how" className="space-y-3">
          <h3 id="store-app-how">{program.category === "play" ? "How to play" : "How to use it"}</h3>
          <ol className="list-decimal space-y-2 pl-6">
            {program.steps.map((step) => <li key={step} className="pl-1">{step}</li>)}
          </ol>
        </section>
        <StoreGoesWith program={program} onShow={onShow} />
      </div>
    </article>
  );
}
