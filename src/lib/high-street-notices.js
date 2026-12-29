// What's pinned on the noticeboard at the end of Station Road. A saved street keeps them by number, so new ones go at the end.
export const NOTICES = [
  { say: "Your purse has turned up, behind the piano in the tea rooms.", money: 15 },
  { say: "First prize, large marrow: yours. Nobody’s more surprised than the marrow.", money: 20 },
  { say: "Wanted, somebody to sit with a parrot. You were nearest.", money: 10 },
  { say: "The library would like its book back, and nine years’ fines.", money: -12 },
  { say: "The window cleaner’s been. £3 for every shop you have.", each: -3 },
  { say: "Street collection today, and you’re the one with the tin. £5 from everybody.", all: 5 },
  { say: "You said you’d get the teas in. £4 for everybody else.", all: -4 },
  { say: "Jack’s left his paint out. Do up a shop for half price, while he isn’t looking.", half: true },
  { say: "Vera wants a word. Go straight to the clock, and collect when you get there.", to: "clock" },
  { say: "Peg’s short of a pair of hands. Go straight to the green.", to: "green" },
  { say: "Whistling on a weekday. I heard you, and so did the horse.", money: -8 },
  { say: "Nothing today. It’s a very good drawing pin, though.", money: 0 },
];
