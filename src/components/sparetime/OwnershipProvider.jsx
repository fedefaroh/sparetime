import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo } from "react";
import { useAuth } from "@/lib/AuthContext";
import { getMyOwnership } from "@/lib/ownership-fns";

const OwnershipContext = createContext(null);
const EMPTY = new Set();

/**
 * The signed-in account's owned programs, read from the server for that
 * session. Cached per account id and never kept after it goes unused, so
 * switching or signing out cannot show another account's programs.
 * status: "loading" | "guest" | "ready" | "error".
 */
export function OwnershipProvider({ children }) {
  const { user, isLoadingAuth } = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["ownership", user?.id ?? null],
    queryFn: () => getMyOwnership(),
    enabled: Boolean(user),
    gcTime: 0,
    staleTime: 0,
    retry: 1,
  });

  const value = useMemo(() => {
    let status = "ready";
    if (isLoadingAuth) status = "loading";
    else if (!user) status = "guest";
    else if (query.isError) status = "error";
    else if (!query.data) status = "loading";
    const owned = status === "ready" ? new Set(query.data.owned) : EMPTY;
    const preview = status === "ready" && query.data.preview === true;
    return {
      status,
      owned,
      preview,
      owns: (id) => owned.has(id),
      canAccess: (id) => preview || owned.has(id),
      refresh: () => queryClient.invalidateQueries({ queryKey: ["ownership"] }),
    };
  }, [isLoadingAuth, user, query.isError, query.data, queryClient]);

  return <OwnershipContext.Provider value={value}>{children}</OwnershipContext.Provider>;
}

export function useOwnership() {
  const ctx = useContext(OwnershipContext);
  if (!ctx) throw new Error("useOwnership must be used within <OwnershipProvider>");
  return ctx;
}