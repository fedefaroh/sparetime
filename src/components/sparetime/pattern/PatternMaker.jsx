import { useEffect, useMemo, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import ModeRow from "@/components/sparetime/pattern/ModeRow";
import PatternPreview from "@/components/sparetime/pattern/PatternPreview";
import PatternRecovery from "@/components/sparetime/pattern/PatternRecovery";
import TileEditor from "@/components/sparetime/pattern/TileEditor";
import ToolRow from "@/components/sparetime/pattern/ToolRow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { exportPatternPng, patternPixels } from "@/lib/pattern-math";
import { clearTile, endStroke, loadDraft, undo, usePattern } from "@/lib/pattern-store";

const SIZE = "w-[min(100%,14rem)] sm:w-[min(100%,20rem)]";

/** Pattern Maker: an 8 x 8 tile repeated across a live 4 x 4 preview. */
export default function PatternMaker() {
  const closeProgram = useCloseProgram();
  const pattern = usePattern();
  const [tool, setTool] = useState("pencil");
  const [exportFailed, setExportFailed] = useState(false);

  useEffect(() => {
    loadDraft();
    return () => endStroke();
  }, []);

  const pixels = useMemo(() => patternPixels(pattern.cells, pattern.mode), [pattern.cells, pattern.mode]);
  const onExport = async () => setExportFailed(!(await exportPatternPng(pixels)));

  if (pattern.phase === "unreadable") {
    return (
      <ProgramWindow title="Pattern Maker" onClose={closeProgram}>
        <PatternRecovery raw={pattern.raw} />
      </ProgramWindow>
    );
  }

  return (
    <ProgramWindow title="Pattern Maker" onClose={closeProgram}>
      <div className="st-pattern-stage mx-auto grid gap-4 window-mid:grid-cols-2 window-mid:items-start">
        <section aria-label="Tile editor" className="mx-auto w-full space-y-2">
          <div className={`mx-auto ${SIZE}`}>
            <TileEditor cells={pattern.cells} value={tool === "pencil" ? 1 : 0} />
          </div>
          <ToolRow tool={tool} onTool={setTool} canUndo={pattern.canUndo} onUndo={undo} onClear={clearTile} />
        </section>
        <section aria-label="Pattern preview" className="mx-auto w-full space-y-2">
          <div className={`mx-auto ${SIZE}`}>
            <PatternPreview pixels={pixels} />
          </div>
          <ModeRow mode={pattern.mode} />
          <button
            type="button"
            onClick={onExport}
            className="st-hand inline-flex min-h-[2.75rem] w-full items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75"
          >
            Export PNG
          </button>
          {pattern.saveStatus === "failed" ? (
            <p role="alert" className="text-xs">
              This draft could not be saved on this device. Your pattern is still here; Export PNG keeps a copy.
            </p>
          ) : null}
          {pattern.saveStatus === "saved" ? (
            <p role="status" className="text-xs text-[var(--st-ink-soft)]">
              Draft saved on this device.
            </p>
          ) : null}
          {exportFailed ? (
            <p role="alert" className="text-xs">
              The PNG could not be created.
            </p>
          ) : null}
        </section>
      </div>
    </ProgramWindow>
  );
}