export const PRESENCE_PAGES = [
  "home",
  "quick",
  "history",
  "wallets",
  "partners",
  "transfers",
  "profile",
  "help",
  "other",
] as const;

export type PresencePage = (typeof PRESENCE_PAGES)[number];
