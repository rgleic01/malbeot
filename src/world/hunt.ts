/*
 * The sound hunt (소리 사냥): press F by tall grass, three spots rustle alike, and a clue says where the one you want is
 * hiding. Pick right and the chain grows; pick wrong and it's an ordinary fight and the chain drops by one, never to
 * zero. Clues grow with the chain (content/forest/clues.json, $comment):
 *   0–2: one "where" line.  3–5: a "who" line, then a "where" line.
 *   6 and up: two of the three spots are by the same landmark and hold different spirits; those two show their sound
 *   words, so the "who" line tells them apart.
 * Plain TypeScript, random source passed in.
 */
import type { Line } from "../rules/content";
import type { Rng } from "../rules/engine";
import { patchLevels, type Time } from "../rules/night";
import { pickRustler, rareChance, wildSpirits, type Rustler } from "../rules/wild";
import type { Landmark, Patch } from "./forest";

/** key: the words that decide the line, as written in ko (plan 03); lit when the clue is shown again after a pick. */
export type ClueLine = Line & { from: number; key?: string[] };
export type Clues = { where: Record<string, ClueLine[]>; who: Record<string, ClueLine[]> };

export type HuntSpot = { x: number; y: number; who: Rustler; landmark: Landmark; target: boolean; showWord: boolean; patch: string };
export type Hunt = { spots: HuntSpot[]; clue: { who?: ClueLine; where: ClueLine }; target: HuntSpot };

const cheb = (a: [number, number], b: [number, number]) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** A line whose `from` is at or below the chain, never the one used last time if there is another. */
export function pickClue(list: ClueLine[] | undefined, chain: number, rng: Rng, last?: string): ClueLine | undefined {
  const open = (list ?? []).filter((l) => l.from <= chain);
  const fresh = open.filter((l) => l.ko !== last);
  const from = fresh.length ? fresh : open;
  return from.length ? from[Math.floor(rng() * from.length)] : undefined;
}

/** Grass tiles of the patch, nearest the landmark first, leaving out tiles taken or too close to you. */
function nearLandmark(patch: Patch, at: [number, number], you: [number, number], taken: [number, number][]): [number, number][] {
  return patch.tiles
    .map((k) => k.split(",").map(Number) as [number, number])
    .filter((t) => cheb(t, you) >= 2 && taken.every((u) => cheb(t, u) >= 2))
    .sort((a, b) => cheb(a, at) - cheb(b, at) || Math.hypot(a[0] - at[0], a[1] - at[1]) - Math.hypot(b[0] - at[0], b[1] - at[1]));
}

/** Plans a hunt in this patch. `last` holds the clue lines used last time, so they aren't repeated straight away. */
export function planHunt(patch: Patch, you: [number, number], chain: number, clues: Clues, rng: Rng, last: { who?: string; where?: string } = {}, time: Time = "evening"): Hunt | undefined {
  const marks = Object.entries(patch.landmarks) as [Landmark, [number, number]][];
  if (marks.length < 3) return undefined;
  const levels = patchLevels(patch.levels, time);
  const pool = wildSpirits(time);
  const roll = () => ({ ...pickRustler(levels, chain, rng, pool), rare: false });
  // Who the clue is about.
  const targetWho = roll();
  // Shuffle the landmarks; the target sits by the first.
  const order = [...marks].sort(() => rng() - 0.5);
  const pair = chain >= 6;
  const taken: [number, number][] = [];
  const spots: HuntSpot[] = [];
  const place = (landmark: Landmark, at: [number, number], who: Rustler, target: boolean, showWord: boolean) => {
    const tile = nearLandmark(patch, at, you, taken)[0];
    if (!tile) return false;
    taken.push(tile);
    spots.push({ x: tile[0], y: tile[1], who, landmark, target, showWord, patch: patch.id });
    return true;
  };
  if (!place(order[0][0], order[0][1], targetWho, true, pair)) return undefined;
  // Decoys are always someone else, so "a different one came out" is true. At 6 and up one shares the target's
  // landmark; otherwise each has its own.
  const other = (): Rustler => {
    for (let i = 0; i < 20; i++) {
      const r = roll();
      if (r.id !== targetWho.id) return r;
    }
    return roll();
  };
  if (pair) {
    if (!place(order[0][0], order[0][1], other(), false, true)) return undefined;
    if (!place(order[1][0], order[1][1], other(), false, false)) return undefined;
  } else {
    if (!place(order[1][0], order[1][1], other(), false, false)) return undefined;
    if (!place(order[2][0], order[2][1], other(), false, false)) return undefined;
  }
  // 별난 can be in any spot; it rings a bell, and going to it never costs the chain.
  for (const s of spots) s.who.rare = rng() < rareChance(chain);
  const where = pickClue(clues.where[order[0][0]], chain, rng, last.where);
  if (!where) return undefined;
  const who = chain >= 3 ? pickClue(clues.who[targetWho.id], chain, rng, last.who) : undefined;
  return { spots, clue: { who, where }, target: spots[0] };
}

/** What stepping on a spot does to the chain: right grows it; a 별난 keeps it; wrong drops it by one, never to zero. */
export function chainAfter(chain: number, spot: HuntSpot): number {
  if (spot.target) return chain + 1;
  if (spot.who.rare) return chain;
  return chain > 0 ? Math.max(1, chain - 1) : 0;
}

/** The deciding words of a clue line: its key, or for a where line its place's name if the line says it. */
export function decidingWords(line: ClueLine, placeName?: string): string[] {
  if (line.key?.length) return line.key.filter((k) => line.ko.includes(k));
  return placeName && line.ko.includes(placeName) ? [placeName] : [];
}
