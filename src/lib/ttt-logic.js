// Tic-Tac-Toe rules, the computer opponent, and what is saved: the round being
// played and one score for each opponent. Every change returns a new game.

export const TTT_KEY = "sparetime.tictactoe";
export const LEVELS = { easy: "Easy", medium: "Medium", hard: "Hard" };

export const SQUARE_NAMES = [
  "Top left",
  "Top center",
  "Top right",
  "Middle left",
  "Center",
  "Middle right",
  "Bottom left",
  "Bottom center",
  "Bottom right",
];

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const FRIEND = "friend";
const COMPUTER = "O"; // the person is always X
const NO_SCORE = Object.freeze({ X: 0, O: 0, draws: 0 });
const other = (mark) => (mark === "X" ? "O" : "X");

// A win is checked before a draw.
export function evaluate(board) {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line, draw: false };
    }
  }
  return { winner: null, line: null, draw: board.every(Boolean) };
}

export const isOver = (board) => {
  const { winner, draw } = evaluate(board);
  return Boolean(winner) || draw;
};

/** A first game. `opponent` is a computer level, or "friend". */
export const newGame = (opponent = "easy") => ({ opponent, starter: "X", moves: [], scores: {} });

/** The marks on the board, worked out from the squares taken in order. */
export function boardOf({ starter, moves }) {
  const board = Array(9).fill(null);
  moves.forEach((square, index) => {
    board[square] = index % 2 ? other(starter) : starter;
  });
  return board;
}

export const turnOf = ({ starter, moves }) => (moves.length % 2 ? other(starter) : starter);
export const againstComputer = ({ opponent }) => opponent !== FRIEND;
export const scoreOf = ({ scores, opponent }) => scores[opponent] ?? NO_SCORE;
export const computerToMove = (game) => againstComputer(game) && turnOf(game) === COMPUTER && !isOver(boardOf(game));

// One mark per move; ignored when the square is taken or the round is over.
// The move that finishes a round counts it, so each round counts once.
export function play(game, square) {
  const board = boardOf(game);
  if (isOver(board) || board[square] !== null) return game;
  const next = { ...game, moves: [...game.moves, square] };
  const { winner, draw } = evaluate(boardOf(next));
  if (!winner && !draw) return next;
  const score = scoreOf(game);
  const key = winner ?? "draws";
  return { ...next, scores: { ...game.scores, [game.opponent]: { ...score, [key]: score[key] + 1 } } };
}

/** Clears the board and keeps the score. After a finished round the other side goes first. */
export const newRound = (game) => ({ ...game, starter: isOver(boardOf(game)) ? other(game.starter) : game.starter, moves: [] });

/** Starts a round against someone, whose own score carries on. */
export const chooseOpponent = (game, opponent) => ({ ...game, opponent, starter: "X", moves: [] });

/** Clears the score against this opponent and leaves the board alone. */
export function resetScore(game) {
  const { [game.opponent]: _gone, ...scores } = game.scores;
  return { ...game, scores };
}

// ---------- The computer ----------

const emptySquares = (board) => board.flatMap((mark, square) => (mark ? [] : [square]));
const withMark = (board, square, mark) => board.with(square, mark);
const winsNow = (board, mark) => emptySquares(board).filter((square) => evaluate(withMark(board, square, mark)).winner === mark);

// How good the board is for `mark`, who moves next: above 0 wins, below 0 loses,
// and a quicker win or a slower loss counts for more. Each position is worked out once.
const known = new Map();
function worth(board, mark) {
  const key = mark + board.map((taken) => taken ?? ".").join("");
  if (!known.has(key)) known.set(key, workOut(board, mark));
  return known.get(key);
}

function workOut(board, mark) {
  const { winner, draw } = evaluate(board);
  const left = emptySquares(board);
  if (winner) return -1 - left.length; // the last move was the other side's
  if (draw) return 0;
  return Math.max(...left.map((square) => -worth(withMark(board, square, mark), other(mark))));
}

function bestSquares(board, mark) {
  const scored = emptySquares(board).map((square) => [square, -worth(withMark(board, square, mark), other(mark))]);
  const best = Math.max(...scored.map(([, value]) => value));
  return scored.filter(([, value]) => value === best).map(([square]) => square);
}

/**
 * The computer's square. Easy often misses a win or a block, Medium never does
 * but doesn't look further ahead, and Hard plays perfectly.
 */
export function chooseSquare(game, random = Math.random) {
  const board = boardOf(game);
  const mark = turnOf(game);
  const pick = (squares) => squares[Math.floor(random() * squares.length)];
  if (game.opponent === "hard") return pick(bestSquares(board, mark));
  if (game.opponent === "medium" || random() < 0.4) {
    const wins = winsNow(board, mark);
    if (wins.length) return pick(wins);
    const blocks = winsNow(board, other(mark));
    if (blocks.length) return pick(blocks);
  }
  return pick(emptySquares(board));
}

// ---------- Saving ----------

export const saveText = ({ opponent, starter, moves, scores }) => JSON.stringify({ version: 1, opponent, starter, moves, scores });

const count = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);

/** The saved game, or null when there is none. Damaged parts start fresh. */
export function parseGame(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    return null;
  }
  const isOpponent = (id) => id === FRIEND || Object.hasOwn(LEVELS, id);
  if (saved?.version !== 1 || !isOpponent(saved.opponent)) return null;
  const scores = Object.fromEntries(
    Object.entries(saved.scores ?? {})
      .filter(([id]) => isOpponent(id))
      .map(([id, score]) => [id, { X: count(score?.X), O: count(score?.O), draws: count(score?.draws) }]),
  );
  const fresh = { ...newGame(saved.opponent), starter: saved.starter === "O" ? "O" : "X" };
  // Replaying the moves drops a round that could never have been played.
  const moves = Array.isArray(saved.moves) ? saved.moves : [];
  const replayed = moves.reduce((game, square) => (Number.isInteger(square) ? play(game, square) : game), fresh);
  return { ...fresh, moves: replayed.moves.length === moves.length ? moves : [], scores };
}
