import { dayText } from "@/components/sparetime/nightdrive/Earlier";
import { Pick } from "@/components/sparetime/nightdrive/PartTiles";
import Print from "@/components/sparetime/nightdrive/Print";
import { exportMessage, savePhotoPng } from "@/lib/camera-image";
import { showTones } from "@/lib/night-drive-light";
import { printFile, printWords, unpack } from "@/lib/night-drive-prints";

/** Downloads one as a picture three times the size, with nothing on it but the photograph. Resolves to what to say. */
async function download(print) {
  try {
    const picture = await unpack(print);
    const canvas = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height });
    showTones(canvas.getContext("2d"), picture);
    return exportMessage(await savePhotoPng(canvas, printFile(print)), "photograph");
  } catch {
    return "This one is damaged, so there’s no picture to save.";
  }
}

/** The one you're looking at, large. */
export function BigPrint({ print }) {
  return print ? <Print key={print.id} print={print} label={`${print.name}, photographed. ${printWords(print)}`} className="st-night-print" /> : <p className="text-[15px] text-[#f3f3f3]">No photographs yet.</p>;
}

/** The photographs you've kept, and what can be done with the one that's `seen`. `gone` is one you've just let go. */
export default function Photographs({ prints, seen, gone, onSee, onLetGo, onPutBack, onSetUp, onSay }) {
  return (
    <>
      <div className="st-night-line">
        <p className="min-w-0 text-[15px]">{seen ? <><b className="font-semibold">{seen.name}.</b> {printWords(seen)} {dayText(seen.at)}.</> : "None left."}</p>
        <div className="st-night-steps">
          {gone ? <button type="button" onClick={onPutBack} className="st-hand st-button">Put it back</button> : null}
          {seen ? <button type="button" onClick={() => onLetGo(seen)} className="st-hand st-button">Let it go</button> : null}
          {seen && onSetUp ? <button type="button" onClick={() => onSetUp(seen)} className="st-hand st-button">Set it up again</button> : null}
          {seen ? <button type="button" onClick={async () => onSay(await download(seen))} className="st-hand st-button st-button-primary">Save as a picture</button> : null}
        </div>
      </div>
      <div role="group" aria-label="Photographs" className="st-night-tiles st-night-prints">
        {prints.map((print) => <Pick key={print.id} on={print.id === seen?.id} label={`${print.name}. ${printWords(print)} ${dayText(print.at)}`} onClick={() => onSee(print.id)} picture={<Print print={print} />} />)}
      </div>
    </>
  );
}
