import { useState } from "react";
import ShareToBulletin from "@/components/sparetime/ShareToBulletin";
import { CASE, CAUSES, ENDING, PAPERS, PARTS, PEOPLE, ROOMS, STEPS, UNTOUCHED, cluesAt, evidence, mixClean } from "@/lib/signal-case";

const CLEANED = mixClean({ ...UNTOUCHED, hum: 6, hiss: 5, voices: 7 });
const TAPE = { piano: ["clean", CLEANED], room: ["room"], clicks: ["cut"], time: ["cut"] };
export const TABS = [{ id: "case", name: "Case", short: "Case" }, { id: "notes", name: "Notebook", short: "Notes" }, ...PAPERS.map(({ id, name }) => ({ id, name, short: { log: "Log", calls: "Calls", sheet: "Sheet", card: "Card" }[id] }))];

const Rows = ({ rows }) => <dl>{rows.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>;

/** What has been found so far. Pressing one reads it, and plays its recording if it has one. */
function Notebook({ step, desk }) {
  const clues = cluesAt(step), [open, setOpen] = useState(null), clue = clues.find(({ id }) => id === open) ?? clues.at(-1);
  return (
    <>
      <h2>Notebook</h2>
      {clues.length ? <ul className="st-signal-clues">{clues.map(({ id, name }) => { const [tape, mix] = TAPE[id] ?? [], on = Boolean(tape) && desk.tape === tape && clue.id === id; return <li key={id}><button type="button" aria-pressed={clue.id === id} aria-label={tape ? `${on ? "Stop" : "Hear"} ${name}` : name} onClick={() => { setOpen(id); if (on) desk.stop(); else if (tape) desk.play(tape, mix); else desk.stop(); }} className="st-hand">{tape ? <i aria-hidden="true" data-mark={on ? "stop" : "play"} /> : null}{name}</button></li>; })}</ul> : null}
      <p role="status">{clue ? clue.text : "What you find is written here."}</p>
    </>
  );
}

/** The report as it's filled in. */
const Form = ({ report: { cause, person, proof } }) => {
  const of = (list, id) => list.find((one) => one.id === id), names = proof.map((id) => of(evidence(), id).name);
  return <Rows rows={[["What", of(CAUSES, cause)?.label ?? "…"], ["Who", of(PEOPLE, person)?.label ?? "…"], ["Proof", names.length ? names.join(" and ") : "…"]]} />;
};

/** The five parts of the case down the foot of a sheet that has room for them, ticked as they're done, with what each one found. */
const Parts = ({ step }) => (
  <ol aria-label="The case so far" className="st-signal-parts">
    {PARTS.map((name, i) => { const steps = STEPS.filter(({ part }) => part === i + 1), done = STEPS.indexOf(steps.at(-1)) < step, found = steps.filter((one) => STEPS.indexOf(one) < step && one.clue).map(({ clue }) => clue.name).join(", "); return <li key={name} data-done={done || undefined}><i aria-hidden="true" /><b>{name}</b>{done ? <span className="sr-only">, done</span> : null}{found ? <span>{found}</span> : null}</li>; })}
  </ol>
);

/** The clipboard: the case as it stands, the notebook, or one of the station's papers. */
export default function Sheet({ page, step, solved, said, problem, heard, work, desk, turned, headingRef, started, roomy, long }) {
  if (page === "notes") return <Notebook step={step + (solved ? 1 : 0)} desk={desk} />;
  const paper = PAPERS.find(({ id }) => id === page);
  if (paper) return <><h2>{paper.name}</h2><Rows rows={paper.rows} /></>;
  const trouble = problem ? <p role="alert">{problem}</p> : null, told = heard ? <p className="st-signal-heard">{heard}</p> : null;
  if (step >= STEPS.length) return (
    <>
      <h2 ref={headingRef} tabIndex={-1}>{turned ? "The back of the card" : "Report filed"}</h2>
      {turned ? <><p className="st-signal-back">{ENDING.card}</p><p role="status">{ENDING.after}</p></> : <><p>The station log now reads:</p><Rows rows={ENDING.entry} /><p>A card is still taped under the lamp. It has something on the back.</p></>}
      {told}{trouble}
      {turned ? <><p className="st-signal-again">To play the case again, open Settings and reset Signal Room.</p><ShareToBulletin from="signal-room" share={{ kind: "result", id: "signal-room", title: `Solved ${CASE.title}`, text: "" }} /></> : null}
    </>
  );
  const { id, part, title, task, done, clue } = STEPS[step], room = id === "place" && ROOMS.find((one) => one.id === work.room), begun = id === "report" && (work.report.cause || work.report.person || work.report.proof.length);
  return (
    <>
      <p className="st-signal-part">Step {part} of {PARTS.length}</p>
      <h2 ref={headingRef} tabIndex={-1}>{step === 0 && !started ? CASE.title : title}</h2>
      {solved || said ? null : step === 0 && !started ? <><p>{CASE.job}</p>{roomy || long ? <p>{task}</p> : null}</> : begun ? <Form report={work.report} /> : room ? <p><b>{room.name}.</b> {room.about}</p> : <p>{task}</p>}
      <p role="status" className={solved || said ? "is-said" : "is-quiet"}>{solved ? done : said}</p>
      {solved && clue ? <p className="st-signal-new">In the notebook: {clue.name}.</p> : told}
      {trouble}
      {roomy ? <Parts step={step + (solved ? 1 : 0)} /> : null}
    </>
  );
}
