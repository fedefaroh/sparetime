import { isProgramFound } from "@/lib/availability";
import { lazyProgram } from "@/lib/lazy-program";
import { resolveProgramIn } from "@/lib/program-resolve";

// Each program's code is its own file, fetched when it is first needed (see loadProgram).
const BulletinProgram = lazyProgram(() => import("@/components/sparetime/programs/BulletinProgram"));
const CalculatorProgram = lazyProgram(() => import("@/components/sparetime/programs/CalculatorProgram"));
const FalconProgram = lazyProgram(() => import("@/components/sparetime/programs/FalconProgram"));
const HangmanProgram = lazyProgram(() => import("@/components/sparetime/programs/HangmanProgram"));
const DiceProgram = lazyProgram(() => import("@/components/sparetime/programs/DiceProgram"));
const ExchangeProgram = lazyProgram(() => import("@/components/sparetime/programs/ExchangeProgram"));
const CalendarProgram = lazyProgram(() => import("@/components/sparetime/programs/CalendarProgram"));
const CameraProgram = lazyProgram(() => import("@/components/sparetime/programs/CameraProgram"));
const CardsProgram = lazyProgram(() => import("@/components/sparetime/programs/CardsProgram"));
const ChessProgram = lazyProgram(() => import("@/components/sparetime/programs/ChessProgram"));
const ClockProgram = lazyProgram(() => import("@/components/sparetime/programs/ClockProgram"));
const InternetProgram = lazyProgram(() => import("@/components/sparetime/programs/InternetProgram"));
const LamplightProgram = lazyProgram(() => import("@/components/sparetime/programs/LamplightProgram"));
const NightPostProgram = lazyProgram(() => import("@/components/sparetime/programs/NightPostProgram"));
const NightDriveProgram = lazyProgram(() => import("@/components/sparetime/programs/NightDriveProgram"));
const PlotProgram = lazyProgram(() => import("@/components/sparetime/programs/PlotProgram"));
const BlackoutProgram = lazyProgram(() => import("@/components/sparetime/programs/BlackoutProgram"));
const HighStreetProgram = lazyProgram(() => import("@/components/sparetime/programs/HighStreetProgram"));
const SportsGroundProgram = lazyProgram(() => import("@/components/sparetime/programs/SportsGroundProgram"));
const WindowsillProgram = lazyProgram(() => import("@/components/sparetime/programs/WindowsillProgram"));
const MusicBoxProgram = lazyProgram(() => import("@/components/sparetime/programs/MusicBoxProgram"));
const MoreProgramsProgram = lazyProgram(() => import("@/components/sparetime/programs/MoreProgramsProgram"));
const MothlightProgram = lazyProgram(() => import("@/components/sparetime/programs/MothlightProgram"));
const LastKickProgram = lazyProgram(() => import("@/components/sparetime/programs/LastKickProgram"));
const PatternMakerProgram = lazyProgram(() => import("@/components/sparetime/programs/PatternMakerProgram"));
const PhotoBoothProgram = lazyProgram(() => import("@/components/sparetime/programs/PhotoBoothProgram"));
const NotesProgram = lazyProgram(() => import("@/components/sparetime/programs/NotesProgram"));
const PixelDrawProgram = lazyProgram(() => import("@/components/sparetime/programs/PixelDrawProgram"));
const RoundhouseProgram = lazyProgram(() => import("@/components/sparetime/programs/RoundhouseProgram"));
const RadioProgram = lazyProgram(() => import("@/components/sparetime/programs/RadioProgram"));
const SettingsProgram = lazyProgram(() => import("@/components/sparetime/programs/SettingsProgram"));
const SignalRoomProgram = lazyProgram(() => import("@/components/sparetime/programs/SignalRoomProgram"));
const TicTacToeProgram = lazyProgram(() => import("@/components/sparetime/programs/TicTacToeProgram"));
const VideoProgram = lazyProgram(() => import("@/components/sparetime/programs/VideoProgram"));
const WindowTestProgram = lazyProgram(() => import("@/components/sparetime/programs/WindowTestProgram"));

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
  cards: CardsProgram,
  chess: ChessProgram,
  dice: DiceProgram,
  exchange: ExchangeProgram,
  internet: InternetProgram,
  lamplight: LamplightProgram,
  "night-post": NightPostProgram,
  "music-box": MusicBoxProgram,
  windowsill: WindowsillProgram,
  "night-drive": NightDriveProgram,
  blackout: BlackoutProgram,
  plot: PlotProgram,
  "high-street": HighStreetProgram,
  "sports-ground": SportsGroundProgram,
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

/** Fetches a program's code, if it is a program and isn't here yet. Resolves once it can be shown. */
export const loadProgram = async (programId) => {
  if (isRegisteredProgram(programId)) await PROGRAM_COMPONENTS[programId].load();
};
