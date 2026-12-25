// Falcon's rules, one step at a time at 60 steps a second. Nothing here draws or saves.

export const WIDTH = 480;
export const HEIGHT = 640;
export const PIPE_WIDTH = 58;
export const GROUND = HEIGHT - 18;
const BIRD_X = 132;
const BIRD_SIZE = 24;
const FLAP = -6.9;
const GRAVITY = 0.36;

function makePipe(x, score, random) {
  const gap = Math.max(112, 190 - score * 2.5);
  const margin = 72;
  const gapTop = margin + random() * (HEIGHT - margin * 2 - gap);
  return { x, gapTop, gapBottom: gapTop + gap, passed: false };
}

export const newGame = (random = Math.random) => ({
  bird: { x: BIRD_X, y: HEIGHT / 2, velocity: 0 },
  pipes: [makePipe(330, 0, random)],
  score: 0,
});

export function flap(game) {
  game.bird.velocity = FLAP;
}

export function hasHit({ bird, pipes }) {
  const half = BIRD_SIZE / 2;
  if (bird.y - half < 0 || bird.y + half > GROUND) return true;
  return pipes.some((pipe) => {
    const beside = bird.x + half > pipe.x && bird.x - half < pipe.x + PIPE_WIDTH;
    return beside && (bird.y - half < pipe.gapTop || bird.y + half > pipe.gapBottom);
  });
}

/** Moves the flight on one step. Returns true when Falcon hits something. */
export function step(game, random = Math.random) {
  const speed = 2.05 + Math.min(game.score * 0.025, 3.8);
  game.bird.velocity += GRAVITY;
  game.bird.y += game.bird.velocity;
  for (const pipe of game.pipes) {
    pipe.x -= speed;
    if (!pipe.passed && pipe.x + PIPE_WIDTH < BIRD_X) {
      pipe.passed = true;
      game.score += 1;
    }
  }
  if (game.pipes.at(-1).x < WIDTH - 190) game.pipes.push(makePipe(WIDTH + 30, game.score, random));
  game.pipes = game.pipes.filter((pipe) => pipe.x + PIPE_WIDTH > -12);
  return hasHit(game);
}
