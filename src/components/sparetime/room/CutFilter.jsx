/** How lettering is cut into wood, once to a room: `.st-cut` and Cut use it. `u` is half a drawn pixel, so the cut is as deep as the room is large. */
export default function CutFilter({ u }) {
  return (
    <svg width="0" height="0" aria-hidden="true" className="absolute">
      {/* Lettering cut into whatever it lies on: a dark floor the grain shows through, shade under the upper edge, a lit slope at the foot, and light on the lip below. */}
      <filter id="st-cut" x="-4%" y="-20%" width="108%" height="150%" colorInterpolationFilters="sRGB">
        <feOffset in="SourceAlpha" dx={0.4 * u} dy={1.1 * u} result="d" /><feOffset in="SourceAlpha" dy={-0.9 * u} result="u" /><feOffset in="SourceAlpha" dx={0.1 * u} dy={1.15 * u} result="l" />
        <feFlood floodColor="#0b0b0b" floodOpacity=".82" /><feComposite in2="SourceAlpha" operator="in" result="floor" />
        <feFlood floodColor="#8a8a8a" floodOpacity=".34" /><feComposite in2="SourceAlpha" operator="in" /><feComposite in2="u" operator="out" result="slope" />
        <feFlood floodColor="#000" floodOpacity=".95" /><feComposite in2="SourceAlpha" operator="in" /><feComposite in2="d" operator="out" result="shade" />
        <feFlood floodColor="#fff" floodOpacity=".62" /><feComposite in2="l" operator="in" /><feComposite in2="SourceAlpha" operator="out" result="light" />
        <feMerge><feMergeNode in="light" /><feMergeNode in="floor" /><feMergeNode in="slope" /><feMergeNode in="shade" /></feMerge>
      </filter>
    </svg>
  );
}
