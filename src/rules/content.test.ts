import { describe, expect, it } from "vitest";
import peopleJson from "../../content/forest/people.json";
import { clues } from "../world/forestContent";
import { moves, script, spirits, type Line } from "./content";

describe("moves.json", () => {
  it("gives every move a one-line English hint", () => {
    for (const [id, move] of Object.entries(moves)) {
      expect(move.hint, id).toBeTruthy();
      expect(move.hint!.length, id).toBeLessThanOrEqual(90);
    }
  });
});

/** A name as it sounds, near enough to catch a wrong spelling that sounds the same as the right one. */
const TENSE: Record<number, number> = { 0: 1, 3: 4, 7: 8, 9: 10, 12: 13 };
const FINAL: Record<number, number> = { 2: 1, 3: 1, 9: 1, 24: 1, 18: 17, 26: 17, 19: 7, 20: 7, 22: 7, 23: 7, 25: 7, 27: 7 };
function sounds(word: string): string {
  const s = [...word].map((c) => {
    const n = c.charCodeAt(0) - 0xac00;
    const v = Math.floor((n % 588) / 28);
    return [Math.floor(n / 588), v === 5 ? 1 : v === 7 ? 3 : v === 10 || v === 15 ? 11 : v, FINAL[n % 28] ?? n % 28];
  });
  for (let i = 1; i < s.length; i++) if ([1, 7, 17].includes(s[i - 1][2]) && TENSE[s[i][0]] !== undefined) s[i][0] = TENSE[s[i][0]];
  return JSON.stringify(s);
}

describe("spirits.json", () => {
  it("every form that can be met or grown into has a page, a sound and three spellings that sound different", () => {
    for (const [id, s] of Object.entries(spirits)) {
      if (s.rarity === "only") continue; // a kitten: never caught, so its name is never picked
      expect(s.page?.ko, id).toBeTruthy();
      expect(s.sound?.ko, id).toBeTruthy();
      expect(s.spellings, id).toHaveLength(3);
      expect(s.spellings![0], id).toBe(s.ko);
      expect(new Set(s.spellings!.map(sounds)).size, id).toBe(3);
    }
  });

  it("knows only real moves, and totals follow rarity and stage", () => {
    const total: Record<string, number> = { often: 189, sometimes: 195, rarely: 200, grown: 265 };
    for (const [id, s] of Object.entries(spirits)) {
      for (const m of s.moves) expect(moves[m], `${id} ${m}`).toBeDefined();
      if (s.rarity && total[s.rarity]) expect(s.base.hp + s.base.attack + s.base.defence + s.base.speed, id).toBe(total[s.rarity]);
    }
  });
});

describe("the hunt's clues", () => {
  it("every wild spirit has four who lines, and every line says which words decide it", () => {
    for (const [id, s] of Object.entries(spirits)) if (["often", "sometimes", "rarely"].includes(s.rarity ?? "")) expect(clues.who[id], id).toHaveLength(4);
    for (const line of [...Object.values(clues.where), ...Object.values(clues.who)].flat() as (Line & { key?: string[] })[]) {
      expect(line.key?.length, line.ko).toBeGreaterThan(0);
      for (const k of line.key!) expect(line.ko, k).toContain(k);
    }
  });
});

describe("people.json", () => {
  const people = Object.entries(peopleJson.people);
  it("everyone brings real spirits and shouts all three stances", () => {
    for (const [id, p] of people) {
      for (const [who] of p.team) expect(spirits[who as string], `${id} ${who}`).toBeDefined();
      expect(new Set(p.shouts.map((s) => s.stance)), id).toEqual(new Set(["block", "dodge", "counter"]));
    }
    expect(new Set((script as unknown as { longShouts: { stance: string }[] }).longShouts.map((s) => s.stance)).size).toBe(3);
  });
});
