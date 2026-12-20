import CalculatorProgram from "@/components/sparetime/programs/CalculatorProgram";
import CalendarProgram from "@/components/sparetime/programs/CalendarProgram";
import CameraProgram from "@/components/sparetime/programs/CameraProgram";
import ClockProgram from "@/components/sparetime/programs/ClockProgram";
import InternetProgram from "@/components/sparetime/programs/InternetProgram";
import { TEST_ACCESS_ALLOWED } from "@/lib/test-access";
import MothlightProgram from "@/components/sparetime/programs/MothlightProgram";
import LastKickProgram from "@/components/sparetime/programs/LastKickProgram";
import PatternMakerProgram from "@/components/sparetime/programs/PatternMakerProgram";
import PhotoBoothProgram from "@/components/sparetime/programs/PhotoBoothProgram";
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
  "last-kick": LastKickProgram,
  mothlight: MothlightProgram,
  notes: NotesProgram,
  "pattern-maker": PatternMakerProgram,
  "photo-booth": PhotoBoothProgram,
  "pixel-draw": PixelDrawProgram,
  radio: RadioProgram,
  "signal-room": SignalRoomProgram,
  "tic-tac-toe": TicTacToeProgram,
  video: VideoProgram,
  "window-test": WindowTestProgram,
};

// Programs that exist only where development test access is allowed.
const TEST_ACCESS_ONLY = new Set(["mothlight", "photo-booth", "pattern-maker", "last-kick"]);

export function isProgramAvailable(programId) {
  if (!Object.prototype.hasOwnProperty.call(PROGRAM_COMPONENTS, programId)) return false;
  return !TEST_ACCESS_ONLY.has(programId) || TEST_ACCESS_ALLOWED;
}