import Thing from "@/components/sparetime/plot/Thing";
import { Board } from "@/components/sparetime/plot/Wood";
import { goalsOf } from "@/lib/plot-guide";

/** What there is to do, in the order it helps to do it, with how far you've got. None of it has to be done. */
export default function Goals({ w, touching, onBack }) {
  const goals = goalsOf(w.mode);
  const now = goals[w.learnt];
  const parts = [...new Set(goals.map(({ part }) => part))];
  return (
    <Board name="Goals" says={now ? `${Math.min(w.learnt, goals.length)} of ${goals.length} done. There’s no hurry, and none of it has to be done.` : "All done. The rest is up to you."} onBack={onBack}>
      <div className="st-plot-goals">
        {now ? (
          <section className="st-well st-plot-now">
            <Thing id={now.id} />
            <div><h3>{now.title}</h3><p>{now[touching ? "thumbs" : "how"]}</p></div>
          </section>
        ) : null}
        <div className="st-plot-parts" style={{ "--many": parts.length }}>
          {parts.map((part) => (
            <section key={part}>
              <h3>{part}</h3>
              <ul>
                {goals.map((goal, i) => (goal.part === part ? (
                  <li key={goal.title} aria-current={i === w.learnt ? "step" : undefined} data-done={i < w.learnt ? "true" : undefined}><i aria-hidden="true" />{goal.title}{i < w.learnt ? <span className="sr-only">, done</span> : null}</li>
                ) : null))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </Board>
  );
}
