import ViewfinderBox from "@/components/sparetime/camera/ViewfinderBox";
import LiveView from "@/components/sparetime/camera/LiveView";
import InactiveView from "@/components/sparetime/camera/InactiveView";
import { SHOTS } from "@/lib/capture-sequence";

/**
 * The booth viewfinder: live view with the shot and countdown laid over it
 * (interface only, never in the photos), or the camera-off view.
 */
export default function Stage({ camera, canvasRef, box, ratio, seq }) {
  const live = camera.status === "live";
  const caption = seq ? (seq.confirm ? `Shot ${seq.shot} captured` : `Shot ${seq.shot} of ${SHOTS}`) : "";
  return (
    <ViewfinderBox size={box} ratio={ratio} inactive={!live}>
      {live ? (
        <LiveView camera={camera} canvasRef={canvasRef} count={seq && !seq.confirm ? seq.count : null} caption={caption} />
      ) : (
        <InactiveView camera={camera} intro="Four timed black-and-white photos, stacked in one strip." />
      )}
    </ViewfinderBox>
  );
}