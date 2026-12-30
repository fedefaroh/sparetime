// Bulletin's house rules and what it keeps, in plain words, and the reasons for reporting.
// These pages say what the code does. When the code changes, they change with it.
export const YOUNGEST = 13;

export const RULES = [
  ["Be kind", "Talk to people as if they were at your table. No threats, no cruelty, no going after someone for who they are."],
  ["Keep it fit for everyone", "Nothing sexual, nothing gory, and nothing that encourages someone to hurt themselves or anyone else. That goes for drawings too."],
  ["Keep private things private", "Don’t put up anyone’s address, phone number, email, workplace or secrets. Not even your own."],
  ["Be yourself, or make someone up", "An invented name is welcome. Pretending to be a real person isn’t."],
  ["Leave the selling outside", "No ads, no chain letters, and not the same pin over and over."],
  ["Nothing against the law", "If you couldn’t pin it up in a library, it doesn’t go up here."],
];

export const REASONS = [
  { id: "unkind", label: "It’s unkind or threatening" },
  { id: "unsafe", label: "It isn’t fit for everyone" },
  { id: "private", label: "It shares someone’s private information" },
  { id: "pretending", label: "They’re pretending to be someone" },
  { id: "danger", label: "Someone may be in danger" },
  { id: "selling", label: "It’s selling something, or repeating" },
  { id: "other", label: "Something else" },
];
export const isReason = (id) => REASONS.some((reason) => reason.id === id);
export const reasonLabel = (id) => REASONS.find((reason) => reason.id === id)?.label ?? "Something else";

export const PRIVACY = [
  ["Without an account", "Everything you do on Bulletin stays in this browser. Nothing is sent anywhere, and nobody else can see it."],
  ["With an account, what everyone can see", "Your handle, display name and picture, everything you put on your page, your pins and answers, and who you follow and who follows you. Everyone on Bulletin can read these."],
  ["What nobody else on Bulletin sees", "Your pocket, who you’ve blocked, and your email."],
  ["What is kept to make it work", "Your email and password are looked after by Base44, which Sparetime is built on. Bulletin also keeps when you last visited, so it can show you where you left off, and the reports you make."],
  ["Reports", "A report goes to whoever runs Sparetime, with a copy of the words you reported. The person you report is never told who did it, and the desk where reports are read doesn’t show it either."],
  ["Who can open the records", "Whoever runs Sparetime can open the records behind Bulletin, as with any website. That’s for fixing something that’s broken, or keeping someone safe."],
  ["What isn’t done", "No ads, no selling what you write, and no ranking of what you read. Nothing here is used to work out what you like."],
  ["Leaving", "Take down any pin or answer whenever you like. Deleting your account, in Settings under You, deletes your page, pins, answers, pocket, follows, blocks and reports."],
];
