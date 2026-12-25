/*
 * 정호 at the shrine (plan 02): a 두꺼비 at 8, then the kitten that beats yours at 9, played properly, with shouts.
 * Once you've beaten him he's always up for one more, and both his spirits come at your best level.
 * Plain TypeScript.
 */
import { counterpick } from "./content";
import type { Member } from "./wild";

export const SHRINE = { toad: { id: "dukkeobi", level: 8 }, kittenLevel: 9, minTeam: 2 };

export type Foe = { id: string; level: number };

/** Your best level, team and jars together. */
export function bestLevel(team: Member[], jars: Member[] = []): number {
  return Math.max(1, ...team.map((m) => m.level), ...jars.map((m) => m.level));
}

/** His two spirits, in the order they come out. */
export function jeonghoTeam(kitten: string, beaten: boolean, best: number): Foe[] {
  return [
    { id: SHRINE.toad.id, level: beaten ? best : SHRINE.toad.level },
    { id: counterpick[kitten], level: beaten ? best : SHRINE.kittenLevel },
  ];
}

/** "Just the two of you?": he wants you to bring friends from the forest first. */
export function readyForJeongho(team: Member[]): boolean {
  return team.length >= SHRINE.minTeam;
}
