import { useState } from "react";
import AccountSettings from "@/components/sparetime/settings/AccountSettings";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useMinute } from "@/hooks/useMinute";
import { dayPart } from "@/lib/day-part";
import { NAME_LENGTH, greeting } from "@/lib/person";

/** Settings > You: the name Sparetime greets, kept as it is typed, then the account under it. */
export default function YouSettings() {
  const { name, setName } = usePreferences();
  const [typed, setTyped] = useState(null); // null until the field is used: the saved name shows
  const now = useMinute();

  return (
    <>
      <div className="space-y-2">
        <label htmlFor="settings-name" className="st-settings-legend">Your name</label>
        <input
          id="settings-name"
          type="text"
          value={typed ?? name}
          maxLength={NAME_LENGTH}
          autoComplete="off"
          placeholder="Leave it empty if you like"
          autoCapitalize="words"
          spellCheck={false}
          aria-describedby="settings-name-note"
          onChange={(event) => {
            setTyped(event.target.value);
            setName(event.target.value);
          }}
          onBlur={() => setTyped(null)}
          className="st-inlay"
        />
        <p id="settings-name-note" className="st-fine">
          It can be anything, and it doesn’t need an account. It stays in this browser, and you can leave it empty.
        </p>
        {now ? <p className="break-words">Home says: {greeting(dayPart(now), name)}</p> : null}
      </div>
      <AccountSettings />
    </>
  );
}
