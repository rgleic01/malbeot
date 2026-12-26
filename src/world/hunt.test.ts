import { describe, expect, it } from "vitest";
import cluesJson from "../../content/forest/clues.json";
import { seeded } from "../rules/engine";
import { ForestMap } from "./forest";
import { chainAfter, pickClue, planHunt, type Clues } from "./hunt";

const map = new ForestMap();
const clues = cluesJson as unknown as Clues;

describe("the sound hunt", () => {
  it("puts three spots on grass, by the patch's landmarks, the target by the clue's landmark", () => {
    const rng = seeded(4);
    for (const patch of map.patches) {
      const [gx, gy] = patch.tiles[0].split(",").map(Number);
      for (let i = 0; i < 40; i++) {
        const h = planHunt(patch, [gx, gy], i % 3, clues, rng)!;
        expect(h, patch.id).toBeDefined();
        expect(h.spots).toHaveLength(3);
        expect(new Set(h.spots.map((s) => `${s.x},${s.y}`)).size).toBe(3);
        for (const s of h.spots) expect(map.isGrass(s.x, s.y)).toBe(true);
        expect(new Set(h.spots.map((s) => s.landmark)).size).toBe(3);
        expect(clues.where[h.target.landmark].some((l) => l.ko === h.clue.where.ko)).toBe(true);
        expect(h.clue.who).toBeUndefined();
        expect(h.spots.every((s) => !s.showWord)).toBe(true);
        expect(h.spots.filter((s) => s.who.id === h.target.who.id)).toHaveLength(1);
      }
    }
  });

  it("adds a 'who' line from chain 3", () => {
    const h = planHunt(map.patches[0], [19, 40], 4, clues, seeded(9))!;
    expect(h.clue.who).toBeDefined();
    expect(clues.who[h.target.who.id].some((l) => l.ko === h.clue.who!.ko)).toBe(true);
    expect(h.clue.where.from).toBeLessThanOrEqual(4);
  });

  it("from chain 6, two spots share the target's landmark, hold different spirits and show their words", () => {
    const rng = seeded(12);
    for (let i = 0; i < 60; i++) {
      const h = planHunt(map.patches[i % map.patches.length], [0, 0], 7, clues, rng)!;
      const same = h.spots.filter((s) => s.landmark === h.target.landmark);
      expect(same).toHaveLength(2);
      expect(same[0].who.id).not.toBe(same[1].who.id);
      expect(same.every((s) => s.showWord)).toBe(true);
    }
  });

  it("never repeats the last clue line when there's another", () => {
    const list = clues.where.rock;
    const rng = seeded(1);
    for (let i = 0; i < 50; i++) expect(pickClue(list, 0, rng, list[0].ko)!.ko).not.toBe(list[0].ko);
  });

  it("grows the chain when right, keeps it for 별난, drops it by one when wrong, never to zero", () => {
    const spot = (target: boolean, rare = false) => ({ x: 0, y: 0, who: { id: "solbangul", level: 5, rare }, landmark: "rock" as const, target, showWord: false, patch: "inn" });
    expect(chainAfter(3, spot(true))).toBe(4);
    expect(chainAfter(3, spot(false))).toBe(2);
    expect(chainAfter(3, spot(false, true))).toBe(3);
    expect(chainAfter(1, spot(false))).toBe(1);
    expect(chainAfter(0, spot(false))).toBe(0);
  });
});

describe("what decided the clue", () => {
  it("uses the line's key, or the place's name in a where line", async () => {
    const { decidingWords } = await import("./hunt");
    expect(decidingWords({ ko: "이끼가 낀 바위 옆을 잘 보세요.", en: "", from: 0 }, "바위")).toEqual(["바위"]);
    expect(decidingWords({ ko: "아주 잘 구르는 애예요.", en: "", from: 3, key: ["구르는"] })).toEqual(["구르는"]);
    expect(decidingWords({ ko: "아주 잘 구르는 애예요.", en: "", from: 3 })).toEqual([]);
    expect(decidingWords({ ko: "혼자서는 절대 못 드는 돌 옆에 있어요.", en: "", from: 4 }, "바위")).toEqual([]);
  });
});
