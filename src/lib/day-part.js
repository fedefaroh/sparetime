// The four parts of the day. They light the view at home and choose the greeting. No React.
export const DAY_PARTS = ["morning", "day", "evening", "night"];

export const GREETINGS = {
  morning: "Good morning.",
  day: "Good afternoon.",
  evening: "Good evening.",
  night: "Still up?",
};

/** Morning 5 to 11, day to 17, evening to 21, then night. */
export function dayPart(date) {
  const hour = date.getHours();
  if (hour < 5 || hour >= 21) return "night";
  if (hour < 11) return "morning";
  return hour < 17 ? "day" : "evening";
}
