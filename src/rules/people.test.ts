import { describe, expect, it } from "vitest";
import { seeded } from "./engine";
import { addRiceBalls, afterMatch, inSight, PEOPLE, personTeam, pickRumour, restAll, upForIt, type PersonState } from "./people";
import { pickRustler, wildSpirits } from "./wild";

describe("the people on the road", () => {
  it("see you within four tiles straight in front of them", () => {
    const p = { x: 10, y: 10, dir: "down" as const };
    expect(inSight(p, { x: 10, y: 11 })).toBe(true);
    expect(inSight(p, { x: 10, y: 14 })).toBe(true);
    expect(inSight(p, { x: 10, y: 15 })).toBe(false);
    expect(inSight(p, { x: 10, y: 9 })).toBe(false);
    expect(inSight(p, { x: 11, y: 12 })).toBe(false);
    expect(inSight({ x: 10, y: 10, dir: "left" }, { x: 7, y: 10 })).toBe(true);
  });

  it("come out at their time, and after a match want a rest until your next soup", () => {
    const st: Record<string, PersonState> = {};
    expect(upForIt(st, "bamjumneun", "evening")).toBe(true);
    expect(upForIt(st, "yeotjangsu", "evening")).toBe(false);
    expect(upForIt(st, "yeotjangsu", "night")).toBe(true);
    expect(afterMatch(st, "bamjumneun", false)).toBe(false);
    expect(upForIt(st, "bamjumneun", "evening")).toBe(false);
    restAll(st);
    expect(afterMatch(st, "bamjumneun", true)).toBe(true);
    restAll(st);
    expect(afterMatch(st, "bamjumneun", true)).toBe(false);
    expect(st.bamjumneun).toEqual({ wins: 2, fights: 3, ready: false, met: false });
  });

  it("bring their spirits at their own levels, or one below your best if that's higher", () => {
    expect(personTeam("namukkun", 6)).toEqual([{ id: "dukkeobi", level: 7 }, { id: "solbangul", level: 8 }]);
    expect(personTeam("namukkun", 10)).toEqual([{ id: "dukkeobi", level: 9 }, { id: "solbangul", level: 9 }]);
    for (const p of Object.values(PEOPLE)) expect(p.team.length).toBeGreaterThan(0);
  });

  it("tell a rumour about a patch, never the same twice running, the clearing only once open", () => {
    const rng = seeded(4);
    let last: string | undefined;
    for (let i = 0; i < 50; i++) {
      const r = pickRumour(last, false, rng);
      expect(r).not.toBe(last);
      expect(r).not.toBe("clearing");
      last = r;
    }
  });

  it("rice balls: never more than five in the bag", () => {
    const bag = { riceBalls: 4 };
    expect(addRiceBalls(bag, 3)).toBe(1);
    expect(bag.riceBalls).toBe(5);
  });

  it("a rumour makes the rarely-seen twice as likely in its patch", () => {
    const pool = wildSpirits();
    const count = (mul: number) => {
      const rng = seeded(9);
      let n = 0;
      for (let i = 0; i < 20000; i++) if (pool.rarely.includes(pickRustler([5, 6], 0, rng, pool, mul).id)) n++;
      return n / 20000;
    };
    expect(count(2) / count(1)).toBeGreaterThan(1.7);
  });
});
