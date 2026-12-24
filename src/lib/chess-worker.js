// Runs the computer's thinking away from the page, so the board never freezes.
import { chooseMove } from "./chess-computer.js";

globalThis.onmessage = ({ data }) => globalThis.postMessage(chooseMove(data.positions, data.level));
