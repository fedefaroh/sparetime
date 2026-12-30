/** How it stands, on the table under the well. */
export default function Says({ plan, place, big, small, children }) {
  return <div role="status" className="st-dice-says" data-words={typeof big === "string" || undefined} style={place(plan.says)}>{big ? <b>{big}</b> : null}{small || children ? <p>{small}{children}</p> : null}</div>;
}
