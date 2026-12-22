/**
 * The viewfinder's frame: a dark display sized to the space the Workspace
 * gives the program, at the processed image's aspect ratio. When the camera
 * is off it may grow to fit its message, and shows a quiet inner frame.
 */
export default function ViewfinderBox({ size, ratio, inactive = false, children }) {
  let style;
  if (!size) style = { width: "100%", aspectRatio: String(ratio) };
  else if (inactive) style = { width: size.width, minHeight: size.height };
  else style = { width: size.width, height: size.height };

  return (
    <div
      style={style}
      data-inactive={String(inactive)}
      className="st-viewfinder relative flex max-w-full shrink-0 items-center justify-center overflow-hidden"
    >
      {children}
    </div>
  );
}