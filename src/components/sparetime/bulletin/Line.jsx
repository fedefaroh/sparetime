import { useEffect, useRef, useState } from "react";
import { COMMANDS, readLine } from "@/lib/bulletin-line";

/** The line: type to Bulletin and it does it. "/" reaches it from anywhere in the window. `onLine` returns what to say back; `spot` is where the reader is. */
export default function Line({ people, spot, onLine }) {
  const [text, setText] = useState("");
  const [said, setSaid] = useState("");
  const [help, setHelp] = useState(false);
  const inputRef = useRef(null);
  const past = useRef({ lines: [], at: 0 }); // what was typed before, for the up and down keys

  // Somewhere new: what was said about the last place no longer matters.
  useEffect(() => {
    setHelp(false);
    setSaid("");
  }, [spot]);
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
    if (!asked) return;
    past.current.lines = [...past.current.lines.filter((line) => line !== text), text].slice(-20);
    past.current.at = past.current.lines.length;
    setText("");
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
    <div className="st-display rounded-[var(--st-radius)] px-3 py-1">
      <form onSubmit={send} className="flex items-center gap-2">
        <label htmlFor="bulletin-line" className="font-mono text-[16px]"><span aria-hidden="true">&gt;</span><span className="sr-only">The line. Type a command, a name, or words to find.</span></label>
        <input
          id="bulletin-line"
          ref={inputRef}
          type="text"
          value={text}
          maxLength={200}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          placeholder="find rain, go ines, or help"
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
          className="st-line-input min-h-[2.75rem] min-w-0 flex-1 bg-transparent font-mono text-[16px]"
        />
        {text ? <button type="submit" className="st-hand st-button st-button-display">Go</button> : null}
      </form>
      <p id="bulletin-said" role="status" className="pb-2 font-mono text-[14px] leading-snug empty:hidden">{said}</p>
      {help ? (
        <dl className="space-y-1.5 border-t border-[var(--st-display-soft)] py-3 font-mono text-[14px] leading-snug">
          {COMMANDS.map(({ say, does }) => (
            <div key={say} className="flex gap-3">
              <dt className="w-28 shrink-0 font-semibold">{say}</dt>
              <dd className="min-w-0 text-[var(--st-display-soft)]">{does}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}
