import CalculatorProgram from "@/components/sparetime/programs/CalculatorProgram";
import CalendarProgram from "@/components/sparetime/programs/CalendarProgram";
import CameraProgram from "@/components/sparetime/programs/CameraProgram";
import ClockProgram from "@/components/sparetime/programs/ClockProgram";
import InternetProgram from "@/components/sparetime/programs/InternetProgram";
import NotesProgram from "@/components/sparetime/programs/NotesProgram";
import PixelDrawProgram from "@/components/sparetime/programs/PixelDrawProgram";
import RadioProgram from "@/components/sparetime/programs/RadioProgram";
import SignalRoomProgram from "@/components/sparetime/programs/SignalRoomProgram";
import TicTacToeProgram from "@/components/sparetime/programs/TicTacToeProgram";
import VideoProgram from "@/components/sparetime/programs/VideoProgram";
import WindowTestProgram from "@/components/sparetime/programs/WindowTestProgram";

// Available programs, by catalog id. Adding a program means one entry here plus
// its catalog row; the desktop grid and the window frame stay untouched.
export const PROGRAM_COMPONENTS = {
  calculator: CalculatorProgram,
  calendar: CalendarProgram,
  camera: CameraProgram,
  clock: ClockProgram,
  internet: InternetProgram,
  notes: NotesProgram,
  "pixel-draw": PixelDrawProgram,
  radio: RadioProgram,
  "signal-room": SignalRoomProgram,
  "tic-tac-toe": TicTacToeProgram,
  video: VideoProgram,
  "window-test": WindowTestProgram,
};

export function isProgramAvailable(programId) {
  return Object.prototype.hasOwnProperty.call(PROGRAM_COMPONENTS, programId);
}