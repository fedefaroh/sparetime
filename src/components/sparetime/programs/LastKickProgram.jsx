import LastKick from "@/components/sparetime/lastkick/LastKick";
import TestAccessGate from "@/components/sparetime/TestAccessGate";

/** Last Kick is behind development test access for now. */
export default function LastKickProgram() {
  return (
    <TestAccessGate>
      <LastKick />
    </TestAccessGate>
  );
}