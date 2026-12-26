import { useState } from "react";
import { addressOf, placeFor } from "@/lib/internet-web";

const ICONS = { back: "M10 3 5 8l5 5M5 8h9", forward: "M6 3l5 5-5 5M11 8H2", home: "M2 8l6-5 6 5M4 7v6h8V7" };
const Icon = ({ name }) => (
  <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d={ICONS[name]} /></svg>
);

/** The browser's own controls, the same on every page. */
export default function Bar({ place, canBack, canForward, onBack, onForward, onGo, kept, onKeep }) {
  const address = addressOf(place);
  const [text, setText] = useState(address);
  const submit = (event) => {
    event.preventDefault();
    const next = placeFor(text);
    if (next) onGo(next);
    else setText(address);
  };
  const round = "st-hand st-button st-button-quiet !min-h-[2.75rem] w-11 !px-0";
  return (
    <div className="st-web-bar">
      <div className="flex items-center">
        <button type="button" aria-label="Back" disabled={!canBack} onClick={onBack} className={round}><Icon name="back" /></button>
        <button type="button" aria-label="Forward" disabled={!canForward} onClick={onForward} className={round}><Icon name="forward" /></button>
        <button type="button" aria-label="Home, the directory" onClick={() => onGo("home")} className={round}><Icon name="home" /></button>
      </div>
      <form role="search" onSubmit={submit} className="st-web-address">
        <label htmlFor="internet-address" className="sr-only">An address, or words to look for</label>
        <input
          id="internet-address"
          type="text"
          inputMode="search"
          enterKeyHint="go"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={100}
          value={text}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || text === address) return;
            event.preventDefault();
            event.stopPropagation(); // puts the address back, and leaves the window open
            setText(address);
          }}
          placeholder="An address, or words to look for"
          className="h-11 w-full min-w-0 border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-[16px] text-[var(--st-ink)]"
        />
        <button type="submit" className="st-hand st-button">Go</button>
      </form>
      {onKeep ? <button type="button" aria-pressed={kept} onClick={onKeep} className={`st-hand st-button st-button-quiet st-web-keep !min-h-[2.75rem] ${kept ? "st-on" : ""}`}>{kept ? "Kept" : "Keep"}</button> : null}
    </div>
  );
}
