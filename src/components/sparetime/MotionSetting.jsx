import { useSparetime } from "@/components/sparetime/SparetimeProvider";

export default function MotionSetting() {
  const { reduceMotion, reduceMotionIsExplicit, setReduceMotion } = useSparetime();

  return (
    <div className="p-2">
      <label className="flex items-start gap-2 p-1">
        <input
          type="checkbox"
          checked={reduceMotion}
          onChange={(event) => setReduceMotion(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--st-ink)]"
        />
        <span>
          <span className="block text-sm">Reduce motion</span>
          <span className="mt-1 block text-xs leading-snug text-[var(--st-ink-soft)]">
            {reduceMotionIsExplicit ? "Saved in this browser." : "Following your system setting."}
          </span>
        </span>
      </label>
    </div>
  );
}