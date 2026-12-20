import PatternMaker from "@/components/sparetime/pattern/PatternMaker";
import TestAccessGate from "@/components/sparetime/TestAccessGate";

/** Pattern Maker is behind development test access for now. */
export default function PatternMakerProgram() {
  return (
    <TestAccessGate>
      <PatternMaker />
    </TestAccessGate>
  );
}