import { useEffect, useRef } from "react";
import { FIGHTERS } from "@/lib/roundhouse-engine";
import { KEY_HELP } from "@/lib/roundhouse-keys";

const RULES = [
  ["Strike beats throw", "It lands before the grab does."],
  ["Throw beats block", "A block can't stop a grab."],
  ["Block beats strike", "It takes no damage, and the attacker is pushed back."],
];

/** The rules, the keys and every special, on one page. */
export default function HowToPlay({ onDone }) {
  const doneRef = useRef(null);
  useEffect(() => doneRef.current?.focus({ preventScroll: true }), []);
  return (
    <section aria-label="How to play" className="mx-auto w-full max-w-[42rem] space-y-5">
      <h2 className="font-display text-[1.5rem] leading-tight">How to play</h2>
      <p className="text-[15px]">Win two rounds to win the match. A round ends when someone runs out of health, or after 60 seconds, when whoever has more health left wins.</p>
      <dl className="space-y-1.5 text-[15px]">
        {RULES.map(([term, text]) => (
          <div key={term}><dt className="inline font-semibold">{term}.</dt> <dd className="inline">{text}</dd></div>
        ))}
      </dl>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[15px]">
          <thead>
            <tr className="border-b border-[var(--st-line)]">
              {["", "Against the computer", "Player 1", "Player 2"].map((name) => <th key={name} scope="col" className="py-1.5 pr-3 font-semibold">{name}</th>)}
            </tr>
          </thead>
          <tbody>
            {KEY_HELP.map(([action, ...keys]) => (
              <tr key={action} className="border-b border-[var(--st-line)]">
                <th scope="row" className="py-1.5 pr-3 font-semibold">{action}</th>
                {keys.map((key, index) => <td key={index} className="py-1.5 pr-3">{key}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[15px]">On a phone, use the buttons under the ring. Escape pauses.</p>
      <div className="space-y-1.5 text-[15px]">
        <h3 className="font-semibold">Specials</h3>
        <p>The thin bar under your health fills over a few seconds. When it&apos;s full, your special is ready.</p>
        <ul className="space-y-1">
          {FIGHTERS.map(({ id, name, special }) => <li key={id}><span className="font-semibold">{name}, {special.name}:</span> {special.text}</li>)}
        </ul>
      </div>
      <button ref={doneRef} type="button" onClick={onDone} className="st-hand st-button st-button-primary">Done</button>
    </section>
  );
}
