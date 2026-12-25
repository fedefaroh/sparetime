import { useState } from "react";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useMinute } from "@/hooks/useMinute";
import { dayPart } from "@/lib/day-part";
import { NAME_LENGTH, greeting } from "@/lib/person";

/** Settings > You: the name Sparetime greets, kept as it is typed. */
export default function YouSettings() {
  const { name, setName } = usePreferences();
  const [typed, setTyped] = useState(null); // null until the field is used: the saved name shows
  const now = useMinute();

  return (
    <>
      <div className="space-y-2">
        <label htmlFor="settings-name" className="block text-[15px] font-semibold">Your name</label>
        <input
          id="settings-name"
          type="text"
          value={typed ?? name}
          maxLength={NAME_LENGTH}
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          aria-describedby="settings-name-note"
          onChange={(event) => {
            setTyped(event.target.value);
            setName(event.target.value);
          }}
          onBlur={() => setTyped(null)}
          className="min-h-[2.75rem] w-full max-w-[20rem] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-[16px]"
        />
        <p id="settings-name-note" className="text-sm leading-snug text-[var(--st-ink-soft)]">
          Only for greeting you. It stays in this browser, and you can leave it empty.
        </p>
      </div>
      {now ? (
        <div className="st-display rounded-[var(--st-radius)] px-4 py-4">
          <p className="break-words text-[17px] font-semibold">{greeting(dayPart(now), name)}</p>
          <p className="mt-0.5 text-sm text-[var(--st-display-soft)]">This is how home greets you.</p>
        </div>
      ) : null}
    </>
  );
}
