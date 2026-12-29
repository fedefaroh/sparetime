import { useCallback, useEffect, useRef, useState } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import Controls from "@/components/sparetime/penalties/Controls";
import PowerBar from "@/components/sparetime/penalties/PowerBar";
import { useKickKeys } from "@/components/sparetime/penalties/useKickKeys";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { ballSound, kickMoment, kickSound } from "@/lib/game-sounds";
import { CANVAS, drawKick } from "@/lib/penalties-draw";
import { cancelCharge, kick, setBend, startCharge, stepAim } from "@/lib/penalties-engine";
import { TEAMS } from "@/lib/sports-ground-cup";
import { up } from "@/lib/sports-ground-cup-words";
import { EACH, createShootout, goalsOf, stepShootout, sudden } from "@/lib/sports-ground-shootout";

const same = (a, b) => Object.keys(a).every((key) => a[key] === b[key]);
const look = ({ run, side, who, winner, theirs }) => ({
  phase: run.phase, side, who, winner, theirs: Boolean(theirs), bend: run.bend, charging: run.charging && !theirs, power: theirs ? 0 : Math.round(run.charge * 100),
  label: run.phase === "result" || run.phase === "over" ? (theirs && run.shot.label === "Saved" ? "Ines saves it" : run.shot.label) : null,
});

/** One team's kicks: a filled dot for each that went in, a crossed one for each that didn't. */
function Row({ name, kicks, of, out, turn }) {
  const dot = "inline-flex h-4 w-4 items-center justify-center rounded-full border border-[var(--st-ink)] text-[13px] leading-none";
  return (
    <li className={`flex items-center justify-between gap-3 border-t border-[var(--st-line)] py-2 ${out ? "text-[var(--st-ink-soft)]" : ""}`}>
      <span className={turn ? "font-semibold" : ""}>{name}{out ? ", out" : ""}</span>
      <span aria-hidden="true" className="flex flex-wrap justify-end gap-1">
        {kicks.map((goal, index) => <span key={index} className={`${dot} ${goal ? "bg-[var(--st-ink)]" : ""}`}>{goal ? "" : "×"}</span>)}
        {Array.from({ length: Math.max(0, of - kicks.length) }, (_, index) => <span key={`left-${index}`} className={`${dot} opacity-40`} />)}
      </span>
      <span className="sr-only">{kicks.filter(Boolean).length} in, of {kicks.length}</span>
    </li>
  );
}

/** Penalties in The Cup, between whoever's level: `sides`. `mug` when they're for the mug. `onWon(team)` as soon as it's settled, and `onLeave` goes back in. */
export default function Shootout({ sides, level, mug = false, onWon, onLeave }) {
  const { reduceMotion } = useSparetime();
  const canvasRef = useRef(null);
  const [shootout] = useState(() => createShootout({ sides, level, mug }));
  const [ui, setUi] = useState(() => look(shootout));
  const [paused, setPaused] = useState(false);
  const live = !paused && !ui.winner;
  const mine = live && !ui.theirs && ui.phase === "aim";

  const sync = useCallback(() => {
    const now = look(shootout);
    setUi((before) => (same(now, before) ? before : now));
  }, [shootout]);
  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    shootout.run.board = mug ? "CUP" : `${goalsOf(shootout, sides[0])} ${goalsOf(shootout, sides[1])}`;
    drawKick(context, shootout.run, reduceMotion);
  }, [shootout, sides, mug, reduceMotion]);
  useEffect(() => {
    draw();
    canvasRef.current?.focus({ preventScroll: true });
  }, [draw]);

  const act = useCallback((change) => {
    if (!live || shootout.theirs) return;
    change(shootout.run);
    sync();
  }, [live, shootout, sync]);
  const cancel = useCallback(() => {
    if (!shootout.theirs) cancelCharge(shootout.run);
    sync();
  }, [shootout, sync]);
  const pause = useCallback(() => {
    cancel();
    setPaused(true);
  }, [cancel]);
  const resume = () => {
    setPaused(false);
    canvasRef.current?.focus({ preventScroll: true });
  };
  const aimWith = useKickKeys({ live, act, onPause: pause });

  useGameLoop({
    running: live,
    onStep: () => {
      const what = stepShootout(shootout);
      if (what === "kick") kickSound();
      if (what === "result") ballSound(kickMoment(shootout.run.shot, "lights"));
      if (what === "over") onWon(shootout.winner);
      sync();
    },
    onDraw: draw,
    onAway: pause,
  });
  useEffect(draw, [draw, ui.winner]);

  const { spec } = shootout.run;
  const team = TEAMS[ui.side].name;
  const turn = ui.theirs ? `${ui.who}, for ${TEAMS[ui.side].the}` : `${ui.who} to take it`;
  const says = sudden(shootout) ? "One each now. If somebody else scores and you don’t, you’re out." : `Three each, and then one each until somebody misses.`;
  const score = mug ? "" : `, ${goalsOf(shootout, ui.winner ?? sides[0])} – ${goalsOf(shootout, sides.find((id) => id !== (ui.winner ?? sides[0])))}`;
  const ending = ui.winner === "harbour" ? (mug ? "The mug’s ours" : `Harbour have it${score}`) : shootout.left.length > 1 ? "Harbour are out" : `${up(TEAMS[ui.winner]?.the ?? team)} have it${score}`;

  return (
    <div className="st-sport-penalties st-sport-shootout mx-auto flex w-full max-w-[76rem] flex-col items-center gap-3 window-wide:flex-row window-wide:items-start window-wide:justify-center">
      <div className="st-kick-stage relative order-1 w-full max-w-[min(100%,calc((100dvh_-_26rem)*1.1))] overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] window-wide:order-2" style={{ aspectRatio: `${CANVAS.width} / ${CANVAS.height}` }}>
        <canvas
          ref={canvasRef}
          width={CANVAS.width}
          height={CANVAS.height}
          tabIndex={0}
          aria-label="Penalties, under the lights. When it’s your turn, Left and Right arrows aim. Hold Space or S to charge, and let go to kick. B changes the bend, and P pauses."
          onPointerDown={aimWith}
          onPointerMove={aimWith}
          className="h-full w-full cursor-crosshair touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--st-focus)]"
          style={{ imageRendering: "pixelated" }}
        />
        <p className={ui.label && !ui.winner ? "pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 whitespace-nowrap rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 py-1 font-display text-[1.25rem]" : "sr-only"}>
          {ui.label}
        </p>
        {paused ? <GameOverlay title="Paused" actions={[{ label: "Carry on", onClick: resume }]} /> : null}
        {ui.winner ? <GameOverlay title={ending} actions={[{ label: "Back to the clubhouse", onClick: onLeave }]} /> : null}
      </div>
      <div className="st-sport-taking order-2 flex w-full max-w-[34rem] shrink-0 flex-col gap-3 window-wide:order-1 window-wide:w-60">
        <div className="space-y-1">
          <h3 className="font-display text-[1.25rem] leading-tight">{mug ? "Penalties, for the mug" : "Penalties"}</h3>
          <p role="status" className="text-[15px]">{ui.label ? `${ui.who}. ${ui.label}.` : `${turn}.`}</p>
        </div>
        <ul className="border-b border-[var(--st-line)] text-[15px]">
          {sides.map((id) => <Row key={id} name={TEAMS[id].name} kicks={shootout.taken[id]} of={mug ? 0 : EACH} out={!shootout.left.includes(id)} turn={!ui.winner && id === ui.side} />)}
        </ul>
        <PowerBar power={ui.power} lo={spec.lo} hi={spec.hi} />
        <Controls
          canAct={mine}
          charging={ui.charging}
          bends
          bend={ui.theirs ? 0 : ui.bend}
          onAim={(direction) => act((now) => stepAim(now, direction))}
          onBend={(bend) => act((now) => setBend(now, bend))}
          onCharge={() => act(startCharge)}
          onKick={() => act(kick)}
          onCancel={cancel}
        />
        <p className="text-sm text-[var(--st-ink-soft)]">{says}</p>
        <button type="button" onClick={pause} disabled={!live} className="st-hand st-button">Pause</button>
      </div>
    </div>
  );
}
