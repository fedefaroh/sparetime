import CalculatorProgram from "@/components/sparetime/programs/CalculatorProgram";
import CalendarProgram from "@/components/sparetime/programs/CalendarProgram";
import CameraProgram from "@/components/sparetime/programs/CameraProgram";
import ClockProgram from "@/components/sparetime/programs/ClockProgram";
import NotesProgram from "@/components/sparetime/programs/NotesProgram";
import WindowTestProgram from "@/components/sparetime/programs/WindowTestProgram";

// Available programs, by catalog id. Adding a program means one entry here plus
// its catalog row; the desktop grid and the window frame stay untouched.
export const PROGRAM_COMPONENTS = {
  calculator: CalculatorProgram,
  calendar: CalendarProgram,
  camera: CameraProgram,
  clock: ClockProgram,
  notes: NotesProgram,
  "window-test": WindowTestProgram,
};

export function isProgramAvailable(programId) {
  return Object.prototype.hasOwnProperty.call(PROGRAM_COMPONENTS, programId);
}