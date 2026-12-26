/*
 * The forest at night (plan 03 step 6): the same patches four levels up, a different crowd (wildSpirits), you see six
 * tiles and hear ten. A bed at the inn sleeps you to night or to evening, and does everything a bowl of soup does.
 * Plain TypeScript: no Phaser, no DOM.
 */
import type { SaveData } from "../state/save";
import { restAll } from "./people";
import { healAll, WILD } from "./wild";

export type Time = "evening" | "night";

export const NIGHT = {
  /** Wild levels at night: four up in every patch. */
  levelUp: 4,
  /** How far you see well at night, in tiles (the lit circle's radius). */
  see: 6,
  /** How far a rustle carries at night: patches wake from this far, and the sound words show. */
  hear: 10,
};

/** A patch's levels at this time of day. */
export function patchLevels(levels: [number, number], time: Time): [number, number] {
  return time === "night" ? [levels[0] + NIGHT.levelUp, levels[1] + NIGHT.levelUp] : levels;
}

/**
 * A night's sleep (or an afternoon's) at the inn: everyone healed, breath back, charms up, the people on the road up for
 * another match, the rumour over, and on the tab like the soup. You wake at `until`.
 */
export function sleep(save: SaveData, until: Time): void {
  healAll(save.team);
  healAll(save.jars);
  save.charms = Math.max(save.charms, WILD.charms);
  restAll(save.people);
  save.rumour = { last: save.rumour.last };
  save.tab += 1;
  save.time = until;
  save.flags.slept = true;
}
