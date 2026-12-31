import { useEffect, useRef, useState } from "react";
import { downloadBackup } from "@/components/sparetime/settings/BackupSettings";
import { isProgramLaunchable } from "@/lib/availability";
import { wasTooYoung } from "@/lib/age";
import { clearDevice, clearable } from "@/lib/clear-device";
import { PROMISES, accountKeeps } from "@/lib/privacy";
import { readStoredString, storedKeys } from "@/lib/storage";

/** Settings > Privacy: what is kept and where, and the two things to do about it: take a copy, or take it all away. */
export default function PrivacySettings({ onAccount }) {
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState("");
  const askRef = useRef(null);
  const statusRef = useRef(null);
  useEffect(() => {
    if (message) statusRef.current?.scrollIntoView({ block: "nearest" });
  }, [message]);

  const copy = () => setMessage(downloadBackup() ? "Your copy is downloading. Keep the file somewhere safe." : "There is nothing of yours here yet.");
  const ask = () => {
    if (clearable(storedKeys()).length) setAsking(true);
    else setMessage("There is nothing of yours here yet.");
  };
  const keep = () => {
    setAsking(false);
    requestAnimationFrame(() => askRef.current?.focus());
  };
  const clear = () => {
    // Everything open is holding what was just deleted, so Sparetime starts again.
    if (clearDevice(window.localStorage, window.sessionStorage)) return window.location.replace("/");
    setAsking(false);
    setMessage("This browser wouldn’t let it be deleted. Clearing the browser’s own data will do it.");
  };

  return (
    <>
      <section aria-labelledby="privacy-heading" className="space-y-4">
        <h3 id="privacy-heading" className="st-settings-legend">Yours, and nobody else’s</h3>
        <dl className="st-facts">{PROMISES.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={copy} className="st-hand st-button">Save a copy</button>
          <button ref={askRef} type="button" aria-expanded={asking} onClick={ask} className="st-hand st-button">Delete everything</button>
        </div>
        {asking ? (
          <div
            role="alertdialog"
            aria-labelledby="clear-title"
            aria-describedby="clear-text"
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              event.preventDefault();
              event.stopPropagation();
              keep();
            }}
            className="st-asking space-y-3"
          >
            <p id="clear-title" className="font-bold">Delete everything on this device?</p>
            <div id="clear-text" className="space-y-2">
              <p>Your name, your settings and everything you’ve made or played in Sparetime goes from this browser. It can’t be undone. An account, if you have one, isn’t deleted by this.</p>
              {wasTooYoung(readStoredString, Date.now()) ? <p>One thing stays for up to 30 days: that an account couldn’t be made here.</p> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" autoFocus onClick={keep} className="st-hand st-button">Keep it</button>
              <button type="button" onClick={copy} className="st-hand st-button">Save a copy first</button>
              <button type="button" onClick={clear} className="st-hand st-button">Delete it all</button>
            </div>
          </div>
        ) : null}
        <p ref={statusRef} role="status" className="empty:hidden">{message}</p>
      </section>
      <section aria-labelledby="account-keeps" className="space-y-4">
        <h3 id="account-keeps" className="st-settings-legend">If you have an account</h3>
        <p>You don’t need one. If you make one, this is all it keeps:</p>
        <dl className="st-facts">{accountKeeps(isProgramLaunchable("bulletin")).map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
        <button type="button" onClick={onAccount} className="st-hand st-button">Your account</button>
      </section>
    </>
  );
}
