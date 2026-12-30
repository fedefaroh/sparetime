import { useEffect, useState } from "react";
import Leaf from "@/components/sparetime/bulletin/Leaf";
import { readStoredBool, writeStoredBool } from "@/lib/storage";

export const WELCOME_KEY = "sparetime.bulletin.welcome";

/** Three small ways in for someone new, crossed off as they happen. It goes when they are done or it is put away. */
export default function Welcome({ settled, following, pinned, onPage, onPeople, onWrite }) {
  const [away, setAway] = useState(true); // until this browser says otherwise, so it never flashes
  useEffect(() => setAway(readStoredBool(WELCOME_KEY) === true), []);
  const steps = [
    { done: settled, say: "Make a page of your own", press: onPage },
    { done: following, say: "Follow someone who lives here", press: onPeople },
    { done: pinned, say: "Put up your first pin", press: onWrite },
  ];
  if (away || steps.every(({ done }) => done)) return null;
  const putAway = () => {
    writeStoredBool(WELCOME_KEY, true);
    setAway(true);
  };
  return (
    <Leaf as="section" of="welcome" hold="tape" aria-labelledby="welcome-title" className="st-pinned st-pinned-welcome">
      <h3 id="welcome-title" className="font-display text-[1.25rem] leading-tight">Come in. There’s no rush.</h3>
      <p className="text-[15px] leading-relaxed">Bulletin is a noticeboard with people around it. Read a little, leave a little, and go when you like.</p>
      <ul className="st-pinned-steps">
        {steps.map(({ done, say, press }) => (
          <li key={say}>
            {done
              ? <p data-done><i aria-hidden="true" />{say}<span className="sr-only"> (done)</span></p>
              : <button type="button" onClick={press} className="st-hand"><i aria-hidden="true" />{say}</button>}
          </li>
        ))}
      </ul>
      <button type="button" onClick={putAway} className="st-hand st-tap-row self-start text-sm text-[var(--st-ink-soft)] underline underline-offset-4">Put this away</button>
    </Leaf>
  );
}
