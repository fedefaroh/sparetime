import BulletinProgram from "@/components/sparetime/programs/BulletinProgram";
import CalculatorProgram from "@/components/sparetime/programs/CalculatorProgram";
import FalconProgram from "@/components/sparetime/programs/FalconProgram";
import HangmanProgram from "@/components/sparetime/programs/HangmanProgram";
import DiceProgram from "@/components/sparetime/programs/DiceProgram";
import ExchangeProgram from "@/components/sparetime/programs/ExchangeProgram";
import CalendarProgram from "@/components/sparetime/programs/CalendarProgram";
import CameraProgram from "@/components/sparetime/programs/CameraProgram";
import ChessProgram from "@/components/sparetime/programs/ChessProgram";
import ClockProgram from "@/components/sparetime/programs/ClockProgram";
import InternetProgram from "@/components/sparetime/programs/InternetProgram";
import MoreProgramsProgram from "@/components/sparetime/programs/MoreProgramsProgram";
import MothlightProgram from "@/components/sparetime/programs/MothlightProgram";
import LastKickProgram from "@/components/sparetime/programs/LastKickProgram";
import PatternMakerProgram from "@/components/sparetime/programs/PatternMakerProgram";
import PhotoBoothProgram from "@/components/sparetime/programs/PhotoBoothProgram";
import NotesProgram from "@/components/sparetime/programs/NotesProgram";
import PixelDrawProgram from "@/components/sparetime/programs/PixelDrawProgram";
import RoundhouseProgram from "@/components/sparetime/programs/RoundhouseProgram";
import RadioProgram from "@/components/sparetime/programs/RadioProgram";
import SettingsProgram from "@/components/sparetime/programs/SettingsProgram";
import SignalRoomProgram from "@/components/sparetime/programs/SignalRoomProgram";
import TicTacToeProgram from "@/components/sparetime/programs/TicTacToeProgram";
import VideoProgram from "@/components/sparetime/programs/VideoProgram";
import WindowTestProgram from "@/components/sparetime/programs/WindowTestProgram";
import { isProgramFound } from "@/lib/availability";
import { resolveProgramIn } from "@/lib/program-resolve";

// Available programs, by catalog id. Adding a program means one entry here plus
// its catalog row; the desktop grid and the window frame stay untouched.
export const PROGRAM_COMPONENTS = {
  bulletin: BulletinProgram,
  calculator: CalculatorProgram,
  calendar: CalendarProgram,
  camera: CameraProgram,
  clock: ClockProgram,
  falcon: FalconProgram,
  hangman: HangmanProgram,
  chess: ChessProgram,
  dice: DiceProgram,
  exchange: ExchangeProgram,
  internet: InternetProgram,
  "last-kick": LastKickProgram,
  "more-programs": MoreProgramsProgram,
  mothlight: MothlightProgram,
  notes: NotesProgram,
  "pattern-maker": PatternMakerProgram,
  "photo-booth": PhotoBoothProgram,
  "pixel-draw": PixelDrawProgram,
  radio: RadioProgram,
  roundhouse: RoundhouseProgram,
  settings: SettingsProgram,
  "signal-room": SignalRoomProgram,
  "tic-tac-toe": TicTacToeProgram,
  video: VideoProgram,
  "window-test": WindowTestProgram,
};

/**
 * The single resolution path for every program opening. Returns resolved,
 * locked or unknown (see program-resolve.js). Pass `access` (from
 * useProgramResolver) to apply the existing paid-program rule. A program this visitor
 * may not find (hidden, or private on the live site) is unknown, like one that never was.
 */
export function resolveProgram(programId, access) {
  const result = resolveProgramIn(PROGRAM_COMPONENTS, programId, access);
  return result.status === "unknown" || isProgramFound(programId) ? result : { status: "unknown", programId };
}

/** Identity only (never access): is this a registered program id that can be found? */
export const isRegisteredProgram = (programId) => resolveProgram(programId).status !== "unknown";
