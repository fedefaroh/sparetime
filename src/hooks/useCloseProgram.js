import { useCallback } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { wasOpenedInApp } from "@/lib/program-history";

/**
 * Closing a program: opened inside Sparetime, step back to that same history
 * entry so nothing extra is added and the desktop keeps its position. Opened by
 * direct URL, go to the desktop in-app instead of sending the visitor off-site.
 * The decision is per history entry (see program-history.js).
 */
export function useCloseProgram() {
  const navigate = useNavigate();
  const router = useRouter();

  return useCallback(() => {
    if (wasOpenedInApp(router.state.location.state)) {
      router.history.back();
    } else {
      navigate({ to: "/desktop" });
    }
  }, [navigate, router]);
}