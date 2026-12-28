import Places from "@/components/sparetime/lastkick/Places";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";

/** Last Kick: seven places, one ball, and extra time for as long as it lasts. */
export default function LastKickProgram() {
  const closeProgram = useCloseProgram();
  return (
    <ProgramWindow title="Last Kick" onClose={closeProgram}>
      <Places />
    </ProgramWindow>
  );
}
