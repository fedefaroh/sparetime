import { useMemo, useState } from "react";
import { PAGES } from "@/lib/internet-pages";
import { addressOf, placeFor, search } from "@/lib/internet-web";

const MOST = 5; // pages offered while an address is being written

/** Back, Forward and Keep: the same keys everywhere. One with nothing to do stays where it is, quieter. */
export function Turns({ canBack, canForward, onBack, onForward }) {
  return [["Back", canBack, onBack], ["Forward", canForward, onForward]].map(([name, can, does]) => (
    <button key={name} type="button" aria-label={name === "Back" ? "Last page" : "Next page"} aria-disabled={!can || undefined} onClick={() => can && does()} data-turn={name} className="st-hand st-button"><i aria-hidden="true" className="st-mark-back" /></button>
  ));
}
export const KeepKey = ({ kept, onKeep }) => (
  <button type="button" aria-label="Keep this page" aria-pressed={kept} aria-disabled={!onKeep || undefined} onClick={() => onKeep?.()} className="st-hand st-button">{kept ? "Kept" : "Keep"}</button>
);

/** The address, and the way to another one. Pages are offered as it's written; the arrow keys go through them. `before` and `after` are the keys either side of it. */
export default function Bar({ place, been, onGo, style, before, after }) {
  const address = addressOf(place);
  const [text, setText] = useState(address);
  const [writing, setWriting] = useState(false);
  const [at, setAt] = useState(-1);
  const offered = useMemo(() => (writing && text.trim().length > 1 && text !== address ? search(text, been).found.slice(0, MOST) : []), [writing, text, address, been]);
  const submit = (event) => {
    event.preventDefault();
    if (offered[at]) return onGo(offered[at].id);
    const next = placeFor(text);
    setWriting(false);
    if (next) onGo(next);
    else setText(address);
    return undefined;
  };
  return (
    <div className="st-line-bar" style={style}>
      {before}
      <form role="search" onSubmit={submit}>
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
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={offered.length > 0}
          aria-controls="internet-offered"
          aria-activedescendant={offered[at] ? `internet-offered-${at}` : undefined}
          onBlur={() => setWriting(false)}
          onFocus={(event) => event.target.select()}
          onChange={(event) => { setText(event.target.value); setWriting(true); setAt(-1); }}
          onKeyDown={(event) => {
            if (offered.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              const many = offered.length + 1; // the last step is what was written
              setAt((was) => ((was + 1 + (event.key === "ArrowDown" ? 1 : -1) + many) % many) - 1);
              return;
            }
            if (event.key !== "Escape" || text === address) return;
            event.preventDefault();
            event.stopPropagation(); // puts the address back, and leaves the room open
            setText(address);
            setWriting(false);
          }}
          placeholder="An address, or words"
        />
        <button type="submit" className="st-hand st-button">Go</button>
        <ul id="internet-offered" role="listbox" aria-label="Pages like that" hidden={!offered.length} className="st-line-offered">
          {offered.map(({ id }, i) => (
            // The keyboard chooses these from the address itself.
            <li key={id} id={`internet-offered-${i}`} role="option" aria-selected={i === at} onPointerDown={(event) => event.preventDefault()} onClick={() => onGo(id)} className="st-hand"><b>{PAGES[id].title}</b><small>{PAGES[id].address}</small></li>
          ))}
        </ul>
      </form>
      {after}
    </div>
  );
}
