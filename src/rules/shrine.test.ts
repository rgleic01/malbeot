import { describe, expect, it } from "vitest";
import { counterpick, spirits } from "./content";
import { bestLevel, jeonghoTeam, readyForJeongho } from "./shrine";

const m = (id: string, level: number) => ({ id, level, xp: 0, hp: 10, rare: false });

describe("정호 at the shrine", () => {
  it("brings a 두꺼비 at 8 and the kitten that beats yours at 9", () => {
    for (const k of ["norangi", "pulkwaengi", "godeungeo"]) {
      const t = jeonghoTeam(k, false, 20);
      expect(t).toEqual([{ id: "dukkeobi", level: 8 }, { id: counterpick[k], level: 9 }]);
      expect(spirits[t[1].id]).toBeDefined();
    }
  });

  it("after you've beaten him, both come at your best level, jars included", () => {
    const best = bestLevel([m("norangi", 11), m("solbangul", 8)], [m("kkachi", 13)]);
    expect(best).toBe(13);
    expect(jeonghoTeam("norangi", true, best).map((f) => f.level)).toEqual([13, 13]);
  });

  it("wants you to bring a friend first", () => {
    expect(readyForJeongho([m("norangi", 6)])).toBe(false);
    expect(readyForJeongho([m("norangi", 6), m("solbangul", 5)])).toBe(true);
  });
});
