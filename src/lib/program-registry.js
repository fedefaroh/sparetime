import CameraProgram from "@/components/sparetime/programs/CameraProgram";
import NotesProgram from "@/components/sparetime/programs/NotesProgram";
import WindowTestProgram from "@/components/sparetime/programs/WindowTestProgram";

// Available programs, by catalog id. Adding a program means one entry here plus
// its catalog row; the desktop grid and the window frame stay untouched.
export const PROGRAM_COMPONENTS = {
  camera: CameraProgram,
  notes: NotesProgram,
  "window-test": WindowTestProgram,
};

export function isProgramAvailable(programId) {
  return Object.prototype.hasOwnProperty.call(PROGRAM_COMPONENTS, programId);
}