/*
 * Save data: everything kept between visits, in two browser slots (one per player), with loading, checking and
 * migrations. No Phaser or DOM, so it can be tested.
 *
 * To change the shape:
 *   1. bump SAVE_VERSION and update SaveData and newSave(),
 *   2. add a migration from the previous version to MIGRATIONS,
 *   3. add a test with a real-looking old save to save.test.ts.
 */
import { kittenPersonality, moves, personalities, renamedMoves, spirits, type Trouble } from "../rules/content";
import { fullBreath } from "../rules/engine";
import type { Dir } from "../world/forest";
import type { PersonState } from "../rules/people";

export const SAVE_VERSION = 2;
export const SLOTS = 2;
export const slotKey = (slot: number) => `malbeot:slot${slot}`;

/** A spirit you own. Version 2 (plan 03) adds its personality, breath left per move, and an upset stomach. */
export type SpiritSave = {
  id: string; level: number; xp: number; hp: number; rare: boolean;
  personality: string; breath: Record<string, number>; trouble: Trouble | null;
  /** The moves it knows now (at most four) and every move it has known. */
  moves: string[]; knew: string[];
  /** Told "그대로 있어!" at this level (plan 03 step 4). */
  stayed?: number;
};
/** The answer log (plan 03): for each clue, shout and name, how often heard, got right, got wrong, and with English showing. */
export type AnswerCount = { heard: number; right: number; wrong: number; en: number };
export type BookEntry = { seen: number; caught: number; rare?: boolean };
export type SaveData = {
  version: number;
  name: string;
  kitten: string;
  /** Which map you're on (plan 04: forest, village, station or a room; older saves are all in the forest). */
  place: string;
  /** Where you stand on that map, in tiles. */
  at: { x: number; y: number; dir: Dir };
  team: SpiritSave[];
  jars: SpiritSave[];
  /** spirit id → how often seen and caught. A caught spirit has a page. */
  book: Record<string, BookEntry>;
  charms: number;
  chain: number;
  /** Bowls of soup on your tab at the inn. */
  tab: number;
  /** aloy: met her. jeongho: beaten him at the shrine. met: heard his lines there. eggs: 에일로이 heard you beat him. */
  flags: { shortcut: boolean; broom: boolean; jeongho: boolean; hunt: boolean; aloy: boolean; met: boolean; eggs: boolean; hunted: boolean; clearing: boolean; slept: boolean; night: boolean };
  /** Spirits caught the last time 에일로이 saw you, so she notices a new one. */
  innFriends: number;
  /** Tips already shown (content/tips.json ids). */
  tipsSeen: string[];
  /** The Esc menu's two settings: how fast people talk, and when a spoken line's words appear. */
  settings: { speed: number; words: "now" | "second" | "ask" };
  /** "clue|<ko>", "shout|<ko>" or "name|<spirit id>" → counts. Plan 05 chooses lines from it. */
  answers: Record<string, AnswerCount>;
  /** What you carry. Plan 03: rice balls, up to five. */
  bag: { riceBalls: number };
  /** Evening or night (plan 03 step 6). */
  time: "evening" | "night";
  /** The people on the road (plan 03): wins, matches, and whether they're up for one (again after soup). */
  people: Record<string, PersonState>;
  /** The herb woman's rumour: the patch where the rarely-seen turn up twice as often, until you sleep; and the last told. */
  rumour: { patch?: string; last?: string };
  /** Plan 04: the story scenes seen (Esc skips those), the story's flags (answers, wins), and the purse. */
  scenesSeen: string[];
  story: Record<string, boolean>;
  money: number;
  savedAt: number;
};

/** A fresh game, right after the first fight. */
export function newSave(name: string, kitten: string, at: { x: number; y: number }, level = 6, hp = 0): SaveData {
  return {
    version: SAVE_VERSION, name, kitten, place: "forest", at: { ...at, dir: "up" },
    team: [{ id: kitten, level, xp: 0, hp, rare: false, personality: personalityOf(kitten), breath: fullBreath(kitten), trouble: null, moves: [...spirits[kitten].moves], knew: [...spirits[kitten].moves] }], jars: [],
    book: { [kitten]: { seen: 1, caught: 1 } },
    charms: 10, chain: 0, tab: 0,
    flags: { shortcut: false, broom: false, jeongho: false, hunt: false, aloy: false, met: false, eggs: false, hunted: false, clearing: false, slept: false, night: false },
    innFriends: 1,
    tipsSeen: [],
    settings: { speed: 1, words: "second" },
    answers: {},
    bag: { riceBalls: 0 },
    time: "evening",
    people: {},
    rumour: {},
    scenesSeen: [],
    story: {},
    money: 0,
    savedAt: Date.now(),
  };
}

const PERSONALITIES = Object.keys(personalities);
/** A kitten (or what it grew into) has its own personality; anyone else a random one. */
function personalityOf(id: string, rng: () => number = Math.random): string {
  for (const [kitten, p] of Object.entries(kittenPersonality)) {
    let at: string | undefined = kitten;
    while (at) {
      if (at === id) return p;
      at = spirits[at]?.evolvesTo;
    }
  }
  return PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)];
}

type Raw = Record<string, unknown> & { version?: number };
/** version n → n + 1. Each takes the old object and returns the next version's shape. */
const MIGRATIONS: Record<number, (old: Raw) => Raw> = {
  // Plan 03: spirits get the moves they had, full breath and a personality; the answer log, the bag and the time of day.
  1: (old) => {
    const spirit = (s: Record<string, unknown>) => {
      const id = String(s.id);
      return { ...s, personality: personalityOf(id), breath: fullBreath(id), trouble: null, moves: [...(spirits[id]?.moves ?? [])], knew: [...(spirits[id]?.moves ?? [])] };
    };
    const list = (v: unknown) => (Array.isArray(v) ? v.map(spirit) : v);
    return { ...old, team: list(old.team), jars: list(old.jars), answers: {}, bag: { riceBalls: 0 }, time: "evening" };
  },
};

/** Text from storage to a save, migrated to the current version; null if it isn't one. */
export function parseSave(text: string | null): SaveData | null {
  if (!text) return null;
  let raw: Raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object" || typeof raw.version !== "number") return null;
  if (raw.version > SAVE_VERSION) return null; // from a newer build: leave it alone rather than damage it
  while (raw.version! < SAVE_VERSION) {
    const step = MIGRATIONS[raw.version!];
    if (!step) return null;
    raw = { ...step(raw), version: raw.version! + 1 };
  }
  return check(raw);
}

/** Fills anything missing with its default and refuses what can't be played. */
function check(raw: Raw): SaveData | null {
  const r = raw as Partial<SaveData>;
  if (typeof r.name !== "string" || typeof r.kitten !== "string" || !r.at || !Array.isArray(r.team) || r.team.length === 0) return null;
  const spirit = (s: Partial<SpiritSave>): SpiritSave => {
    const id = String(s.id);
    const real = (list: unknown) => (Array.isArray(list) ? [...new Set(list.map((m) => renamedMoves[m as string] ?? m).filter((m): m is string => typeof m === "string" && !!moves[m]))] : []);
    let known = real(s.moves).slice(0, 4);
    if (!known.length) known = [...(spirits[id]?.moves ?? [])];
    const knew = [...new Set([...real(s.knew), ...known])];
    const breath = fullBreath(id, knew);
    for (const k of Object.keys(breath)) if (typeof s.breath?.[k] === "number") breath[k] = Math.max(0, Math.min(breath[k], s.breath[k]));
    return {
      id, level: num(s.level, 5), xp: num(s.xp, 0), hp: num(s.hp, 0), rare: !!s.rare,
      personality: s.personality && personalities[s.personality] ? s.personality : personalityOf(id),
      breath,
      trouble: s.trouble === "stomach" ? "stomach" : null,
      moves: known,
      knew,
      ...(typeof s.stayed === "number" ? { stayed: s.stayed } : {}),
    };
  };
  return {
    version: SAVE_VERSION,
    name: r.name,
    kitten: r.kitten,
    place: typeof r.place === "string" && r.place ? r.place : "forest",
    at: { x: num(r.at.x, 0), y: num(r.at.y, 0), dir: (["up", "down", "left", "right"] as Dir[]).includes(r.at.dir) ? r.at.dir : "down" },
    team: r.team.slice(0, 6).map(spirit),
    jars: (r.jars ?? []).map(spirit),
    book: r.book ?? {},
    charms: num(r.charms, 10),
    chain: num(r.chain, 0),
    tab: num(r.tab, 0),
    flags: { shortcut: !!r.flags?.shortcut, broom: !!r.flags?.broom, jeongho: !!r.flags?.jeongho, hunt: !!r.flags?.hunt, aloy: !!r.flags?.aloy, met: !!r.flags?.met, eggs: !!r.flags?.eggs, hunted: !!r.flags?.hunted || num(r.chain, 0) > 0, clearing: !!r.flags?.clearing, slept: !!r.flags?.slept, night: !!r.flags?.night },
    innFriends: num(r.innFriends, 1),
    tipsSeen: Array.isArray(r.tipsSeen) ? r.tipsSeen.filter((t): t is string => typeof t === "string") : [],
    settings: {
      speed: [0.75, 0.85, 1].includes(r.settings?.speed as number) ? r.settings!.speed : 1,
      words: (["now", "second", "ask"] as const).includes(r.settings?.words as "now") ? r.settings!.words : "second",
    },
    answers: r.answers && typeof r.answers === "object" ? r.answers : {},
    bag: { riceBalls: Math.max(0, Math.min(5, num(r.bag?.riceBalls, 0))) },
    time: r.time === "night" ? "night" : "evening",
    people: Object.fromEntries(Object.entries(r.people && typeof r.people === "object" ? r.people : {}).map(([k, v]) => {
      const p = (v ?? {}) as Partial<PersonState>;
      return [k, { wins: num(p.wins, 0), fights: num(p.fights, 0), ready: p.ready !== false, met: !!p.met || num(p.fights, 0) > 0 }];
    })),
    rumour: { patch: typeof r.rumour?.patch === "string" ? r.rumour.patch : undefined, last: typeof r.rumour?.last === "string" ? r.rumour.last : undefined },
    scenesSeen: Array.isArray(r.scenesSeen) ? r.scenesSeen.filter((x: unknown) => typeof x === "string") : [],
    story: r.story && typeof r.story === "object" ? Object.fromEntries(Object.entries(r.story).filter(([, v]) => typeof v === "boolean")) as Record<string, boolean> : {},
    money: Math.max(0, num(r.money, 0)),
    savedAt: num(r.savedAt, 0),
  };
}

function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

export type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;

export function loadSlot(slot: number, store: Storage = localStorage): SaveData | null {
  return parseSave(store.getItem(slotKey(slot)));
}

export function writeSlot(slot: number, data: SaveData, store: Storage = localStorage): void {
  store.setItem(slotKey(slot), JSON.stringify({ ...data, version: SAVE_VERSION, savedAt: Date.now() }));
}

export function eraseSlot(slot: number, store: Storage = localStorage): void {
  store.removeItem(slotKey(slot));
}

/** What the title screen shows for a slot: your best level and how many book pages you have. */
export function slotSummary(s: SaveData): { level: number; pages: number } {
  const all = [...s.team, ...s.jars];
  return { level: Math.max(...all.map((x) => x.level)), pages: Object.values(s.book).filter((b) => b.caught > 0).length };
}
