import { useEffect, useState } from "react";
import { Hour } from "@/components/sparetime/bulletin/Drawn";
import Keys from "@/components/sparetime/making/Keys";
import PegLine from "@/components/sparetime/making/PegLine";
import Recovery from "@/components/sparetime/making/Recovery";
import Tool from "@/components/sparetime/making/Tool";
import PixelCanvas from "@/components/sparetime/pixeldraw/PixelCanvas";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useMakingKeys } from "@/hooks/useMakingKeys";
import { drawStudio, planStudio } from "@/lib/drawing-room";
import { drawEraser, drawFold, drawInk, drawPencil } from "@/lib/making-pieces";
import { exportDrawingPng } from "@/lib/pixel-draw-math";
import { clearDrawing, endStroke, loadDraft, newPage, redo, retryLoad, startNewDrawing, takeDown, undo, usePixelDraw } from "@/lib/pixel-draw-store";
import { keySound, paperSound } from "@/lib/system-sounds";

// What's on the bench: what it's called, the word cut in the edge under it, its letter on a keyboard, and how it's drawn.
const TOOLS = [
  { id: "pencil", name: "Pencil", label: "Pencil", keys: "P", draw: drawPencil },
  { id: "eraser", name: "Eraser", label: "Eraser", keys: "E", draw: drawEraser },
  { id: "ink", name: "Ink, fills a shape", label: "Ink", keys: "I", draw: drawInk },
];
const cellsOf = (text) => Uint8Array.from(text, Number);

/**
 * Pixel Draw: the art room of the valley's school. The page is on the easel, finished drawings are pegged up to dry, and the
 * pencil, eraser, ink and a folded sheet are on the bench. Where everything stands is in drawing-room.js, and what's kept in
 * pixel-draw-store.js. Leaving in the middle of a stroke keeps the marks already made.
 */
export default function PixelDrawProgram() {
  const closeProgram = useCloseProgram();
  const draw = usePixelDraw();
  useEffect(() => {
    loadDraft();
    return () => endStroke();
  }, []);
  return (
    <Room programId="pixel-draw" title="Pixel Draw" planOf={planStudio} draw={drawStudio} foot={false} onClose={closeProgram}>
      {({ plan, place, part }) => (draw.phase === "idle" ? null : (
        <Hour.Provider value={part}>
          <div className="st-vera st-making" data-shape={plan.shape} data-tight={plan.tight || undefined}>
            {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
            {draw.phase === "unreadable"
              ? <Recovery noun="drawing" raw={draw.raw} style={place(plan.notice)} onRetry={retryLoad} onNew={startNewDrawing} />
              : <Easel draw={draw} plan={plan} place={place} />}
          </div>
        </Hour.Provider>
      ))}
    </Room>
  );
}

function Easel({ draw, plan, place }) {
  const [tool, setTool] = useState("pencil");
  const [fold, setFold] = useState(false);
  const [said, setSaid] = useState("");
  const blank = !draw.cells.some(Boolean);
  const pick = (id) => { keySound(); setTool(id); };
  const turn = () => { keySound(); setFold(!fold); };
  const move = (does, torn) => () => { const problem = does(); setSaid(problem); if (!problem) paperSound(torn); };
  const step = (does) => () => { keySound(); setSaid(""); does(); };
  useMakingKeys({ letters: { p: () => pick("pencil"), e: () => pick("eraser"), i: () => pick("ink"), m: turn }, undo: step(undo), redo: step(redo) });
  const save = async () => setSaid((await exportDrawingPng(draw.cells)) ? "" : "The picture couldn’t be made.");
  const trouble = said || (draw.saveStatus === "failed" ? "This device isn’t saving. Your drawing is still here, and Save keeps a copy." : "");
  return (
    <>
      <PixelCanvas cells={draw.cells} version={draw.version} tool={tool} fold={fold} style={place(plan.page)} />
      <PegLine plan={{ ...plan, lines: plan.lines.length }} place={place} pieces={draw.line} cellsOf={cellsOf} noun="drawing" onTake={(text) => move(() => takeDown(text))()} />
      <div role="group" aria-label="On the bench">
        {TOOLS.map((item, i) => <Tool key={item.id} {...item} plan={plan} place={place} box={plan.things[i]} held={tool === item.id} onPick={() => pick(item.id)} />)}
        <Tool name="Mirror, the same on both halves" label="Mirror" keys="M" draw={drawFold} plan={plan} place={place} box={plan.things[3]} held={fold} onPick={turn} />
      </div>
      <Keys
        label="The page" style={place(plan.keys)}
        keys={[
          { name: "Undo", off: !draw.canUndo, does: step(undo) },
          { name: "Redo", off: !draw.canRedo, does: step(redo) },
          { name: "Clear", says: "Clear the page", off: blank, does: step(clearDrawing) },
          { name: "New", says: "New page, and peg this one on the line", off: blank, does: move(newPage, true) },
          { name: "Save", says: "Save as a picture", off: blank, does: save },
        ]}
      />
      {trouble ? <p role="alert" className="st-vera-unsaved">{trouble}</p> : null}
    </>
  );
}
