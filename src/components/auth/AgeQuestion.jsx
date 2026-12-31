import { useEffect, useId, useRef, useState } from "react";
import { MONTHS, birthdayWords, isAdult, readBirthday, rememberTooYoung, wasTooYoung } from "@/lib/age";
import { isProgramLaunchable } from "@/lib/availability";
import { accountKeeps } from "@/lib/privacy";
import { readStoredString, writeStoredString } from "@/lib/storage";

/**
 * What's asked before an account: when they were born, whether that's right, and then whether they're happy with what an
 * account keeps. It never says what answer it's looking for until it's had one. The birthday goes no further than here;
 * `onPassed` is only told that it's done. `intro` goes over the first question.
 */
export default function AgeQuestion({ onPassed, busy = false, intro = null }) {
  const [step, setStep] = useState(() => (wasTooYoung(readStoredString, Date.now()) ? "young" : "ask"));
  const [typed, setTyped] = useState({ month: "", day: "", year: "" });
  const [birthday, setBirthday] = useState(null);
  const [problem, setProblem] = useState("");
  const [agreed, setAgreed] = useState(false);
  const id = useId();
  const headRef = useRef(null);
  const first = useRef(true);
  useEffect(() => {
    if (!first.current) headRef.current?.focus();
    first.current = false;
  }, [step]);

  const set = (part) => (event) => {
    setProblem("");
    setTyped({ ...typed, [part]: part === "month" ? event.target.value : event.target.value.replace(/\D/g, "") });
  };
  const ask = (event) => {
    event.preventDefault();
    const found = readBirthday(typed, new Date());
    if (!found) return setProblem("That isn’t a day we can read. Check the day and the year.");
    setBirthday(found);
    setStep("sure");
  };
  const sure = () => {
    const passed = isAdult(birthday, new Date());
    if (!passed) rememberTooYoung(writeStoredString, Date.now());
    setBirthday(null);
    setTyped({ month: "", day: "", year: "" });
    setStep(passed ? "agree" : "young");
  };
  const head = (words) => <h3 ref={headRef} tabIndex={-1} className="st-settings-legend">{words}</h3>;

  if (step === "young") {
    return (
      <div className="st-age space-y-3">
        {head("Not just yet")}
        <p>You can’t have an account at the moment. You don’t need one for the rest of Sparetime: everything else is still yours to use, and what you make stays on this device.</p>
        <p className="st-fine">This device remembers that an account couldn’t be made, for 30 days. Your birthday is already forgotten.</p>
      </div>
    );
  }
  if (step === "sure") {
    return (
      <div className="st-age space-y-4">
        {head(`${birthdayWords(birthday)}. Is that right?`)}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={sure} className="st-hand st-button st-button-primary">Yes, that’s right</button>
          <button type="button" onClick={() => setStep("ask")} className="st-hand st-button">Change it</button>
        </div>
      </div>
    );
  }
  if (step === "agree") {
    return (
      <form className="st-age space-y-4" onSubmit={(event) => { event.preventDefault(); if (agreed && !busy) onPassed(); }}>
        {head("What an account keeps")}
        <dl className="st-facts">{accountKeeps(isProgramLaunchable("bulletin")).map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
        <label className="st-hand st-account-tick">
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
          <span>I’ve read this, and I’m happy with it.</span>
        </label>
        <button type="submit" disabled={!agreed || busy} className="st-hand st-button st-button-primary">{busy ? "One moment…" : "Carry on"}</button>
      </form>
    );
  }
  return (
    <form className="st-age space-y-4" onSubmit={ask} noValidate autoComplete="off">
      {intro ? <p>{intro}</p> : null}
      {head("When were you born?")}
      <div className="st-age-row">
        <label htmlFor={`${id}m`}>Month
          <select id={`${id}m`} value={typed.month} onChange={set("month")} className="st-inlay">
            <option value="" disabled>Choose</option>
            {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
        </label>
        <label htmlFor={`${id}d`}>Day<input id={`${id}d`} inputMode="numeric" maxLength={2} value={typed.day} onChange={set("day")} className="st-inlay" /></label>
        <label htmlFor={`${id}y`}>Year<input id={`${id}y`} inputMode="numeric" maxLength={4} value={typed.year} onChange={set("year")} aria-describedby={`${id}n`} className="st-inlay" /></label>
      </div>
      <p id={`${id}n`} className="st-fine">It’s checked here, on this device, and then forgotten. It isn’t saved or sent.</p>
      <p role="alert" className="font-bold empty:hidden">{problem}</p>
      <button type="submit" disabled={!typed.month || !typed.day || typed.year.length < 4} className="st-hand st-button st-button-primary">Next</button>
    </form>
  );
}
