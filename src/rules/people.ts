/*
 * The people on the road (plan 03 step 5): who is out, who sees you, the spirits they bring, what the first win
 * brings, and the herb woman's rumours. Plain TypeScript: no Phaser, no DOM; random choices take an `rng`.
 */
import peopleJson from "../../content/forest/people.json";
import type { Line } from "./content";
import type { Rng } from "./engine";
import type { Foe } from "./shrine";
import { BAG } from "./bag";

export type Shout = Line & { stance: "block" | "dodge" | "counter" };
export type Prize = { riceballs?: number; opens?: string; rumour?: boolean; taffy?: boolean };
export type Person = {
  name: Line; when: "evening" | "night"; where: string; team: [string, number][]; prize: Prize;
  call: Line; meet: Line; ask: Line; now: Line; later: Line; laterReply: Line; start: Line;
  youWin: Line; gift: Line; youLose: Line; again: Line; againYouWin: Line; againYouLose: Line;
  idle: Line[]; shouts: Shout[];
};
/** wins and matches so far; up for a match; met: they've said hello (the meet line comes once). */
export type PersonState = { wins: number; fights: number; ready: boolean; met: boolean };

export const PEOPLE = peopleJson.people as unknown as Record<string, Person>;
export const RUMOURS = peopleJson.rumours as Record<string, Line>;

export const ROAD = {
  /** How far in front of them they see you, in tiles, and how far to either side of their line. */
  sight: 4,
  side: 0,
  bag: BAG.carry,
};

export type Dir = "up" | "down" | "left" | "right";
const AHEAD: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** True if you stand within four tiles in front of them, on their line. */
export function inSight(p: { x: number; y: number; dir: Dir }, you: { x: number; y: number }): boolean {
  const [dx, dy] = AHEAD[p.dir];
  const ahead = (you.x - p.x) * dx + (you.y - p.y) * dy;
  const side = Math.abs((you.x - p.x) * dy) + Math.abs((you.y - p.y) * dx);
  return ahead >= 1 && ahead <= ROAD.sight && side <= ROAD.side;
}

export const stateOf = (states: Record<string, PersonState>, id: string): PersonState => (states[id] ??= { wins: 0, fights: 0, ready: true, met: false });

/** Out at this time of day and up for a match (until a match, then again after the next bowl of soup). */
export function upForIt(states: Record<string, PersonState>, id: string, time: "evening" | "night"): boolean {
  return PEOPLE[id].when === time && stateOf(states, id).ready;
}

/** Their spirits: as listed, or one level below your best if that's higher. */
export function personTeam(id: string, best: number): Foe[] {
  return PEOPLE[id].team.map(([sid, level]) => ({ id: sid, level: Math.max(level, best - 1) }));
}

/** A match is over: they want a rest until your next bowl of soup. Returns true if it was the first win. */
export function afterMatch(states: Record<string, PersonState>, id: string, won: boolean): boolean {
  const s = stateOf(states, id);
  s.fights += 1;
  s.ready = false;
  if (!won) return false;
  s.wins += 1;
  return s.wins === 1;
}

/** A bowl of soup (or a night's sleep): everyone is up for another. */
export function restAll(states: Record<string, PersonState>): void {
  for (const s of Object.values(states)) s.ready = true;
}

/** The herb woman's rumour: a patch, never the one she told last; the clearing only once it's open. */
export function pickRumour(last: string | undefined, clearingOpen: boolean, rng: Rng): string {
  const ids = Object.keys(RUMOURS).filter((k) => k !== last && (clearingOpen || k !== "clearing"));
  return ids[Math.floor(rng() * ids.length)];
}

/** Rice balls into the bag, never more than five. Returns how many went in. */
export function addRiceBalls(bag: { riceBalls: number }, n: number): number {
  const room = Math.max(0, ROAD.bag - bag.riceBalls);
  const got = Math.min(room, n);
  bag.riceBalls += got;
  return got;
}
