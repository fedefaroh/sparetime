import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { COMMANDS, readLine } from "@/lib/bulletin-line";

/**
 * The search, and more: anything typed is looked for among people and pins, and it takes a few
 * commands too. "/" reaches it from anywhere in the window. `onLine` returns what to say back;
 * `spot` is where the reader is, and `words` what is being looked for there.
 */
export default function Line({ people, spot, words = "", hung = false, onLine }) {
  const [text, setText] = useState(words);
  const [said, setSaid] = useState("");
  const [help, setHelp] = useState(false);
  const inputRef = useRef(null);
  const past = useRef({ lines: [], at: 0 }); // what was typed before, for the up and down keys

  // Somewhere new: what was said about the last place no longer matters.
  useEffect(() => {
    setHelp(false);
    setSaid("");
    setText(words);
  }, [spot, words]);
  useEffect(() => {
    const reach = (event) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.("input, textarea, select, [contenteditable]")) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", reach);
    return () => window.removeEventListener("keydown", reach);
  }, []);

  const send = async (event) => {
    event.preventDefault();
    const asked = readLine(text, people);
    if (!asked) return inputRef.current?.focus();
    past.current.lines = [...past.current.lines.filter((line) => line !== text), text].slice(-20);
    past.current.at = past.current.lines.length;
    if (asked.act !== "find") setText("");
    setHelp(asked.act === "help");
    setSaid(asked.act === "help" ? "" : asked.act === "say" ? asked.text : (await onLine(asked)) ?? "");
  };
  const recall = (step) => {
    const { lines, at } = past.current;
    const next = Math.min(lines.length, Math.max(0, at + step));
    past.current.at = next;
    setText(lines[next] ?? "");
  };

  return (
    <div role="search" data-hung={hung || undefined} className="st-line-slot">
      <form onSubmit={send} className="st-line-form">
        <label htmlFor="bulletin-line"><Search aria-hidden="true" className="h-[18px] w-[18px]" /><span className="sr-only">Search people and pins</span></label>
        <input
          id="bulletin-line"
          ref={inputRef}
          type="text"
          value={text}
          maxLength={200}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={hung ? "Search" : "Search people and pins"}
          aria-describedby="bulletin-said"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              recall(event.key === "ArrowUp" ? -1 : 1);
            } else if (event.key === "Escape" && (text || help)) {
              event.preventDefault();
              event.stopPropagation();
              setText("");
              setHelp(false);
            }
          }}
          className="st-line-input min-w-0 flex-1 bg-transparent"
        />
        {text ? <button type="submit" className="st-hand">{hung ? "Go" : "Search"}</button> : (
          <button type="button" aria-expanded={help} aria-label="What else you can type" onClick={() => setHelp(!help)} className="st-hand">?</button>
        )}
      </form>
      <p id="bulletin-said" role="status" className="st-line-said">{said}</p>
      {help ? (
        <div className="st-line-help space-y-2">
          <p>If you like to type, this does more than search:</p>
          <dl className="space-y-1.5">
            {COMMANDS.map(({ say, does }) => (
              <div key={say} className="flex gap-3">
                <dt className="w-28 shrink-0 font-mono text-[14px] font-semibold">{say}</dt>
                <dd className="min-w-0 text-[var(--st-ink-soft)]">{does}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
