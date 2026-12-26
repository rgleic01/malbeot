// The two settings in the Esc menu (plan 03): how fast people talk, and when the written words of a spoken line
// (a shout, a clue) appear. Kept in the save, so each player has their own: bindSettings(save.settings) when a save
// is loaded, and every change is written into that object.
import { setTalkSpeed } from "../audio/speech";

export type WordsWhen = "now" | "second" | "ask";
export const TALK_SPEEDS = [0.75, 0.85, 1] as const;
export const WORDS_WHEN: WordsWhen[] = ["now", "second", "ask"];
export type Settings = { speed: number; words: WordsWhen };

const HARD_KEY = "malbeot-hard";
let current: Settings = { speed: 1, words: localStorage.getItem(HARD_KEY) === "1" ? "ask" : "second" };

export const settings = (): Settings => current;

/** Uses this save's settings from now on (the same object, so changes land in the save). */
export function bindSettings(s: Settings): void {
  current = s;
  setTalkSpeed(s.speed);
}

export function changeSettings(change: Partial<Settings>): void {
  Object.assign(current, change);
  setTalkSpeed(current.speed);
  localStorage.setItem(HARD_KEY, current.words === "ask" ? "1" : "0");
}

/** How long after a line starts its words appear; undefined = only when asked (H). */
export function wordsDelay(): number | undefined {
  return current.words === "now" ? 0 : current.words === "second" ? 1000 : undefined;
}
