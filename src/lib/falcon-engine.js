// Falcon's rules, one step at a time at 60 steps a second. Nothing here draws or saves.

export const WIDTH = 480;
export const HEIGHT = 640;
export const PIPE_WIDTH = 58;
export const GROUND = HEIGHT - 18;
export const BIRD_X = 132;
const BIRD_SIZE = 24;
const APART = 220; // from one gap to the next
/** How much of the way is there at once, in the game's own units. A wider picture asks for more of it, which changes nothing about the way itself. */
const NEAR = { from: -12, to: WIDTH + 30 };
const FLAP = -6.9;
const GRAVITY = 0.36;

/** `n` counts from 0. Each gap is a little narrower than the one before. */
function makePipe(x, n, random) {
  const gap = Math.max(112, 190 - Math.max(0, n - 1) * 2.5);
  const margin = 72;
  const gapTop = margin + random() * (HEIGHT - margin * 2 - gap);
  return { n, x, gapTop, gapBottom: gapTop + gap, passed: false };
}

export const newGame = (random = Math.random) => ({
  bird: { x: BIRD_X, y: HEIGHT / 2, velocity: 0 },
  pipes: [makePipe(330, 0, random)],
  score: 0,
  flown: 0,
});

/** Puts in whatever's come into view, and takes out what's gone. */
export function lookAhead(game, random = Math.random, { from, to } = NEAR) {
  for (let last = game.pipes.at(-1); last.x + APART <= to; last = game.pipes.at(-1)) game.pipes.push(makePipe(last.x + APART, last.n + 1, random));
  game.pipes = game.pipes.filter((pipe) => pipe.x + PIPE_WIDTH > from);
}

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
export function step(game, random = Math.random, view = NEAR) {
  const speed = 2.05 + Math.min(game.score * 0.025, 3.8);
  game.flown += speed;
  game.bird.velocity += GRAVITY;
  game.bird.y += game.bird.velocity;
  for (const pipe of game.pipes) {
    pipe.x -= speed;
    if (!pipe.passed && pipe.x + PIPE_WIDTH < BIRD_X) {
      pipe.passed = true;
      game.score += 1;
    }
  }
  lookAhead(game, random, view);
  return hasHit(game);
}
