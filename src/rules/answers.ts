/*
 * The answer log (plan 03): for every clue, shout and name, quietly keep how often it was heard, got right, got wrong,
 * and answered with English showing. Nothing reads it yet; plan 05 chooses lines from it. Plain TypeScript.
 */
import type { AnswerCount } from "../state/save";

export type Answer = "right" | "wrong" | "heard";

export function logAnswer(log: Record<string, AnswerCount>, key: string, answer: Answer, english: boolean): void {
  const c = (log[key] ??= { heard: 0, right: 0, wrong: 0, en: 0 });
  c.heard += 1;
  if (answer === "right") c.right += 1;
  if (answer === "wrong") c.wrong += 1;
  if (english) c.en += 1;
}

export const clueKey = (ko: string) => `clue|${ko}`;
export const shoutKey = (ko: string) => `shout|${ko}`;
export const nameKey = (id: string) => `name|${id}`;
