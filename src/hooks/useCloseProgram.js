import { useCallback } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";

/**
 * Closing a program: opened from the desktop, step back to that same history
 * entry so nothing extra is added and the desktop keeps its position. Opened by
 * direct URL, go to the desktop in-app instead of sending the visitor off-site.
 */
export function useCloseProgram() {
  const navigate = useNavigate();
  const router = useRouter();
  const { wasOpenedFromDesktop } = useSparetime();

  return useCallback(() => {
    if (wasOpenedFromDesktop()) {
      router.history.back();
    } else {
      navigate({ to: "/desktop" });
    }
  }, [navigate, router, wasOpenedFromDesktop]);
}