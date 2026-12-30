import { useCallback, useEffect, useMemo, useState } from "react";
import { Hour } from "@/components/sparetime/bulletin/Drawn";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import Keys from "@/components/sparetime/making/Keys";
import PegLine from "@/components/sparetime/making/PegLine";
import Recovery from "@/components/sparetime/making/Recovery";
import Tool from "@/components/sparetime/making/Tool";
import FromDrawing from "@/components/sparetime/pattern/FromDrawing";
import PatternPreview from "@/components/sparetime/pattern/PatternPreview";
import TileEditor from "@/components/sparetime/pattern/TileEditor";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useMakingKeys } from "@/hooks/useMakingKeys";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { isProgramLaunchable } from "@/lib/availability";
import { drawEraser, drawPencil, drawPiece, drawWay } from "@/lib/making-pieces";
import { exportPatternPng, patternPixels } from "@/lib/pattern-math";
import { clearTile, cutTile, endStroke, loadDraft, newBlock, readPegged, redo, retryLoad, setMode, startNewPattern, takeDown, undo, usePattern } from "@/lib/pattern-store";
import { loadDraft as loadDrawings, usePixelDraw } from "@/lib/pixel-draw-store";
import { drawPrint, planPrint } from "@/lib/print-room";
import { keySound, paperSound } from "@/lib/system-sounds";

const TOOLS = [
  { id: "pencil", label: "Pencil", keys: "P", draw: drawPencil },
  { id: "eraser", label: "Eraser", keys: "E", draw: drawEraser },
];
const WAYS = [
  { id: "repeat", label: "Repeat", name: "Repeat: every one the same", draw: drawWay("repeat") },
  { id: "mirror", label: "Mirror", name: "Mirror: every other one turned over", draw: drawWay("mirror") },
  { id: "rotate", label: "Rotate", name: "Rotate: each a quarter turn on", draw: drawWay("rotate") },
];
const cellsOf = (text) => { const { mode, cells } = readPegged(text); return patternPixels(cells, mode); };

/**
 * Pattern Maker: the print room beside the art room. The 8 by 8 block lies in its iron bed, and what it prints comes off the
 * roller as it's cut. A piece of a drawing can be brought over from Pixel Draw. Where everything stands is in print-room.js,
 * and what's kept in pattern-store.js.
 */
export default function PatternMakerProgram() {
  const closeProgram = useCloseProgram();
  const pattern = usePattern();
  useEffect(() => {
    loadDraft();
    loadDrawings();
    return () => endStroke();
  }, []);
  return (
    <Room programId="pattern-maker" title="Pattern Maker" planOf={planPrint} draw={drawPrint} foot={false} onClose={closeProgram}>
      {({ plan, place, part }) => (pattern.phase === "idle" ? null : (
        <Hour.Provider value={part}>
          {pattern.phase === "unreadable"
            ? <div className="st-vera st-making"><Recovery noun="pattern" raw={pattern.raw} style={place(plan.notice)} onRetry={retryLoad} onNew={startNewPattern} /></div>
            : <Bench pattern={pattern} plan={plan} place={place} />}
        </Hour.Provider>
      ))}
    </Room>
  );
}

function Bench({ pattern, plan, place }) {
  const { isInstalled } = useInstalledPrograms();
  const openFrom = useOpenFrom("pattern-maker");
  const easel = usePixelDraw();
  const [tool, setTool] = useState("pencil");
  const [choosing, setChoosing] = useState(false);
  const [look, setLook] = useState(null); // the piece in the square, printed before it's cut
  const [said, setSaid] = useState("");
  const blank = !pattern.cells.some(Boolean);
  const pixels = useMemo(() => patternPixels((choosing && look) || pattern.cells, pattern.mode), [choosing, look, pattern.cells, pattern.mode]);
  const drawings = useMemo(() => {
    const now = easel.phase === "ready" && easel.cells.some(Boolean) ? [Array.from(easel.cells).join("")] : [];
    return [...new Set([...now, ...easel.line])];
  }, [easel]);
  const away = useCallback(() => {
    setChoosing(false);
    setLook(null);
    document.querySelector('.st-making [data-from="drawing"] button')?.focus({ preventScroll: true });
  }, []);
  const pick = (id) => { keySound(); setTool(id); if (choosing) away(); };
  const move = (does, torn) => () => { const problem = does(); setSaid(problem); if (!problem) paperSound(torn); };
  const step = (does) => () => { keySound(); setSaid(""); does(); };
  useMakingKeys({ letters: choosing ? {} : { p: () => pick("pencil"), e: () => pick("eraser") }, undo: choosing ? null : step(undo), redo: choosing ? null : step(redo) });
  const save = async () => setSaid((await exportPatternPng(pixels)) ? "" : "The picture couldn’t be made.");
  const trouble = said || (pattern.saveStatus === "failed" ? "This device isn’t saving. Your pattern is still here, and Save keeps a copy." : "");
  // Escape puts the sheet away first. With none out, it leaves.
  const putAway = (event) => {
    if (event.key !== "Escape" || !choosing || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    away();
  };
  return (
    <div className="st-vera st-making" data-shape={plan.shape} data-tight={plan.tight || undefined} onKeyDown={putAway}>
      {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
      <PatternPreview pixels={pixels} box={plan.paper} print={plan.print} mode={pattern.mode} style={place(plan.paper)} />
      <div inert={choosing || undefined}>{/* under the sheet while a drawing is looked at */}
        <TileEditor cells={pattern.cells} value={tool === "pencil" ? 1 : 0} size={plan.block.w} style={place(plan.block)} />
        <Keys
          label="The block" style={place(plan.keys)}
          keys={[
            { name: "Undo", off: choosing || !pattern.canUndo, does: step(undo) },
            { name: "Redo", off: choosing || !pattern.canRedo, does: step(redo) },
            { name: "Clear", says: "Clear the block", off: choosing || blank, does: step(clearTile) },
            { name: "New", says: "New block, and peg this pattern on the line", off: choosing || blank, does: move(newBlock, true) },
            { name: "Save", says: "Save as a picture", off: choosing || blank, does: save },
          ]}
        />
      </div>
      <div inert={(choosing && plan.shape === "narrow") || undefined}>
        <PegLine plan={{ ...plan, lines: 1 }} place={place} pieces={pattern.line} cellsOf={cellsOf} noun="pattern" onTake={(text) => { move(() => takeDown(text))(); if (choosing) away(); }} />
      </div>
      <div inert={(choosing && plan.shape === "narrow") || undefined}>
        <div role="group" aria-label="Tools">
          {TOOLS.map((item, i) => <Tool key={item.id} {...item} name={item.label} plan={plan} place={place} box={plan.things[i]} held={tool === item.id} onPick={() => pick(item.id)} />)}
        </div>
        <div data-from="drawing"><Tool name="A piece of a drawing, from Pixel Draw" label="Drawing" draw={drawPiece} plan={plan} place={place} box={plan.things[2]} held={choosing} onPick={() => { if (choosing) away(); else { keySound(); setSaid(""); setChoosing(true); } }} /></div>
        <div role="group" aria-label="How the block is repeated">
          {WAYS.map((item, i) => <Tool key={item.id} {...item} plan={plan} place={place} box={plan.things[3 + i]} held={pattern.mode === item.id} onPick={() => { keySound(); setMode(item.id); }} />)}
        </div>
      </div>
      {choosing ? (
        <FromDrawing
          drawings={drawings} style={place(plan.sheet)} onLook={setLook} onClose={away}
          onCut={(piece) => { cutTile(piece); paperSound(true); away(); }}
          onDraw={isProgramLaunchable("pixel-draw") && isInstalled("pixel-draw") ? () => openFrom("pixel-draw", {}) : null}
        />
      ) : null}
      {trouble ? <p role="alert" className="st-vera-unsaved">{trouble}</p> : null}
    </div>
  );
}
