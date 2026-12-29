import Board from "@/components/sparetime/sportsground/Board";
import { useEscape, useYard } from "@/components/sparetime/sportsground/useYard";
import { CANVAS } from "@/lib/penalties-draw";

const SHAPE = CANVAS.width / CANVAS.height;

/**
 * Taking penalties: the goal, and the scoreboard beside it, or under it on a phone. `label` is what's just happened, over the picture.
 * `panel` is what the board has to say instead while nobody's kicking: { title, lines, actions }. `onBack` is what Escape does then.
 */
export default function KickYard({ canvasRef, label, says, onPointer, title, panel, onPause, onBack, children }) {
  const { w, h, tall, short } = useYard();
  useEscape(onBack);
  const wide = tall ? Math.min(w, h * (h < 620 ? 0.35 : 0.46) * SHAPE) : Math.min(h * SHAPE, w - (short ? Math.min(w * 0.5, 430) : Math.min(w * 0.365, 520)) - Math.max(28, w * 0.035));
  return (
    <div className="st-sport-kick">
      <div className="st-sport-goal" style={{ width: wide, height: wide / SHAPE }}>
        <canvas ref={canvasRef} width={CANVAS.width} height={CANVAS.height} tabIndex={0} aria-label={label} onPointerDown={onPointer} onPointerMove={onPointer} />
        {says ? <p aria-hidden="true" className="st-sport-says">{says}</p> : null}
      </div>
      {panel ? <Board title={panel.title} actions={panel.actions}>{panel.lines.map((line) => <p key={line}>{line}</p>)}</Board>
        : <Board title={title} quiet actions={[{ label: "Pause", onClick: onPause }]} className="st-sport-taking">{children}</Board>}
    </div>
  );
}
