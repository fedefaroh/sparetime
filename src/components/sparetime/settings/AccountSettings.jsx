import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import DeleteAccount from "@/components/sparetime/settings/DeleteAccount";
import { useSignOut } from "@/hooks/useSignOut";
import { useAuth } from "@/lib/AuthContext";
import { ACCOUNT_PLACE, accountState, carryEmail } from "@/lib/account";

/** Settings > You > Account: an email and a password. Nothing in Sparetime needs one yet. */
export default function AccountSettings() {
  const auth = useAuth();
  const navigate = useNavigate();
  const signOut = useSignOut(ACCOUNT_PLACE);
  const [email, setEmail] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const deleteRef = useRef(null);
  const state = accountState(auth);

  // The email goes along in history state, so it is never part of an address.
  const goTo = (to, address) => navigate({ to, search: { returnTo: ACCOUNT_PLACE }, state: carryEmail(address) });
  const retry = async () => {
    setRetrying(true);
    await auth.refresh().catch(() => {});
    setRetrying(false);
  };
  const keep = () => {
    setDeleting(false);
    requestAnimationFrame(() => deleteRef.current?.focus());
  };

  return (
    <section aria-labelledby="account-heading" className="space-y-3 border-t border-[var(--st-line)] pt-5">
      <h4 id="account-heading" className="text-[15px] font-semibold">Account</h4>
      {state === "checking" ? <p role="status" className="text-[15px] text-[var(--st-ink-soft)]">Checking your account…</p> : null}
      {state === "error" ? (
        <>
          <p role="alert" className="text-[15px] leading-snug">Your account couldn’t be reached. Everything on this device still works.</p>
          <button type="button" disabled={retrying} onClick={retry} className="st-hand st-button">{retrying ? "Trying…" : "Try again"}</button>
        </>
      ) : null}
      {state === "guest" ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            goTo("/register", email);
          }}
        >
          <p className="text-[15px] leading-snug">You don’t need one to use Sparetime. It’s an email and a password, for the parts of Sparetime shared with other people.</p>
          <div className="space-y-2">
            <label htmlFor="account-email" className="block text-[15px] font-semibold">Email</label>
            <input
              id="account-email"
              type="email"
              autoComplete="email"
              value={email}
              required
              aria-describedby="account-email-note"
              onChange={(event) => setEmail(event.target.value)}
              className="min-h-[2.75rem] w-full max-w-[20rem] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-[16px]"
            />
            <p id="account-email-note" className="text-sm leading-snug text-[var(--st-ink-soft)]">Only you see it. You choose a password next.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="st-hand st-button st-button-primary">Create an account</button>
            <button type="button" onClick={() => goTo("/login", email)} className="st-hand st-button">Sign in</button>
          </div>
        </form>
      ) : null}
      {state === "signed-in" ? (
        <>
          <p className="break-words text-[15px]">Signed in as <strong className="font-semibold">{auth.user.email}</strong></p>
          <p className="text-sm leading-snug text-[var(--st-ink-soft)]">Your notes, games and settings are still kept on this device, not in your account.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={signOut} className="st-hand st-button">Sign out</button>
            <button type="button" onClick={() => goTo("/forgot-password", auth.user.email)} className="st-hand st-button">Change password</button>
          </div>
          {auth.user.role === "admin" ? (
            <p className="text-sm leading-snug text-[var(--st-ink-soft)]">This account runs Sparetime, so it can’t be deleted here.</p>
          ) : deleting ? (
            <DeleteAccount email={auth.user.email} onDeleted={signOut} onKeep={keep} />
          ) : (
            <button ref={deleteRef} type="button" onClick={() => setDeleting(true)} className="st-hand st-button">Delete account</button>
          )}
        </>
      ) : null}
    </section>
  );
}
