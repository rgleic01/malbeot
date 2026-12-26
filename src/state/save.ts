/*
 * Save data: everything kept between visits, in two browser slots (one per player), with loading, checking and
 * migrations. No Phaser or DOM, so it can be tested.
 *
 * To change the shape:
 *   1. bump SAVE_VERSION and update SaveData and newSave(),
 *   2. add a migration from the previous version to MIGRATIONS,
 *   3. add a test with a real-looking old save to save.test.ts.
 */
import type { Dir } from "../world/forest";

export const SAVE_VERSION = 1;
export const SLOTS = 2;
export const slotKey = (slot: number) => `malbeot:slot${slot}`;

export type SpiritSave = { id: string; level: number; xp: number; hp: number; rare: boolean };
export type BookEntry = { seen: number; caught: number; rare?: boolean };
export type SaveData = {
  version: number;
  name: string;
  kitten: string;
  /** Where you stand on the forest map, in tiles. */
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
  flags: { shortcut: boolean; broom: boolean; jeongho: boolean; hunt: boolean; aloy: boolean; met: boolean; eggs: boolean; hunted: boolean };
  /** Spirits caught the last time 에일로이 saw you, so she notices a new one. */
  innFriends: number;
  /** Tips already shown (content/tips.json ids). */
  tipsSeen: string[];
  /** The Esc menu's two settings: how fast people talk, and when a spoken line's words appear. */
  settings: { speed: number; words: "now" | "second" | "ask" };
  savedAt: number;
};

/** A fresh game, right after the first fight. */
export function newSave(name: string, kitten: string, at: { x: number; y: number }, level = 6, hp = 0): SaveData {
  return {
    version: SAVE_VERSION, name, kitten, at: { ...at, dir: "up" },
    team: [{ id: kitten, level, xp: 0, hp, rare: false }], jars: [],
    book: { [kitten]: { seen: 1, caught: 1 } },
    charms: 10, chain: 0, tab: 0,
    flags: { shortcut: false, broom: false, jeongho: false, hunt: false, aloy: false, met: false, eggs: false, hunted: false },
    innFriends: 1,
    tipsSeen: [],
    settings: { speed: 1, words: "second" },
    savedAt: Date.now(),
  };
}

type Raw = Record<string, unknown> & { version?: number };
/** version n → n + 1. Each takes the old object and returns the next version's shape. */
const MIGRATIONS: Record<number, (old: Raw) => Raw> = {};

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
  const spirit = (s: Partial<SpiritSave>): SpiritSave => ({
    id: String(s.id), level: num(s.level, 5), xp: num(s.xp, 0), hp: num(s.hp, 0), rare: !!s.rare,
  });
  return {
    version: SAVE_VERSION,
    name: r.name,
    kitten: r.kitten,
    at: { x: num(r.at.x, 0), y: num(r.at.y, 0), dir: (["up", "down", "left", "right"] as Dir[]).includes(r.at.dir) ? r.at.dir : "down" },
    team: r.team.slice(0, 6).map(spirit),
    jars: (r.jars ?? []).map(spirit),
    book: r.book ?? {},
    charms: num(r.charms, 10),
    chain: num(r.chain, 0),
    tab: num(r.tab, 0),
    flags: { shortcut: !!r.flags?.shortcut, broom: !!r.flags?.broom, jeongho: !!r.flags?.jeongho, hunt: !!r.flags?.hunt, aloy: !!r.flags?.aloy, met: !!r.flags?.met, eggs: !!r.flags?.eggs, hunted: !!r.flags?.hunted || num(r.chain, 0) > 0 },
    innFriends: num(r.innFriends, 1),
    tipsSeen: Array.isArray(r.tipsSeen) ? r.tipsSeen.filter((t): t is string => typeof t === "string") : [],
    settings: {
      speed: [0.75, 0.85, 1].includes(r.settings?.speed as number) ? r.settings!.speed : 1,
      words: (["now", "second", "ask"] as const).includes(r.settings?.words as "now") ? r.settings!.words : "second",
    },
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
