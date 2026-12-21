import { useEffect, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import PixelCanvas from "@/components/sparetime/pixeldraw/PixelCanvas";
import PixelRecovery from "@/components/sparetime/pixeldraw/PixelRecovery";
import PixelToolbar from "@/components/sparetime/pixeldraw/PixelToolbar";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { exportDrawingPng } from "@/lib/pixel-draw-math";
import { clearDrawing, endStroke, loadDraft, undo, usePixelDraw } from "@/lib/pixel-draw-store";

/**
 * Pixel Draw: one 32 x 32 drawing with a local draft. Closing the window while
 * a stroke is unfinished keeps the marks already made. An unreadable stored
 * draft is left untouched and offered for recovery instead of being replaced.
 */
export default function PixelDrawProgram() {
  const closeProgram = useCloseProgram();
  const draw = usePixelDraw();
  const [tool, setTool] = useState("pencil");
  const [exportFailed, setExportFailed] = useState(false);

  useEffect(() => {
    loadDraft();
    return () => endStroke();
  }, []);

  const onExport = async () => setExportFailed(!(await exportDrawingPng(draw.cells)));

  if (draw.phase === "unreadable") {
    return (
      <ProgramWindow title="Pixel Draw" onClose={closeProgram}>
        <PixelRecovery raw={draw.raw} />
      </ProgramWindow>
    );
  }

  return (
    <ProgramWindow title="Pixel Draw" onClose={closeProgram}>
      <div className="flex flex-col items-center gap-3 window-wide:flex-row window-wide:items-start window-wide:justify-center">
        <PixelCanvas cells={draw.cells} version={draw.version} value={tool === "pencil" ? 1 : 0} />
        <div className="w-full space-y-2 window-wide:w-auto">
          <PixelToolbar
            tool={tool}
            onTool={setTool}
            canUndo={draw.canUndo}
            onUndo={undo}
            onClear={clearDrawing}
            onExport={onExport}
          />
          {draw.saveStatus === "failed" ? (
            <p role="alert" className="text-xs">
              This draft could not be saved on this device. Your drawing is still here; Export PNG
              keeps a copy.
            </p>
          ) : null}
          {draw.saveStatus === "saved" ? (
            <p role="status" className="text-xs text-[var(--st-ink-soft)]">
              Draft saved on this device.
            </p>
          ) : null}
          {exportFailed ? (
            <p role="alert" className="text-xs">
              The PNG could not be created.
            </p>
          ) : null}
        </div>
      </div>
    </ProgramWindow>
  );
}