import { useCallback, useEffect, useRef, useState } from "react";
import Controls from "@/components/sparetime/penalties/Controls";
import Dots from "@/components/sparetime/penalties/Dots";
import PowerBar from "@/components/sparetime/penalties/PowerBar";
import { useKickKeys } from "@/components/sparetime/penalties/useKickKeys";
import KickYard from "@/components/sparetime/sportsground/KickYard";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { ballSound, kickMoment, kickSound } from "@/lib/game-sounds";
import { drawKick } from "@/lib/penalties-draw";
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
  return (
    <li data-now={turn ? "true" : undefined}>
      <span>{name}{out ? ", out" : ""}</span>
      <Dots kicks={kicks} left={Math.max(0, of - kicks.length)} />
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

  const panel = ui.winner ? { title: ending, lines: [], actions: [{ label: "Back to the clubhouse", onClick: onLeave }] } : paused ? { title: "Paused", lines: [says], actions: [{ label: "Carry on", onClick: resume }] } : null;

  return (
    <>
      <KickYard
        canvasRef={canvasRef}
        label="Penalties, under the lights. When it’s your turn, Left and Right arrows aim. Hold Space or S to charge, and let go to kick. B changes the bend, and P pauses."
        says={ui.winner ? null : ui.label}
        onPointer={aimWith}
        title={mug ? "For the mug" : "Penalties"}
        panel={panel}
        onPause={pause}
        onBack={ui.winner ? onLeave : resume}
      >
        <p className="st-sport-turn">{ui.label ? `${ui.who}. ${ui.label}.` : `${turn}.`}</p>
        <ul className="st-sport-tally">{sides.map((id) => <Row key={id} name={TEAMS[id].name} kicks={shootout.taken[id]} of={mug ? 0 : EACH} out={!shootout.left.includes(id)} turn={id === ui.side} />)}</ul>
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
        <p className="st-sport-tip">{says}</p>
      </KickYard>
      <p role="status" className="sr-only">{ui.label ? `${ui.who}. ${ui.label}.` : `${turn}.`}</p>
    </>
  );
}
