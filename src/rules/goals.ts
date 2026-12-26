/*
 * The goal line (plan 03): always one goal on screen, the first in content/forest/goals.json that isn't done.
 * A goal whose check the game doesn't have yet is skipped until it does.
 * Plain TypeScript, no Phaser or DOM.
 */
import goalsJson from "../../content/forest/goals.json";
import type { SaveData } from "../state/save";
import { spirits, type Line } from "./content";
import { rarityOf } from "./wild";

export type Goal = { id: string; done: string; at?: string; line: Line };
export const GOALS = goalsJson.goals as Goal[];

/** The book's pages: your kitten and every spirit that can be met in the wild. */
export function bookPages(save: Pick<SaveData, "kitten">): string[] {
  return [save.kitten, ...Object.keys(spirits).filter((id) => rarityOf(id))];
}

type Check = (s: SaveData) => boolean;
export const GOAL_CHECKS: Record<string, Check> = {
  aloy: (s) => s.flags.aloy,
  caught: (s) => Object.entries(s.book).some(([id, b]) => id !== s.kitten && b.caught > 0),
  hunted: (s) => s.flags.hunted,
  jeongho: (s) => s.flags.jeongho,
  slept: (s) => s.flags.slept,
  night: (s) => s.flags.night,
  /** Somebody on the team or in the jars is a grown form (something grows into it). */
  grown: (s) => [...s.team, ...s.jars].some((m) => Object.values(spirits).some((sp) => sp.evolvesTo === m.id)),
  book: (s) => bookPages(s).every((id) => (s.book[id]?.caught ?? 0) > 0),
};

/** The goal to show now, or undefined when every goal the game knows is done. */
export function currentGoal(save: SaveData, goals: Goal[] = GOALS, checks: Record<string, Check> = GOAL_CHECKS): Goal | undefined {
  return goals.find((g) => checks[g.done] && !checks[g.done](save));
}
