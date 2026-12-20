import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { getMyBalance } from "@/lib/checkout-fns";

/** The signed-in account's balance and open checkout, read from the server. */
export function useCredit() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["credit", user?.id ?? null],
    queryFn: () => getMyBalance(),
    enabled: Boolean(user),
    gcTime: 0,
    staleTime: 0,
  });
  return {
    balanceCents: query.data?.balanceCents ?? null,
    openOrder: query.data?.openOrder ?? null,
    error: query.isError,
  };
}