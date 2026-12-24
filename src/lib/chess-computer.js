// The computer's side of Chess. It looks ahead with the same rules people play
// by (chess-logic.js), so it can only choose legal moves. Scores are in
// hundredths of a pawn, always from the side to move.
import { applyMove, candidateMoves, inCheck, moveText, other, positionKey } from "./chess-logic.js";

const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100000;
const OUT_OF_TIME = Symbol("out of time");

// depth: moves looked ahead. wobble: how far a score may drift, which is what
// makes a level beatable and its games different. time: ms before it must move.
const SETTINGS = {
  easy: { depth: 1, careless: true, wobble: 150 },
  medium: { depth: 2, wobble: 40 },
  hard: { depth: 8, wobble: 0, time: 1200 },
};

// How good each square is for each piece, from White's side: pieces want the
// middle, pawns want to advance, the king hides until few pieces are left.
const PLACES = {};
for (const type of "pnbrqkK") PLACES[type] = new Int16Array(64);
for (let square = 0; square < 64; square += 1) {
  const row = Math.floor(square / 8);
  const col = square % 8;
  const middle = 7 - Math.abs(row - 3.5) - Math.abs(col - 3.5); // 0 in a corner, 6 in the center
  const ahead = 6 - row; // rows a white pawn has advanced
  PLACES.p[square] = ahead * ahead * 2 + (col === 3 || col === 4 ? ahead * 8 : 0);
  PLACES.n[square] = middle * 9 - 30;
  PLACES.b[square] = middle * 5 - 12 - (row === 7 ? 8 : 0);
  PLACES.r[square] = (row === 1 ? 20 : 0) + (row === 7 && (col === 3 || col === 4) ? 8 : 0);
  PLACES.q[square] = middle * 2;
  PLACES.k[square] = row === 7 ? [20, 30, 5, 0, 0, 5, 35, 20][col] : -20 * ahead - 30;
  PLACES.K[square] = middle * 10 - 30; // the king once few pieces are left
}

const apart = (a, b) => Math.abs(Math.floor(a / 8) - Math.floor(b / 8)) + Math.abs((a % 8) - (b % 8));

export function evaluate({ board, turn }) {
  let score = 0;
  let pieces = 0; // everything but pawns and kings, both sides
  let white = 0;
  let black = 0;
  for (let square = 0; square < 64; square += 1) {
    const piece = board[square];
    if (piece === "") continue;
    const type = piece.toLowerCase();
    if (type === "k") {
      if (piece === "K") white = square;
      else black = square;
      continue;
    }
    const value = VALUES[type];
    if (type !== "p") pieces += value;
    if (piece === type) score -= value + PLACES[type][square ^ 56];
    else score += value + PLACES[type][square];
  }
  const late = pieces <= 2600;
  const king = late ? PLACES.K : PLACES.k;
  score += king[white] - king[black ^ 56];
  // Well ahead near the end: drive the other king to the edge and bring the own king close.
  if (late && Math.abs(score) > 300) {
    const loser = score > 0 ? black : white;
    score += Math.sign(score) * (4 * (14 - apart(white, black)) - PLACES.K[loser]);
  }
  return turn === "w" ? score : -score;
}

const taken = (board, { from, to }) => board[to] || (board[from].toLowerCase() === "p" && from % 8 !== to % 8 ? "p" : "");

/** Most promising first: big captures by small pieces, then promotions. Early good moves save a lot of looking. */
function inOrder(position, moves, first) {
  const { board } = position;
  const rank = (move) => {
    if (first && move.from === first.from && move.to === first.to && move.promotion === first.promotion) return 1e6;
    const prize = taken(board, move);
    return (prize ? 10 * VALUES[prize.toLowerCase()] + 1000 - VALUES[board[move.from].toLowerCase()] : 0) + (move.promotion ? VALUES[move.promotion] : 0);
  };
  return moves.map((move) => [rank(move), move]).sort((a, b) => b[0] - a[0]).map(([, move]) => move);
}

function createSearch(expired) {
  let looked = 0;
  const replies = []; // the quiet reply that last worked at each step ahead

  const tick = () => {
    looked += 1;
    if (looked % 64 === 0 && expired()) throw OUT_OF_TIME;
  };

  // At the end of the look ahead, follow captures until things are quiet, so a
  // trade is never judged halfway through.
  function settle(position, alpha, beta) {
    tick();
    const now = evaluate(position);
    if (now >= beta) return beta;
    let best = Math.max(alpha, now);
    const loud = candidateMoves(position).filter((move) => taken(position.board, move) || move.promotion === "q");
    for (const move of inOrder(position, loud)) {
      const next = applyMove(position, move);
      if (inCheck(next, position.turn)) continue;
      const score = -settle(next, -beta, -best);
      if (score >= beta) return beta;
      if (score > best) best = score;
    }
    return best;
  }

  return function look(position, depth, alpha, beta, step) {
    if (depth === 0) return settle(position, alpha, beta);
    tick();
    if (position.halfmove >= 100) return 0;
    let best = alpha;
    let any = false;
    for (const move of inOrder(position, candidateMoves(position), replies[step])) {
      const next = applyMove(position, move);
      if (inCheck(next, position.turn)) continue;
      any = true;
      const score = -look(next, depth - 1, -beta, -best, step + 1);
      if (score >= beta) {
        if (!taken(position.board, move)) replies[step] = move;
        return beta;
      }
      if (score > best) best = score;
    }
    // A quicker checkmate scores higher, so it is never put off.
    if (!any) return inCheck(position) ? step - MATE : 0;
    return best;
  };
}

/** A look at one position with nothing ahead of it, noticing only whether the game has ended. */
function glance(position) {
  const canMove = candidateMoves(position).some((move) => !inCheck(applyMove(position, move), position.turn));
  if (canMove) return evaluate(position);
  return inCheck(position) ? -MATE : 0;
}

/**
 * The computer's move, written like "e7e5", or null when the game is over.
 * `positions` is every position so far, the current one last.
 */
export function chooseMove(positions, level, { random = Math.random, now = () => performance.now() } = {}) {
  const { depth, careless, wobble, time = Infinity } = SETTINGS[level];
  const position = positions.at(-1);
  const seen = new Set(positions.slice(-(position.halfmove + 1)).map(positionKey));
  let options = candidateMoves(position)
    .map((move) => ({ move, next: applyMove(position, move) }))
    .filter(({ next }) => !inCheck(next, position.turn))
    .map((option) => ({ ...option, again: seen.has(positionKey(option.next)), order: random() }))
    .sort((a, b) => a.order - b.order);
  if (options.length === 0) return null;

  const stop = now() + time;
  const look = createSearch(() => now() > stop);
  const drift = () => (random() * 2 - 1) * wobble;
  let best = options[0];

  for (let ahead = 1; ahead <= depth; ahead += 1) {
    let top = -Infinity;
    let choice = null;
    try {
      for (const option of options) {
        // With no wobble, a move only has to be proved worse than the best so far.
        const floor = wobble ? -Infinity : top;
        const score = option.again
          ? 0 // going round in circles is worth a draw
          : careless
            ? -glance(option.next)
            : -look(option.next, ahead - 1, -Infinity, -floor, 1);
        const total = score + drift();
        if (total > top) {
          top = total;
          choice = option;
        }
      }
    } catch (error) {
      if (error !== OUT_OF_TIME) throw error;
      // The best move so far was looked at first, so a better one found since still counts.
      if (choice) best = choice;
      break;
    }
    best = choice;
    options = [best, ...options.filter((option) => option !== best)];
    if (Math.abs(top) > MATE - 100) break; // a forced checkmate: nothing more to find
  }
  return moveText(best.move);
}

export const computerToMove = (game) => Boolean(game.opponent) && game.positions.at(-1).turn === game.opponent.side;
export const personSide = (game) => (game.opponent ? other(game.opponent.side) : null);
