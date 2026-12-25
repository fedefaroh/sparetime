import { useRouterState } from "@tanstack/react-router";
import { carriedEmail } from "@/lib/account";

/** The email typed in Settings before coming to a sign-in page, or "". */
export const useCarriedEmail = () => useRouterState({ select: (state) => carriedEmail(state.location.state) });
