import { useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { dropDraft } from "@/lib/bulletin-draft";
import { authQuery } from "@/lib/AuthContext";

/** Signs out of this device and comes back to `path`. This account's data goes first, so nothing outlives the session. */
export function useSignOut(path) {
  const queryClient = useQueryClient();
  return () => {
    dropDraft();
    for (const key of ["ownership", "credit", "order", "bulletin"]) queryClient.removeQueries({ queryKey: [key] });
    queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
    base44.auth.logout(`${window.location.origin}${path}`);
  };
}
