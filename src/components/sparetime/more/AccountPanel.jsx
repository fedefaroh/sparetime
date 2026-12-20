import { useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import { authQuery, useAuth } from "@/lib/AuthContext";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px";

/** Sign in and out. The free desktop never depends on this panel working. */
export default function AccountPanel() {
  const { user, isLoadingAuth, authError, navigateToLogin } = useAuth();
  const { status, refresh } = useOwnership();
  const queryClient = useQueryClient();

  const signOut = () => {
    // Drop this account's ownership before leaving, so no paid icon outlives the session.
    queryClient.removeQueries({ queryKey: ["ownership"] });
    queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
    base44.auth.logout(`${window.location.origin}/program/more-programs`);
  };

  return (
    <section aria-label="Account" className="space-y-2 border border-[var(--st-line)] p-3">
      {isLoadingAuth ? <p className="text-sm text-[var(--st-ink-soft)]">Checking your account...</p> : null}
      {!isLoadingAuth && !user ? (
        <>
          <p className="text-sm">Browsing as a guest. Sign in to open programs on your account.</p>
          {authError ? (
            <p role="alert" className="text-sm">
              Sign-in did not work: {authError.message}. The free desktop is unaffected.
            </p>
          ) : null}
          <button type="button" onClick={navigateToLogin} className={BTN}>
            Sign in
          </button>
        </>
      ) : null}
      {user ? (
        <>
          <p className="break-all text-sm">
            Signed in as <strong className="font-medium">{user.email}</strong>
          </p>
          {status === "error" ? (
            <p role="alert" className="text-sm">
              Your programs could not be loaded.{" "}
              <button type="button" onClick={refresh} className="st-hand underline">
                Try again
              </button>
            </p>
          ) : null}
          <button type="button" onClick={signOut} className={BTN}>
            Sign out
          </button>
        </>
      ) : null}
    </section>
  );
}