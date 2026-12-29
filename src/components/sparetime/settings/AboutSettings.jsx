import PixelWindowMark from "@/components/sparetime/PixelWindowMark";

const FACTS = [
  ["What it’s for", "Writing something down, making something small, playing a round, or having the radio on. There is nothing to keep up with here."],
  ["The window", "The valley at home keeps the same hours as your clock. The mast on the hill belongs to Alder Street, where Signal Room is."],
  ["Your things", "Your notes, drawings and patterns stay in this browser. Sparetime never sends them anywhere."],
  ["The lettering", "Anybody, and Atkinson Hyperlegible Next, which was drawn to be easy to read."],
];

/** Settings > About: what Sparetime is. */
export default function AboutSettings() {
  return (
    <>
      <div className="flex items-center gap-4">
        <PixelWindowMark size={56} className="shrink-0" />
        <div className="min-w-0">
          <h3 className="st-settings-legend">Sparetime</h3>
          <p>A quiet little computer for spare moments.</p>
        </div>
      </div>
      {FACTS.map(([title, text]) => (
        <div key={title}>
          <h3 className="st-settings-legend">{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </>
  );
}
