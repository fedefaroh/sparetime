import Sheet from "@/components/sparetime/bulletin/Sheet";
import { PRIVACY, RULES, YOUNGEST } from "@/lib/bulletin-rules";

export function HouseRules() {
  return (
    <Sheet title="House rules" lead={`Bulletin is a shared wall, and it stays pleasant because people keep it that way. You need to be ${YOUNGEST} or older to join with an account.`} parts={RULES}>
      <p className="border-t border-[var(--st-line)] pt-3 text-[15px] leading-relaxed">If something breaks these, open <strong className="font-semibold">More</strong> under it and report it. It may be taken down, and someone who keeps doing it may be paused, for a day or for good. If a pin of yours comes down, you’ll see that it did.</p>
    </Sheet>
  );
}
export function Privacy() {
  return <Sheet title="What Bulletin keeps" lead="In plain words, what is kept, who can see it, and how to make it go away." parts={PRIVACY} />;
}
