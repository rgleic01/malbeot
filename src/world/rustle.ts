/*
 * Rustling spots: come near tall grass and one or two spots start to rustle. Step on one and the fight starts.
 * There are no invisible encounters: if nothing rustles, nothing happens. Plain TypeScript, random source passed in.
 */
import type { Rng } from "../rules/engine";
import { NIGHT, patchLevels, type Time } from "../rules/night";
import { pickRustler, wildSpirits, type Rustler } from "../rules/wild";
import type { ForestMap, Patch } from "./forest";

export type Spot = { x: number; y: number; who: Rustler; patch: string };

export const RUSTLE = {
  /** How close (in tiles, either way) you must be to a patch's grass for it to wake. */
  near: 4,
  /** A spot is at least this far from you, and from the other spot. */
  minGap: 2,
  /** ...and on your screen. */
  screen: { x: 12, y: 6 },
  /** Chance of a second spot. */
  second: 0.4,
  /** Steps to walk after a fight before the same patch rustles again. */
  rest: 8,
  /** Spots fade once you are this far away. */
  forget: 16,
  /** One rustle in forty is only 티오, on his way somewhere (plan 03). */
  theo: 1 / 40,
};

/** 티오 in the grass: not a spirit, no fight. */
export const THEO = "theo";

const cheb = (ax: number, ay: number, bx: number, by: number) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

/** The patch whose grass is within reach of you, if any. */
export function wakingPatch(map: ForestMap, x: number, y: number, near = RUSTLE.near): Patch | undefined {
  let best: Patch | undefined;
  let bestD = Infinity;
  for (const p of map.patches) {
    for (const key of p.tiles) {
      const [gx, gy] = key.split(",").map(Number);
      const d = cheb(gx, gy, x, y);
      if (d <= near && d < bestD) [best, bestD] = [p, d];
    }
  }
  return best;
}

/** One or two spots in the patch: on its grass, on your screen, never right next to you or each other. */
export function spawnSpots(patch: Patch, x: number, y: number, chain: number, rng: Rng, rareMul = 1, time: Time = "evening"): Spot[] {
  const free = patch.tiles
    .map((k) => k.split(",").map(Number) as [number, number])
    .filter(([gx, gy]) => cheb(gx, gy, x, y) >= RUSTLE.minGap && Math.abs(gx - x) <= RUSTLE.screen.x && Math.abs(gy - y) <= RUSTLE.screen.y);
  const count = rng() < RUSTLE.second ? 2 : 1;
  const spots: Spot[] = [];
  for (let i = 0; i < count && free.length; i++) {
    const options = free.filter(([gx, gy]) => spots.every((s) => cheb(gx, gy, s.x, s.y) >= RUSTLE.minGap + 1));
    if (!options.length) break;
    const [sx, sy] = options[Math.floor(rng() * options.length)];
    const who = i === 0 && rng() < RUSTLE.theo ? { id: THEO, level: 0, rare: false } : pickRustler(patchLevels(patch.levels, time), chain, rng, wildSpirits(time), rareMul);
    spots.push({ x: sx, y: sy, who, patch: patch.id });
  }
  return spots;
}

/** Rustling spots in the forest: which are waiting, when a patch may wake again. */
export class Rustling {
  spots: Spot[] = [];
  /** The patch the herb woman's rumour is about (plan 03): the rarely-seen turn up twice as often there. */
  rumour?: string;
  /** Evening or night (plan 03): at night patches wake from further off, four levels up, with the night crowd. */
  time: Time = "evening";
  /** Dev: the next spot to rustle (or the next hunt's target) is this one. Used once. */
  force?: Rustler;
  private resting = new Map<string, number>();

  constructor(private map: ForestMap) {}

  /** After each step. Returns the spots that just started rustling. */
  step(x: number, y: number, chain: number, rng: Rng): Spot[] {
    for (const [id, n] of this.resting) n <= 1 ? this.resting.delete(id) : this.resting.set(id, n - 1);
    this.spots = this.spots.filter((s) => cheb(s.x, s.y, x, y) <= RUSTLE.forget);
    const patch = wakingPatch(this.map, x, y, this.time === "night" ? NIGHT.hear : RUSTLE.near);
    if (!patch || this.resting.has(patch.id) || this.spots.some((s) => s.patch === patch.id)) return [];
    const fresh = spawnSpots(patch, x, y, chain, rng, patch.id === this.rumour ? 2 : 1, this.time);
    if (this.force && fresh.length) {
      fresh[0].who = this.force;
      this.force = undefined;
    }
    this.spots.push(...fresh);
    return fresh;
  }

  /** The spot on this tile, if any. */
  at(x: number, y: number): Spot | undefined {
    return this.spots.find((s) => s.x === x && s.y === y);
  }

  /** A sound hunt is on in this patch: no ordinary spots there until it's released. */
  hush(patch: string): void {
    this.spots = this.spots.filter((s) => s.patch !== patch);
    this.resting.set(patch, Infinity);
  }

  /** The hunt is over: the patch rests a few steps, then rustles as usual. */
  release(patch: string): void {
    this.resting.set(patch, RUSTLE.rest);
  }

  /** A fight started from this spot: the patch's spots go quiet and it rests for a few steps. */
  fought(spot: Spot): void {
    this.spots = this.spots.filter((s) => s.patch !== spot.patch);
    this.resting.set(spot.patch, RUSTLE.rest);
  }
}
