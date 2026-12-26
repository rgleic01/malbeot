// Plan 03's battle rules: personalities, breath, the four troubles.
import { afterEach, describe, expect, it } from "vitest";
import { moves, personalities, type Move } from "./content";
import { breathMax, fullBreath, legalMoves, makeFighter, outOfBreath, round, speedOf, stats, troubleOf, type BattleEvent, type Rng } from "./engine";

const fixed = (...values: number[]): Rng => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
};
const events = () => {
  const list: BattleEvent[] = [];
  return { list, sink: (e: BattleEvent) => list.push(e) };
};
// Moves made up for the tests, removed afterwards.
const added: string[] = [];
function addMove(id: string, m: Partial<Move>): string {
  (moves as Record<string, Move>)[id] = { ko: id, en: id, type: null, fx: "swat", ...m };
  added.push(id);
  return id;
}
afterEach(() => {
  for (const id of added.splice(0)) delete (moves as Record<string, Move>)[id];
});

describe("personalities", () => {
  it("move one stat up a tenth and one down a tenth, never health", () => {
    const plain = stats("solbangul", 20);
    const brave = stats("solbangul", 20, "brave");
    expect(brave.hp).toBe(plain.hp);
    expect(brave.attack).toBe(Math.floor(plain.attack * 1.1));
    expect(brave.defence).toBe(Math.floor(plain.defence * 0.9));
    expect(brave.speed).toBe(plain.speed);
    expect(Object.keys(personalities)).toHaveLength(6);
  });
});

describe("breath (숨)", () => {
  it("is 15, 10 or 5 for typed moves by power, 10 for tricks, none for the plain hit and 낮잠", () => {
    expect(breathMax(moves.bulssi)).toBe(15);
    expect(breathMax(moves.bulmeori)).toBe(10);
    expect(breathMax(moves.sanbul)).toBe(5);
    expect(breathMax(moves.eusdaegi)).toBe(10);
    expect(breathMax(moves.apbal)).toBe(0);
    expect(breathMax(moves.natjam)).toBe(0);
    expect(fullBreath("norangi")).toEqual({ bulssi: 15, eusdaegi: 10, keunsori: 10 });
  });

  it("runs out: the move goes, the plain hit never does", () => {
    const a = makeFighter("norangi", 10, "player", { breath: { bulssi: 1, eusdaegi: 10, keunsori: 10 } });
    const b = makeFighter("pulkwaengi", 10, "rival");
    round(a, b, "bulssi", "momkung", fixed(0.5));
    expect(a.breath!.bulssi).toBe(0);
    expect(outOfBreath(a, "bulssi")).toBe(true);
    expect(legalMoves(a)).not.toContain("bulssi");
    expect(legalMoves(a)).toContain("apbal");
  });

  it("is never counted for opponents", () => {
    const b = makeFighter("pulkwaengi", 10, "rival");
    expect(b.breath).toBeUndefined();
    expect(outOfBreath(b, "pullipkal")).toBe(false);
  });
});

describe("troubles", () => {
  it("a trick always causes one, an attack one time in five", () => {
    expect(troubleOf(moves[addMove("t-trick", { trouble: "sleepy" })])).toEqual({ trouble: "sleepy", chance: 1 });
    expect(troubleOf(moves[addMove("t-hit", { type: "fire", power: 40, trouble: "numb" })])).toEqual({ trouble: "numb", chance: 0.2 });
    expect(troubleOf(moves.bulssi)).toEqual({ trouble: "burn", chance: 0.15 });
  });

  it("only one at a time", () => {
    const lull = addMove("t-lull", { trouble: "sleepy" });
    const a = makeFighter("norangi", 10);
    const b = makeFighter("pulkwaengi", 10, "rival", { trouble: "numb" });
    round(a, b, lull, "momkung", fixed(0.9));
    expect(b.trouble).toBe("numb");
  });

  it("sleepy loses its turn, wakes half the time, and never sleeps more than three turns", () => {
    const a = makeFighter("norangi", 10);
    const b = makeFighter("pulkwaengi", 10, "rival", { trouble: "sleepy" });
    const { list, sink } = events();
    // rng 0.9: never wakes by luck.
    for (let i = 0; i < 3; i++) round(a, b, "eusdaegi", "momkung", fixed(0.9), sink);
    expect(list.filter((e) => e.k === "lost")).toHaveLength(3);
    expect(list.some((e) => e.k === "use" && e.who === "rival")).toBe(false);
    expect(list.at(-1)?.k === "woke" || list.some((e) => e.k === "woke")).toBe(true);
    expect(b.trouble).toBeNull();
    // Half the time it wakes after one.
    const c = makeFighter("pulkwaengi", 10, "rival", { trouble: "sleepy" });
    round(a, c, "eusdaegi", "momkung", fixed(0.1));
    expect(c.trouble).toBeNull();
  });

  it("numb halves speed and loses one turn in four", () => {
    const b = makeFighter("pulkwaengi", 10, "rival", { trouble: "numb" });
    expect(speedOf(b)).toBe(b.s.speed / 2);
    const a = makeFighter("norangi", 10);
    const { list, sink } = events();
    round(a, b, "eusdaegi", "momkung", fixed(0.1), sink);
    expect(list.some((e) => e.k === "lost" && e.who === "rival")).toBe(true);
  });

  it("an upset stomach bites 1/16 at the end of each turn, like a burn", () => {
    const a = makeFighter("norangi", 12);
    const b = makeFighter("pulkwaengi", 12, "rival", { trouble: "stomach" });
    const { list, sink } = events();
    round(a, b, "eusdaegi", "jjaeryeobogi", fixed(0.5), sink);
    expect(list.at(-1)).toEqual({ k: "tick", who: "rival", trouble: "stomach", amount: Math.round(b.max / 16), hp: b.hp });
  });
});
