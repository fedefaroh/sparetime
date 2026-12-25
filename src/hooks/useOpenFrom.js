import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { createActivationGuard } from "@/lib/program-activation";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { isRegisteredProgram } from "@/lib/program-registry";
import { markCurrentEntry, stageReturn } from "@/lib/program-return";
import { openSound } from "@/lib/system-sounds";

/**
 * open(programId, restore, search): opens another program from inside `fromId`, so its
 * Close (or browser Back) returns here with `restore`. Access stays with the program route.
 */
export function useOpenFrom(fromId) {
  const navigate = useNavigate();
  const [activate] = useState(createActivationGuard);
  return (programId, restore, search = {}) => {
    const origin = { kind: "program", programId: fromId, restore };
    if (!isValidDestination(programId, origin, isRegisteredProgram)) return undefined;
    return activate(async () => {
      openSound();
      stageReturn(fromId, restore);
      markCurrentEntry(restore);
      await navigate({ to: "/program/$programId", params: { programId }, search, state: openedFrom(origin) });
    });
  };
}
