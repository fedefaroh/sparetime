import ProgramWindow from "@/components/sparetime/ProgramWindow";
import Board from "@/components/sparetime/tictactoe/Board";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { evaluate, newRound, resetScore, useTicTacToe } from "@/lib/ttt-logic";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] w-full items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-sm whitespace-nowrap hover:bg-[var(--st-paper-deep)] active:opacity-75";

/** Tic-Tac-Toe for two people on one device; X always starts. */
export default function TicTacToeProgram() {
  const closeProgram = useCloseProgram();
  const { board, turn, score } = useTicTacToe();
  const { winner, line, draw } = evaluate(board);
  const over = Boolean(winner) || draw;
  const status = winner ? `${winner} wins!` : draw ? "Draw. Nobody wins." : `${turn}'s turn`;

  return (
    <ProgramWindow title="Tic-Tac-Toe" onClose={closeProgram}>
      <div className="flex flex-col items-center gap-4 window-wide:flex-row window-wide:items-center window-wide:justify-center">
        <div className="order-2 window-wide:order-1 window-wide:w-48 window-wide:space-y-3">
          <p role="status" aria-live="polite" className="text-center font-display text-[1.25rem]">
            {status}
          </p>
          <p className="mt-1 text-center text-xs text-[var(--st-ink-soft)]">
            X wins {score.X} · O wins {score.O} · Draws {score.draws}
          </p>
          <div className="mt-3 flex gap-2 window-wide:mt-0 window-wide:flex-col">
            <button type="button" onClick={newRound} className={BTN}>
              New round
            </button>
            <button type="button" onClick={resetScore} className={BTN}>
              Reset score
            </button>
          </div>
        </div>
        <div className="order-1 flex w-full justify-center window-wide:order-2 window-wide:w-auto">
          <Board board={board} line={line} over={over} />
        </div>
      </div>
    </ProgramWindow>
  );
}