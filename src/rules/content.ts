// Typed views of the battle content. All Korean lives in /content; nothing here writes any.
import spiritsJson from "../../content/battle/spirits.json";
import movesJson from "../../content/battle/moves.json";
import typesJson from "../../content/battle/types.json";
import scriptJson from "../../content/battle/script.json";
import personalitiesJson from "../../content/battle/personalities.json";

export type Line = { ko: string; en: string };
export type StatKey = "attack" | "defence";
export type Steps = Partial<Record<StatKey, number>>;

export type Move = {
  ko: string;
  en: string;
  type: string | null;
  power?: number;
  crit?: number;
  burn?: number;
  self?: Steps;
  foe?: Steps;
  heal?: number;
  uses?: number;
  /** A trouble this move causes (plan 03): a trick always, an attack 20% of the time. */
  trouble?: Trouble;
  ambush?: boolean;
  fx: string;
  text?: string;
  textEn?: string;
  /** One English line saying what the move does, shown under the highlighted move. */
  hint?: string;
};

export type Spirit = {
  ko: string;
  en: string;
  type: string;
  stage: number;
  evolvesTo?: string;
  evolvesAt?: number;
  base: { hp: number; attack: number; defence: number; speed: number };
  moves: string[];
  /** Plan 03: [level, move] pairs, learned on reaching that level. */
  learns?: [number, string][];
  firstWord?: Line;
  /** Forest spirits (plan 02): how often seen, the sound word, the book page, the 별난 line, three spellings. */
  rarity?: string;
  /** Only about in the evening, or only at night; both without it (plan 03). nightMore: how many times likelier at night. */
  when?: "evening" | "night";
  nightMore?: number;
  sound?: Line;
  page?: Line;
  odd?: Line;
  spellings?: string[];
};

export type Trouble = "sleepy" | "stomach" | "numb" | "burn";
export type StatName = "attack" | "defence" | "speed";
export type Personality = Line & { up: StatName; down: StatName };
export const personalities = personalitiesJson.personalities as Record<string, Personality>;
export const personalityShare = personalitiesJson.share;
export const kittenPersonality = personalitiesJson.kittens as Record<string, string>;

export type TypeInfo = { ko: string; en: string; color: string; strong: string[] };

export type Stance = "block" | "dodge" | "counter";
export type Shout = Line & { stance: Stance };

export type Script = {
  choose: Record<string, Line>;
  rival: {
    name: Line;
    intro: Line[];
    picks: Record<string, Line>;
    start: Line;
    loses: Line;
    wins: Line;
    rematch: Line;
    giants: Line;
  };
  stances: Record<Stance, Line & { hint: string }>;
  shouts: Shout[];
  /** 정호's two-part shouts, from level 10 up (plan 03). */
  longShouts: Shout[];
  messages: Record<string, Line>;
  ui: Record<string, Line>;
  particleTests: [string, string, string][];
};

export const spirits = spiritsJson.spirits as unknown as Record<string, Spirit>;
export const counterpick = spiritsJson.counterpick as Record<string, string>;
export const moves = movesJson.moves as Record<string, Move>;
/** Old move ids still found in saves → the move they became. */
export const renamedMoves = movesJson.renamed as Record<string, string>;
export const types = typesJson.types as Record<string, TypeInfo>;
export const typeMultiplier = typesJson.multiplier as { strong: number; weak: number };
export const script = scriptJson as unknown as Script;

export const KITTENS = ["norangi", "pulkwaengi", "godeungeo"] as const;

/** The last form a spirit grows into. */
export function finalForm(id: string): string {
  let at = id;
  while (spirits[at]?.evolvesTo) at = spirits[at].evolvesTo!;
  return at;
}
