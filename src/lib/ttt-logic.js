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

const FRESH = { board: Array(9).fill(null), turn: "X" };
let state = FRESH;
const listeners = new Set();

function set(next) {
  state = next;
  listeners.forEach((listener) => listener());
}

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
export function play(index) {
  const result = evaluate(state.board);
  if (result.winner || result.draw || state.board[index]) return;
  const board = state.board.slice();
  board[index] = state.turn;
  set({ board, turn: state.turn === "X" ? "O" : "X" });
}

export function newGame() {
  set({ board: Array(9).fill(null), turn: "X" });
}