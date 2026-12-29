import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Notes from "@/components/sparetime/highstreet/Notes";
import Panel from "@/components/sparetime/highstreet/Panel";
import Picture from "@/components/sparetime/highstreet/Picture";
import Purses from "@/components/sparetime/highstreet/Purses";
import { useHighStreet } from "@/hooks/useHighStreet";
import { clockWords, newsLine } from "@/lib/high-street-talk";

/** One day on the street, from wherever it was left. */
export default function Street({ game, held, onKeep, onOver, onAgain, onSetup, onHow, onPlace, onBook }) {
  const { reduceMotion } = useSparetime();
  const { view, scene, fast, press, pressPlace, hurry } = useHighStreet(game, { still: reduceMotion, held, onKeep, onOver });
  const point = (at) => {
    scene.hot = at;
    if (at !== null) scene.follow(at, !reduceMotion);
  };
  // 1 to 9 press the choices in order.
  const onKeyDown = (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || !/^[1-9]$/.test(event.key)) return;
    const act = view.acts?.[Number(event.key) - 1];
    if (!act) return;
    event.preventDefault();
    press(act.value);
  };
  return (
    <section data-street aria-label="High Street" tabIndex={-1} onKeyDown={onKeyDown} className="st-street">
      <div className="st-street-hour">
        <b>{clockWords(game)}</b>
        <p>{newsLine(game)}</p>
        {view.ended ? null : <button type="button" onClick={onSetup} className="st-hand st-button st-button-quiet">New street</button>}
      </div>
      <Picture scene={scene} onPlace={(at) => pressPlace(at) || onPlace(at)} label="The town: High Street and Station Road, two rows of shops each, with the railway between them, the town clock at one end and the bus stop at the other. Every shop is listed below." />
      <div className="st-street-under">
        <Panel g={game} view={view} fast={fast} onPress={press} onPoint={point} onHurry={hurry} onAgain={onAgain} onSetup={onSetup} />
        <Purses g={game} table={view.table} winners={view.winners} onBook={onBook} />
      </div>
      <p role="status" className="sr-only">{view.say}</p>
      <Notes g={game} onHow={onHow} onPlace={onPlace} />
    </section>
  );
}
