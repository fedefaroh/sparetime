import { useCallback, useEffect, useRef, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { readStoredString, writeStoredString } from "@/lib/storage";

const HIGH_SCORE_KEY = "sparetime.falcon.high-score";
const WIDTH = 480;
const HEIGHT = 640;
const BIRD_X = 132;
const BIRD_SIZE = 24;
const PIPE_WIDTH = 58;

function readHighScore() {
  const value = Number.parseInt(readStoredString(HIGH_SCORE_KEY) ?? "0", 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function drawFalcon(ctx, bird) {
  ctx.fillStyle = "#f7f7f7";
  ctx.beginPath();
  ctx.moveTo(bird.x - 12, bird.y);
  ctx.lineTo(bird.x + 11, bird.y - 9);
  ctx.lineTo(bird.x + 7, bird.y);
  ctx.lineTo(bird.x + 11, bird.y + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#141414";
  ctx.fillRect(bird.x + 2, bird.y - 4, 3, 3);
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
  ctx.moveTo(0, HEIGHT - 18);
  ctx.lineTo(WIDTH, HEIGHT - 18);
  ctx.stroke();
  drawFalcon(ctx, game.bird);
}

function makePipe(x, score = 0) {
  const gap = Math.max(112, 190 - score * 2.5);
  const margin = 72;
  const gapTop = margin + Math.random() * (HEIGHT - margin * 2 - gap);
  return { x, gapTop, gapBottom: gapTop + gap, passed: false };
}

function newGame() {
  return { bird: { x: BIRD_X, y: HEIGHT / 2, velocity: 0 }, pipes: [makePipe(330)], score: 0 };
}

function overlaps(game) {
  const bird = game.bird;
  if (bird.y - BIRD_SIZE / 2 < 0 || bird.y + BIRD_SIZE / 2 > HEIGHT - 18) return true;
  return game.pipes.some((pipe) => {
    const hitX = bird.x + BIRD_SIZE / 2 > pipe.x && bird.x - BIRD_SIZE / 2 < pipe.x + PIPE_WIDTH;
    const hitY = bird.y - BIRD_SIZE / 2 < pipe.gapTop || bird.y + BIRD_SIZE / 2 > pipe.gapBottom;
    return hitX && hitY;
  });
}

export default function FalconProgram() {
  const closeProgram = useCloseProgram();
  const canvasRef = useRef(null);
  const gameRef = useRef(newGame());
  const frameRef = useRef(null);
  const lastTimeRef = useRef(null);
  const [phase, setPhase] = useState("ready");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(readHighScore);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawScene(canvas.getContext("2d"), gameRef.current);
  }, []);

  const finish = useCallback(() => {
    setPhase("gameover");
    setHighScore((current) => {
      const next = Math.max(current, gameRef.current.score);
      writeStoredString(HIGH_SCORE_KEY, String(next));
      return next;
    });
  }, []);

  const flap = useCallback(() => {
    if (phase !== "playing") return;
    gameRef.current.bird.velocity = -6.9;
  }, [phase]);

  const start = useCallback(() => {
    gameRef.current = newGame();
    lastTimeRef.current = null;
    setScore(0);
    setPhase("playing");
  }, []);

  useEffect(() => {
    draw();
    if (phase !== "playing") return undefined;
    const tick = (time) => {
      const previous = lastTimeRef.current ?? time;
      const dt = Math.min(2, (time - previous) / 16.67);
      lastTimeRef.current = time;
      const game = gameRef.current;
      const speed = 2.05 + Math.min(game.score * 0.025, 3.8);
      game.bird.velocity += 0.36 * dt;
      game.bird.y += game.bird.velocity * dt;
      for (const pipe of game.pipes) {
        pipe.x -= speed * dt;
        if (!pipe.passed && pipe.x + PIPE_WIDTH < BIRD_X) {
          pipe.passed = true;
          game.score += 1;
          setScore(game.score);
        }
      }
      const last = game.pipes.at(-1);
      if (last && last.x < WIDTH - 190) game.pipes.push(makePipe(WIDTH + 30, game.score));
      game.pipes = game.pipes.filter((pipe) => pipe.x + PIPE_WIDTH > -12);
      draw();
      if (overlaps(game)) {
        finish();
        return;
      }
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [draw, finish, phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const onKeyDown = (event) => {
      if (event.code !== "Space" && event.key !== "ArrowUp") return;
      event.preventDefault();
      if (event.repeat) return;
      flap();
    };
    canvas.addEventListener("keydown", onKeyDown);
    return () => canvas.removeEventListener("keydown", onKeyDown);
  }, [flap]);

  const handlePointerDown = (event) => {
    event.preventDefault();
    flap();
  };

  return (
    <ProgramWindow title="Falcon" onClose={closeProgram} desktopWidth="54rem">
      <div className="mx-auto flex w-full max-w-[32rem] flex-col items-center gap-4">
        <div className="flex w-full flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-display text-[1.6rem]">Falcon</p>
            <p className="text-sm text-[var(--st-ink-soft)]">An endless flight through an ever-tightening sky.</p>
          </div>
          <p aria-live="polite" className="font-display text-xl tabular-nums">{score}</p>
        </div>
        <div className="relative w-full max-w-[30rem] overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[#141414]" style={{ aspectRatio: `${WIDTH}/${HEIGHT}` }}>
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            tabIndex={0}
            aria-label="Falcon playfield. Tap, click, or press Space to flap."
            onPointerDown={handlePointerDown}
            className="h-full w-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--st-focus)]"
          />
          {phase !== "playing" ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60 p-6 text-center text-white">
              <p className="font-display text-3xl">{phase === "gameover" ? "Game over" : "Ready to fly?"}</p>
              <p className="text-sm text-white/80">
                {phase === "gameover" ? `Score ${score} · Best ${highScore}` : "Tap, click, or press Space to keep Falcon airborne."}
              </p>
              <button type="button" onClick={start} className="st-hand st-button border-white bg-transparent text-white hover:bg-white/10">
                {phase === "gameover" ? "Fly again" : "Start"}
              </button>
            </div>
          ) : null}
        </div>
        <div className="flex w-full items-center justify-between gap-3 text-sm text-[var(--st-ink-soft)]">
          <span>Best <strong className="font-medium tabular-nums text-[var(--st-ink)]">{highScore}</strong></span>
          <span>Pass the openings. Keep flying.</span>
        </div>
      </div>
    </ProgramWindow>
  );
}
