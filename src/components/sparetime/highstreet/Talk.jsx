import { useEffect, useRef } from "react";
import Dice from "@/components/sparetime/highstreet/Dice";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import Front from "@/components/sparetime/highstreet/Front";
import { DayTable } from "@/components/sparetime/highstreet/Reading";
import { faceOf } from "@/components/sparetime/highstreet/Wireless";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { bellSound } from "@/lib/game-sounds";
import { PLACES } from "@/lib/high-street-rules";
import { Light } from "@/lib/night-drive-light";

const bell = (() => {
  const p = new Light(30, 20);
  p.rect(0, 0, 30, 20, 0.62); p.rect(14, 1, 2, 4, 0.05); p.rect(12, 1, 6, 2, 0.05);
  for (let y = 0; y < 10; y += 1) { const half = Math.round(12 * Math.sqrt(1 - ((9 - y) / 10) ** 2)); p.rect(15 - half, 4 + y, half * 2, 1, 0.04); if (half > 1) p.rect(16 - half, 4 + y, half * 2 - 2, 1, (x) => (x < 15 - half * 0.3 ? 0.97 : x < 18 ? 0.72 : 0.4)); }
  p.rect(1, 14, 28, 4, 0.05); p.rect(2, 15, 26, 2, 0.35);
  return p;
})();

function Says({ name, children }) {
  return <div className="st-parade-says"><Drawn picture={faceOf(name)} /><p><b>{name === "Radio" ? "Alder Street" : name}</b>{children}</p></div>;
}

/** The choices, as keys. Pointing at one that's somewhere in the town shows where. */
function Acts({ view: { acts = [], places, checking }, onPress, onPoint }) {
  if (!acts.length) return null;
  return (
    <div className="st-parade-acts" data-ways={places || undefined} data-check={checking || undefined}>
      {acts.map(({ label, small, num, value, at }, i) => {
        const point = at === undefined ? {} : { onPointerEnter: () => onPoint(at), onFocus: () => onPoint(at), onPointerLeave: () => onPoint(null), onBlur: () => onPoint(null) };
        return (
          <div key={label} className="st-bench-keys" data-fill>
            <button type="button" data-act data-ready={i === 0 && !places && (checking || acts.length > 1) ? "" : undefined} onClick={() => onPress(value)} className="st-hand st-button" {...point}>
              {num ? <em>{num}</em> : null}
              <span><b>{label}</b>{small ? <i>{small}</i> : null}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** Beside the shop: whose turn it is, the dice, what's happening, and what there is to press. Without room for the shop beside it, it's in here. */
export default function Talk({ g, plan, place, view, fast, chat, onSay, onPress, onPoint, onHurry, onAgain, onSetup }) {
  const ref = useRef(null), { keyProps } = useFreshKeys(view.id);
  // What there is to press takes the focus, unless somebody's in the middle of something else.
  useEffect(() => {
    if (!view.acts?.length) return;
    const at = document.activeElement, elsewhere = at?.matches("a, button, input, select, textarea") && !ref.current.closest("[data-street]").contains(at);
    ref.current.scrollTop = 0;
    const buttons = ref.current.querySelectorAll("[data-act]");
    if (!elsewhere) (buttons[view.back] ?? buttons[0])?.focus({ preventScroll: true });
  }, [view.id, view.acts, view.back]);

  const { title, dice, tumble, inside, keeper, says, what, theirs, job } = view, rolling = view.acts?.[0]?.roll, room = inside !== undefined;
  const hint = job?.open ? "Pull the shutter up by its handle, or press." : job?.up ? "Brush right across the shop, or press." : null;
  const picture = room && !plan.front ? <Front g={g} at={inside} job={job} width={224} onYes={() => onPress(true)} onSay={onSay} /> : null;
  let body;
  if (view.ended) {
    body = (
      <>
        <h3>{title}</h3>
        {view.said.map(([name, words]) => <Says key={words} name={name}>{words}</Says>)}
        <DayTable g={g} day={view.day} />
        <div className="st-parade-acts" data-pair="">
          <div className="st-bench-keys" data-fill><button type="button" data-act data-ready="" onClick={onAgain} className="st-hand st-button"><span><b>Open the street again</b></span></button></div>
          <div className="st-bench-keys" data-fill><button type="button" onClick={onSetup} className="st-hand st-button"><span><b>Change who’s playing</b></span></button></div>
        </div>
      </>
    );
  } else if (view.radio) body = <div className="st-parade-middle"><Says name="Radio">{says}</Says></div>;
  else if (room) {
    body = (
      <>
        <div className="st-parade-beside">
          {picture}
          <div>
            {view.owner || chat ? <Says name={chat?.name ?? keeper}>{chat?.says ?? says}</Says> : <>{view.checking || !keeper ? null : <p className="st-parade-who"><b>{keeper}</b> at {PLACES[inside].name}</p>}<p className="st-parade-line">{says}</p></>}
            {what ? <p>{what}</p> : null}
            {hint ? <p className="st-parade-hint">{hint}</p> : null}
          </div>
        </div>
        <Acts view={view} onPress={onPress} onPoint={onPoint} />
      </>
    );
  } else {
    body = (
      <>
        <div className="st-parade-head" data-roll={rolling || undefined}>
          <div><h3>{title}</h3>{says || what ? <p>{[what, says].filter(Boolean).join(" ")}</p> : view.places ? <p>Walk yourself there, or press a place.</p> : null}</div>
          {view.day !== undefined ? null : <Dice dice={dice ?? g.dice} tumble={Boolean(tumble)} onThrow={rolling ? () => onPress(true) : null} />}
        </div>
        {view.day !== undefined ? <DayTable g={g} day={view.day} /> : null}
        {chat && rolling ? <Says name={chat.name}>{chat.says}</Says> : null}
        {rolling ? null : <Acts view={view} onPress={onPress} onPoint={onPoint} />}
      </>
    );
  }
  return (
    <div ref={ref} className="st-parade-talk" style={place(plan.talk)} {...keyProps}>
      {body}
      {theirs ? <div className="st-bench-keys st-parade-bell" data-fill><button type="button" aria-disabled={fast || undefined} onClick={() => { if (!fast) bellSound(1); onHurry(); }} className="st-hand st-button"><Drawn picture={bell} /><b>{fast ? "Hurrying along" : "Hurry along"}</b></button></div> : null}
    </div>
  );
}
