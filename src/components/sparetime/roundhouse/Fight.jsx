import GameOverlay from "@/components/sparetime/game/GameOverlay";
import FightControls from "@/components/sparetime/roundhouse/FightControls";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useRoundhouse } from "@/hooks/useRoundhouse";
import { VIEW } from "@/lib/roundhouse-draw";
import { ROUNDS_TO_WIN, findFighter } from "@/lib/roundhouse-engine";

function Corner({ id, health, charge, wins, right }) {
  const { name } = findFighter(id);
  const bar = { marginLeft: right ? 0 : "auto" };
  return (
    <div className="min-w-0 flex-1 space-y-1">
      <div className={`flex items-center gap-2 ${right ? "flex-row-reverse" : ""}`}>
        <span className="font-display text-[1.1rem] leading-none">{name}</span>
        <span className="flex gap-1" role="img" aria-label={`${wins} of ${ROUNDS_TO_WIN} rounds won`}>
          {Array.from({ length: ROUNDS_TO_WIN }, (_, i) => (
            <span key={i} className={`h-2.5 w-2.5 rounded-full border border-[var(--st-ink)] ${i < wins ? "bg-[var(--st-ink)]" : ""}`} />
          ))}
        </span>
      </div>
      <div role="meter" aria-label={`${name} health`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={health} className="h-4 w-full border border-[var(--st-ink)] bg-[var(--st-surface)] p-px">
        <div className="h-full bg-[var(--st-ink)]" style={{ ...bar, width: `${health}%` }} />
      </div>
      <div role="meter" aria-label={`${name} special`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={charge} className="h-2 w-full border border-[var(--st-border-strong)]">
        <div className={`h-full ${charge === 100 ? "bg-[var(--st-ink)]" : "bg-[var(--st-ink-faint)]"}`} style={{ ...bar, width: `${charge}%` }} />
      </div>
    </div>
  );
}

function announce({ phase, round, winner, roundWinner }, names) {
  if (phase === "intro") return `Round ${round}`;
  if (phase === "outro") return roundWinner === null ? "Drawn round" : `${names[roundWinner]} takes the round`;
  if (phase === "over") return winner === null ? "Drawn match" : `${names[winner]} wins`;
  return "";
}

/** One match on screen. `result` is what the panel says and offers once it ends. */
export default function Fight({ fighter, opponent, level, stage, onOver, result, onQuit }) {
  const { reduceMotion } = useSparetime();
  const game = useRoundhouse({ fighter, opponent, level, still: reduceMotion, onOver });
  const { ui, paused } = game;
  const pair = (text) => text.split(",").map(Number);
  const [health, charge, wins] = [ui.health, ui.charge, ui.wins].map(pair);
  const names = [fighter, opponent].map((id) => findFighter(id).name);
  if (names[0] === names[1]) names.splice(0, 2, `White ${names[0]}`, `Black ${names[1]}`);
  const said = announce(ui, names);
  const over = ui.phase === "over";

  return (
    <div className="mx-auto w-full space-y-3" style={{ maxWidth: "min(52rem, max(20rem, calc((100dvh - 23rem) * 2.37)))" }}>
      <div className="flex items-start gap-3">
        <Corner id={fighter} health={health[0]} charge={charge[0]} wins={wins[0]} />
        <div className="flex w-[4.75rem] shrink-0 flex-col items-center gap-1">
          <p className="font-display text-[1.6rem] leading-none tabular-nums"><span className="sr-only">Seconds left: </span>{ui.seconds}</p>
          <button type="button" disabled={paused || over} onClick={game.pause} className="st-hand st-button st-button-quiet">Pause</button>
        </div>
        <Corner id={opponent} health={health[1]} charge={charge[1]} wins={wins[1]} right />
      </div>
      <div className="relative overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)]">
        <canvas
          ref={game.canvasRef}
          width={VIEW.width * 2}
          height={VIEW.height * 2}
          role="img"
          aria-label={`${names[0]} in white against ${names[1]} in black`}
          className="block w-full"
          style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}
        />
        <p role="status" className="pointer-events-none absolute inset-x-0 top-[10%] text-center font-display text-[clamp(1.4rem,5vw,2.4rem)] leading-none text-[#171717]">{over && result ? "" : said}</p>
        {paused && !over ? <GameOverlay title="Paused" actions={[{ label: "Resume", onClick: game.resume }, { label: "Leave fight", onClick: onQuit }]} /> : null}
        {over && result ? <GameOverlay title={result.title} actions={result.actions}>{result.text ? <p className="text-[15px]">{result.text}</p> : null}</GameOverlay> : null}
      </div>
      <FightControls game={game} disabled={paused || over} friend={!level} special={findFighter(fighter).special.name} ready={charge[0] === 100} />
      {stage ? <p className="text-center text-sm text-[var(--st-ink-soft)]">{stage}</p> : null}
    </div>
  );
}
