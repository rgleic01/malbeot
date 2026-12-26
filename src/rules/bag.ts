/*
 * Rice balls (주먹밥, plan 03 step 7): the only item. You carry five and give them from a spirit's page outside fights:
 * half its health back and five breath for every move, and it settles an upset stomach. Plain TypeScript.
 */
import { moves } from "./content";
import { breathMax } from "./engine";
import { maxHp, type Member } from "./wild";

export const BAG = { carry: 5, health: 0.5, breath: 5 };

export type Fed = "gave" | "notHungry" | "none";

/** Would a rice ball do it any good? */
export function hungry(m: Member): boolean {
  if (m.hp < maxHp(m) || m.trouble === "stomach") return true;
  return Object.entries(m.breath ?? {}).some(([id, n]) => n < breathMax(moves[id]));
}

/** Give it a rice ball from the bag, if there's one and it would help. */
export function feed(m: Member, bag: { riceBalls: number }): Fed {
  if (bag.riceBalls <= 0) return "none";
  if (!hungry(m)) return "notHungry";
  bag.riceBalls -= 1;
  m.hp = Math.min(maxHp(m), m.hp + Math.floor(maxHp(m) * BAG.health));
  for (const id of Object.keys(m.breath ?? {})) m.breath![id] = Math.min(breathMax(moves[id]), m.breath![id] + BAG.breath);
  if (m.trouble === "stomach") m.trouble = null;
  return "gave";
}
