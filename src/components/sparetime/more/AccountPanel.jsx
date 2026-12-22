import { useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { authQuery, useAuth } from "@/lib/AuthContext";
import { formatPrice, SHOW_FREE_PROGRAM_PRICES } from "@/lib/paid-catalog";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/** Sign in and out, the program credit balance and the $1 top-up. The free desktop never depends on it. */
export default function AccountPanel({ balanceCents, onAddCredit }) {
  const { user, isLoadingAuth, authError, navigateToLogin } = useAuth();
  const { status, refresh } = useOwnership();
  const queryClient = useQueryClient();

  const signOut = () => {
    // Drop this account's data before leaving, so nothing outlives the session.
    for (const key of ["ownership", "credit", "order", "investigation"]) queryClient.removeQueries({ queryKey: [key] });
    queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
    base44.auth.logout(`${window.location.origin}/program/more-programs`);
  };

  return (
    <section aria-label="Account" className="space-y-2 border border-[var(--st-line)] p-3">
      {isLoadingAuth ? <p className="text-sm text-[var(--st-ink-soft)]">Checking your account...</p> : null}
      {!isLoadingAuth && !user ? (
        <>
          <p className="text-sm">
            {SHOW_FREE_PROGRAM_PRICES
              ? "Browsing as a guest. Sign in to check preview access or add program credit."
              : "Browsing as a guest. Sign in to buy programs or add credit."}
          </p>
          {authError ? (
            <p role="alert" className="text-sm">Sign-in did not work: {authError.message}. The free desktop is unaffected.</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={navigateToLogin} className={BTN}>Sign in</button>
            <button type="button" onClick={onAddCredit} className={BTN}>Add $1</button>
          </div>
        </>
      ) : null}
      {user ? (
        <>
          <p className="break-all text-sm">Signed in as <strong className="font-medium">{user.email}</strong></p>
          <p className="text-sm">
            Program credit: <strong className="font-medium tabular-nums">{balanceCents === null ? "..." : formatPrice(balanceCents)}</strong>
            <span className="text-[var(--st-ink-soft)]"> (Sparetime programs only)</span>
          </p>
          {status === "error" ? (
            <p role="alert" className="text-sm">
              Your programs could not be loaded.{" "}
              <button type="button" onClick={refresh} className="st-hand underline">Try again</button>
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onAddCredit} className={BTN}>Add $1</button>
            <button type="button" onClick={signOut} className={BTN}>Sign out</button>
          </div>
        </>
      ) : null}
    </section>
  );
}