import PhotoBooth from "@/components/sparetime/photobooth/PhotoBooth";
import TestAccessGate from "@/components/sparetime/TestAccessGate";

/** Photo Booth is behind development test access for now. */
export default function PhotoBoothProgram() {
  return (
    <TestAccessGate>
      <PhotoBooth />
    </TestAccessGate>
  );
}