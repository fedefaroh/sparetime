/** A filled dot for each goal, a crossed one for each miss, and an empty one for each still to come. */
export default function Dots({ kicks, left }) {
  return (
    <span aria-hidden="true" className="st-sport-dots">
      {kicks.map((goal, index) => <i key={index} data-in={goal ? "true" : undefined}>{goal ? "" : "×"}</i>)}
      {Array.from({ length: left }, (_, index) => <i key={`left-${index}`} data-left="true" />)}
    </span>
  );
}
