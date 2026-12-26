import { useCallback, useEffect, useRef, useState } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import SoundSwitch from "@/components/sparetime/game/SoundSwitch";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameSound } from "@/hooks/useGameSound";
import { GROUND, HEIGHT, PIPE_WIDTH, WIDTH, flap, newGame, step } from "@/lib/falcon-engine";
import { airBed } from "@/lib/game-beds";
import { bumpSound, gapSound, windAt, wingSound } from "@/lib/game-sounds";
import { readStoredString, writeStoredString } from "@/lib/storage";

const HIGH_SCORE_KEY = "sparetime.falcon.high-score";
const RESULT_DELAY = 800; // ms: long enough to see the crash, and to stop tapping, before the panel

function readHighScore() {
  const value = Number.parseInt(readStoredString(HIGH_SCORE_KEY) ?? "0", 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function drawFalcon(ctx, bird) {
  ctx.fillStyle = "#f7f7f7";
  ctx.beginPath();
  ctx.moveTo(bird.x + 12, bird.y);
  ctx.lineTo(bird.x - 11, bird.y - 9);
  ctx.lineTo(bird.x - 7, bird.y);
  ctx.lineTo(bird.x - 11, bird.y + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#141414";
  ctx.fillRect(bird.x - 1, bird.y - 3, 3, 3);
}

function drawScene(ctx, game) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#141414";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#383838";
  for (const pipe of game.pipes) {
    ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.gapTop);
    ctx.fillRect(pipe.x, pipe.gapBottom, PIPE_WIDTH, HEIGHT);
    ctx.fillStyle = "#666666";
    ctx.fillRect(pipe.x - 4, pipe.gapTop - 10, PIPE_WIDTH + 8, 10);
    ctx.fillRect(pipe.x - 4, pipe.gapBottom, PIPE_WIDTH + 8, 10);
    ctx.fillStyle = "#383838";
  }

  ctx.strokeStyle = "#666666";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  ctx.lineTo(WIDTH, GROUND);
  ctx.stroke();
  drawFalcon(ctx, game.bird);
}

/**
 * Falcon: one button, one endless flight. Phases: ready, playing, waiting (just
 * resumed, held still until the next flap), paused, crashed, then over.
 */
export default function FalconProgram() {
  const closeProgram = useCloseProgram();
  const canvasRef = useRef(null);
  const [game, setGame] = useState(() => newGame());
  const [phase, setPhase] = useState("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readHighScore);
  const [isBest, setIsBest] = useState(false);
  const [sound, setSound] = useGameSound("falcon");
  const flying = phase === "playing" || phase === "waiting";

  const wind = useRef(null);
  useEffect(() => {
    if (!sound || phase !== "playing") return undefined;
    const air = airBed({ pitch: 380 });
    wind.current = air;
    return () => {
      wind.current = null;
      air.stop();
    };
  }, [sound, phase]);

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawScene(ctx, game);
  }, [game]);
  useEffect(draw, [draw]);

  const go = (next) => {
    setPhase(next);
    canvasRef.current?.focus({ preventScroll: true });
  };
  const start = () => {
    setGame(newGame());
    setScore(0);
    setIsBest(false);
    go("playing");
  };
  const pause = useCallback(() => setPhase("paused"), []);
  const press = useCallback(() => {
    if (!flying) return;
    flap(game);
    if (sound) wingSound();
    setPhase("playing");
  }, [flying, game, sound]);

  const crashed = useRef(false);
  useGameLoop({
    running: flying,
    onStep: () => {
      if (phase !== "playing" || crashed.current) return;
      const passed = game.score;
      crashed.current = step(game);
      setScore(game.score);
      wind.current?.set(windAt(game));
      if (sound && crashed.current) bumpSound();
      else if (sound && game.score > passed) gapSound();
      if (!crashed.current) return;
      setPhase("crashed");
      if (game.score > best) {
        setBest(game.score);
        setIsBest(true);
        writeStoredString(HIGH_SCORE_KEY, String(game.score));
      }
    },
    onDraw: draw,
    onAway: pause,
  });

  useEffect(() => {
    if (phase !== "crashed") return undefined;
    crashed.current = false;
    const timer = setTimeout(() => setPhase("over"), RESULT_DELAY);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (!flying && phase !== "crashed") return undefined;
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape" && flying) {
        event.preventDefault(); // pauses, instead of closing the window
        if (!event.repeat) pause();
      } else if (event.code === "Space" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!event.repeat) press();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [flying, phase, pause, press]);

  const onPointerDown = (event) => {
    event.preventDefault();
    press();
  };

  return (
    <ProgramWindow title="Falcon" onClose={closeProgram} desktopWidth="54rem">
      <div className="mx-auto flex w-full flex-col gap-3" style={{ maxWidth: `min(30rem, max(15rem, calc((100dvh - 17.75rem) * ${WIDTH / HEIGHT})))` }}>
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-[1.6rem] leading-none tabular-nums"><span className="sr-only">Score: </span>{score}</p>
          <p className="text-sm text-[var(--st-ink-soft)]">Best <strong className="font-medium tabular-nums text-[var(--st-ink)]">{best}</strong></p>
          <button type="button" disabled={!flying} onClick={pause} className="st-hand st-button">Pause</button>
        </div>
        <div className="relative w-full overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[#141414]" style={{ aspectRatio: `${WIDTH}/${HEIGHT}` }}>
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            tabIndex={0}
            aria-label="Falcon playfield. Tap, click, or press Space to flap."
            onPointerDown={onPointerDown}
            className="h-full w-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--st-focus)]"
          />
          {phase === "waiting" ? <p role="status" className="pointer-events-none absolute inset-x-0 top-[12%] px-4 text-center text-[15px] font-semibold text-[#f7f7f7]">Flap to carry on</p> : null}
          {phase === "ready" ? (
            <GameOverlay title="Ready to fly?" actions={[{ label: "Start", onClick: start }]}>
              <p className="text-[15px]">Tap, click or press Space to flap. Pass through the gaps.</p>
            </GameOverlay>
          ) : null}
          {phase === "paused" ? <GameOverlay title="Paused" actions={[{ label: "Resume", onClick: () => go("waiting") }, { label: "Start again", onClick: start }]} /> : null}
          {phase === "over" ? (
            <GameOverlay title={isBest ? "New best" : "Game over"} actions={[{ label: "Fly again", onClick: start }]}>
              <p className="text-[15px]">Score {score} · Best {best}</p>
            </GameOverlay>
          ) : null}
        </div>
        <div className="flex justify-center"><SoundSwitch on={sound} onChange={setSound} /></div>
      </div>
    </ProgramWindow>
  );
}
