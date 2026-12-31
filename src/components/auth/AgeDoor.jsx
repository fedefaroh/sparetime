import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import AgeQuestion from "@/components/auth/AgeQuestion";
import { useAgeStanding } from "@/hooks/useAgeStanding";
import { keepAgePassed } from "@/lib/age-fns";
import { useAuth } from "@/lib/AuthContext";

/** For a signed-in account: its age question, if it hasn't been through it (it signed up another way), and otherwise what's behind the door. */
export default function AgeDoor({ lead, className = "st-asking", children = null }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const standing = useAgeStanding();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const pass = async () => {
    setBusy(true);
    setFailed(false);
    try {
      queryClient.setQueryData(["age", user.id], await keepAgePassed({ data: { passed: true, agreed: true } }));
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  if (standing.data?.passed) return children;
  if (standing.isError) {
    return (
      <div className="space-y-3">
        <p role="alert">Your account couldn’t be checked just now.</p>
        <button type="button" disabled={standing.isFetching} onClick={() => standing.refetch()} className="st-hand st-button">{standing.isFetching ? "Trying…" : "Try again"}</button>
      </div>
    );
  }
  if (!standing.data) return <p role="status">One moment…</p>;
  return (
    <div className={`${className} space-y-3`}>
      {lead ? <p className="font-bold">{lead}</p> : null}
      <AgeQuestion onPassed={pass} busy={busy} />
      {failed ? <p role="alert">That didn’t go through. Try again in a moment.</p> : null}
    </div>
  );
}
