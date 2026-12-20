// One catalog for every screen size: stable id, display name, local icon asset
// and availability. The reserved positions keep this order as the grid reflows.
export const RESERVED_PROGRAMS = [
  { id: "notes", name: "Notes", icon: "/icons/notes.svg" },
  { id: "camera", name: "Camera", icon: "/icons/camera.svg" },
  { id: "internet", name: "Internet", icon: "/icons/internet.svg" },
  { id: "calculator", name: "Calculator", icon: "/icons/calculator.svg" },
  { id: "clock", name: "Clock", icon: "/icons/clock.svg" },
  { id: "calendar", name: "Calendar", icon: "/icons/calendar.svg" },
  { id: "pixel-draw", name: "Pixel Draw", icon: "/icons/pixel-draw.svg" },
  { id: "radio", name: "Radio", icon: "/icons/radio.svg" },
  { id: "video", name: "Video", icon: "/icons/video.svg" },
  { id: "tic-tac-toe", name: "Tic-Tac-Toe", icon: "/icons/tic-tac-toe.svg" },
];

export const MORE_PROGRAMS = {
  id: "more-programs",
  name: "More Programs",
  icon: "/icons/more-programs.svg",
};

const SETTINGS_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 16 16' shape-rendering='crispEdges'>" +
  "<g fill='none' stroke='#12110f' stroke-width='1'><path d='M2 4.5h12M2 8.5h12M2 12.5h12'/></g>" +
  "<g fill='#fbf8f0' stroke='#12110f' stroke-width='1'><path d='M4.5 3.5h2v2h-2zM9.5 7.5h2v2h-2zM5.5 11.5h2v2h-2z'/></g>" +
  "</svg>";

export const SETTINGS_PROGRAM = {
  id: "settings",
  name: "Settings",
  icon: `data:image/svg+xml,${encodeURIComponent(SETTINGS_SVG)}`,
};

// Shown on the desktop only with development test access.
export const TEST_ACCESS_PROGRAMS = [
  { id: "mothlight", name: "Mothlight", icon: "/icons/mothlight.svg" },
  { id: "photo-booth", name: "Photo Booth", icon: "/icons/photo-booth.svg" },
  { id: "pattern-maker", name: "Pattern Maker", icon: "/icons/pattern-maker.svg" },
  { id: "last-kick", name: "Last Kick", icon: "/icons/last-kick.svg" },
];

export const TEST_PROGRAM = {
  id: "window-test",
  name: "Window Test",
  icon: "/icons/window-test.svg",
};