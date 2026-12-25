import { useCallback } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { planClose } from "@/lib/program-history";
import { isRegisteredProgram as isKnownProgram } from "@/lib/program-registry";
import { stageReturn } from "@/lib/program-return";
import { closeSound } from "@/lib/system-sounds";

/**
 * Closing a program. Opened inside Sparetime: stage the origin's focus/scroll
 * from this entry's history state, then step back to the origin entry so
 * nothing extra is added. Opened by direct URL or in a new tab, or with an
 * invalid origin: go to the desktop in-app instead of leaving the site.
 * Browser Back and Forward are left to the browser; only Close uses this.
 */
export function useCloseProgram() {
  const navigate = useNavigate();
  const router = useRouter();
  const { rememberOpen } = useSparetime();

  return useCallback(() => {
    closeSound();
    const plan = planClose(router.state.location.state, isKnownProgram);
    if (plan.action === "desktop") {
      navigate({ to: "/desktop" });
      return;
    }
    const origin = plan.origin;
    if (origin?.kind === "desktop") rememberOpen(origin.focus, origin.scrollY);
    if (origin?.kind === "program") stageReturn(origin.programId, origin.restore);
    router.history.back();
  }, [navigate, router, rememberOpen]);
}