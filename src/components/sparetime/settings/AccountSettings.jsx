import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import DeleteAccount from "@/components/sparetime/settings/DeleteAccount";
import { useSignOut } from "@/hooks/useSignOut";
import { isProgramLaunchable } from "@/lib/availability";
import AgeDoor from "@/components/auth/AgeDoor";
import { useAuth } from "@/lib/AuthContext";
import { ACCOUNT_PLACE, accountState, carryEmail } from "@/lib/account";

/** Settings > You > Account: an email and a password. It's asked for on the account pages, after the age question. */
export default function AccountSettings() {
  const auth = useAuth();
  const navigate = useNavigate();
  const signOut = useSignOut(ACCOUNT_PLACE);
  const bulletin = isProgramLaunchable("bulletin");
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
    <section aria-labelledby="account-heading" className="space-y-3">
      <h3 id="account-heading" className="st-settings-legend">Account</h3>
      {state === "checking" ? <p role="status">Checking your account…</p> : null}
      {state === "error" ? (
        <>
          <p role="alert">Your account couldn’t be reached. Everything on this device still works.</p>
          <button type="button" disabled={retrying} onClick={retry} className="st-hand st-button">{retrying ? "Trying…" : "Try again"}</button>
        </>
      ) : null}
      {state === "guest" ? (
        <>
          <p>You’re not signed in, and you don’t need to be. {bulletin ? "An account is only for the parts of Sparetime shared with other people." : "Nothing here needs an account yet. It will be for the parts of Sparetime shared with other people."}</p>
          <p className="st-fine">Making one takes a minute: your date of birth, what an account keeps, then an email and a password.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => goTo("/register", "")} className="st-hand st-button st-button-primary">Create an account</button>
            <button type="button" onClick={() => goTo("/login", "")} className="st-hand st-button">Sign in</button>
          </div>
        </>
      ) : null}
      {state === "signed-in" ? (
        <>
          <p className="break-words">Signed in as <strong className="font-semibold">{auth.user.email}</strong></p>
          <p className="st-fine">Your notes, games and settings are still kept on this device, not in your account.</p>
          <AgeDoor lead="One thing before you use this account." />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={signOut} className="st-hand st-button">Sign out</button>
            <button type="button" onClick={() => goTo("/forgot-password", auth.user.email)} className="st-hand st-button">Change password</button>
          </div>
          {auth.user.role === "admin" ? (
            <p className="st-fine">This account can’t be deleted here.</p>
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
