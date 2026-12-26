// Typed views of the forest's content (content/forest). All Korean lives there; nothing here writes any.
import placesJson from "../../content/forest/places.json";
import cluesJson from "../../content/forest/clues.json";
import scriptJson from "../../content/forest/script.json";
import type { Line } from "../rules/content";
import type { Landmark } from "./forest";

export type Place = { name: Line; look: Line };
export const places = placesJson.places as Record<Landmark, Place>;
export const clues = cluesJson as unknown as {
  where: Record<string, ({ from: number } & Line)[]>;
  who: Record<string, ({ from: number } & Line)[]>;
};

type Lines = Line[];
export const forestScript = scriptJson as unknown as {
  $pickOne: string[];
  jeongho: { leave: Lines; alone: Line; arrive: Lines; start: Line; youWin: Lines; youLose: Lines; again: Line; againYouWin: Line; againYouLose: Line; door: Line };
  aloy: Record<string, Line | Lines>;
  you: Record<string, Line>;
  theo: Lines;
  theoName: Line;
  tab: Line;
  catch: Record<string, Line | Lines>;
  battle: Record<string, Line>;
  kitten: Record<string, Line>;
  hunt: Record<string, Line>;
  map: { inn: Line; bridge: Line; shrine: Line; shrineLocked: Line; broom: Lines; shortcutClosed: Line; shortcutOpen: Line };
  learn: Record<string, Line>;
  grow: Record<string, Line>;
  team: Record<string, Line>;
  book: Record<string, Line>;
  menu: Record<string, Line>;
  /** Plan 03 step 5: the fallen trunk, and the bag (rice balls, taffy). */
  clearing: { trunk: Line; opened: Line };
  night: Record<"falls" | "evening" | "asleep", Line>;
  theoGrass: Line[];
  bag: Record<"riceballs" | "give" | "gave" | "notHungry" | "none" | "got" | "full" | "taffy", Line>;
};

/** A line from a list marked $pickOne: any one of them. */
export function pickOne(lines: Line | Lines, rng: () => number = Math.random): Line {
  return Array.isArray(lines) ? lines[Math.floor(rng() * lines.length)] : lines;
}
