import { useQuery } from "@tanstack/react-query";
import { carryPassed, isCarried } from "@/lib/age";
import { getAgeStanding, keepAgePassed } from "@/lib/age-fns";
import { useAuth } from "@/lib/AuthContext";

/** Whether this account has passed the age question. If it was passed on the way to making the account, that's put on it first. */
export function useAgeStanding(wanted = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["age", user?.id],
    enabled: Boolean(user) && wanted,
    retry: 1,
    staleTime: Infinity,
    queryFn: async () => {
      if (!isCarried()) return getAgeStanding();
      const standing = await keepAgePassed({ data: { passed: true, agreed: true } });
      carryPassed(false);
      return standing;
    },
  });
}
