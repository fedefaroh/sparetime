// Tic-Tac-Toe rules and the round state. The round lives in this module so it
// survives closing and reopening the window; a page refresh starts a new one.
import { useSyncExternalStore } from "react";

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

const NO_SCORE = { X: 0, O: 0, draws: 0 };
const FRESH = { board: Array(9).fill(null), turn: "X", score: NO_SCORE };
let state = FRESH;
const listeners = new Set();

function set(next) {
  state = next;
  listeners.forEach((listener) => listener());
}

// Current board, turn and score (outside React).
export const getTicTacToe = () => state;

export function useTicTacToe() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => FRESH,
  );
}

// One mark per move; ignored when the square is taken or the round is over.
// The move that finishes a round counts it, so each round counts once.
export function play(index) {
  const result = evaluate(state.board);
  if (result.winner || result.draw || state.board[index]) return;
  const board = state.board.slice();
  board[index] = state.turn;
  const end = evaluate(board);
  let { score } = state;
  if (end.winner) score = { ...score, [end.winner]: score[end.winner] + 1 };
  else if (end.draw) score = { ...score, draws: score.draws + 1 };
  set({ board, turn: state.turn === "X" ? "O" : "X", score });
}

// Clears the board and keeps the score.
export function newRound() {
  set({ ...state, board: Array(9).fill(null), turn: "X" });
}

// Clears the score and leaves the board alone.
export function resetScore() {
  set({ ...state, score: NO_SCORE });
}