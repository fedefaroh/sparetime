import { useState } from "react";
import { deleteMyAccount } from "@/lib/account-fns";
import { sameEmail } from "@/lib/account";
import { isProgramLaunchable } from "@/lib/availability";

const REFUSED = {
  owner: "This account runs Sparetime, so it can’t be deleted here.",
  credit: "This account still has credit or an unfinished payment, so it wasn’t deleted.",
};

/** The question before deleting the account: what goes, what stays, and the email typed to be sure. */
export default function DeleteAccount({ email, onDeleted, onKeep }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const sure = sameEmail(typed, email);

  const submit = async (event) => {
    event.preventDefault();
    if (!sure || busy) return;
    setBusy(true);
    setProblem("");
    try {
      const { deleted, reason } = await deleteMyAccount({ data: { email: typed } });
      if (deleted) return onDeleted();
      setProblem(REFUSED[reason]);
    } catch {
      setProblem("The account couldn’t be deleted just now. Try again in a moment.");
    }
    setBusy(false);
  };

  return (
    <form
      role="group"
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-text"
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || busy) return;
        event.preventDefault();
        event.stopPropagation();
        onKeep();
      }}
      className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4"
    >
      <p id="delete-account-title" className="text-[17px] font-semibold">Delete this account?</p>
      <div id="delete-account-text" className="space-y-2 text-[15px] leading-snug">
        <p>You won’t be able to sign in with it again. It’s removed now and gone for good after 30 days. Records of any payments are kept.</p>
        {isProgramLaunchable("bulletin") ? <p>Your Bulletin profile and everything you posted there are deleted too.</p> : null}
        <p>Everything saved on this device stays: your notes, games and settings don’t need an account.</p>
      </div>
      <div className="space-y-2">
        <label htmlFor="delete-account-email" className="block break-words text-[15px]">Type <strong className="font-semibold">{email}</strong> to be sure.</label>
        <input
          id="delete-account-email"
          type="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          value={typed}
          disabled={busy}
          onChange={(event) => setTyped(event.target.value)}
          className="min-h-[2.75rem] w-full border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-[16px]"
        />
      </div>
      <p role="alert" className="text-[15px] leading-snug empty:hidden">{problem}</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!sure || busy} className="st-hand st-button">{busy ? "Deleting…" : "Delete account"}</button>
        <button type="button" disabled={busy} onClick={onKeep} className="st-hand st-button">Keep it</button>
      </div>
    </form>
  );
}
