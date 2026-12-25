import { useState } from "react";

/** Help, only when asked for, one line at a time. */
export default function Hint({ hints }) {
  const [shown, setShown] = useState(0);
  return (
    <div className="space-y-2">
      {shown < hints.length ? (
        <button type="button" onClick={() => setShown(shown + 1)} className="st-hand st-button">
          {shown ? "Another hint" : "Hint"}
        </button>
      ) : null}
      <div role="status" className="space-y-1 text-[15px] leading-relaxed">
        {hints.slice(0, shown).map((hint) => <p key={hint}>{hint}</p>)}
      </div>
    </div>
  );
}
