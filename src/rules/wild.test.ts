import { describe, expect, it } from "vitest";
import { makeFighter, seeded } from "./engine";
import {
  addCaught, addXp, allOut, catchChance, caught, firstAble, healAfterWin, healAll, maxHp, memberFighter, nextChain,
  pickRustler, rareChance, rustleOdds, shareXp, wildFighter, wildSpirits, xpFor, xpToNext, type Member,
} from "./wild";

const member = (id: string, level: number, hp?: number): Member => ({ id, level, xp: 0, hp: hp ?? maxHp({ id, level }), rare: false });

describe("who rustles", () => {
  it("follows the plan's odds at chain 0 and 10, and a straight line between", () => {
    expect(rustleOdds(0)).toEqual({ often: 0.73, sometimes: 0.22, rarely: 0.05 });
    const ten = rustleOdds(10);
    expect(ten.often).toBeCloseTo(0.45);
    expect(ten.rarely).toBeCloseTo(0.17);
    expect(rustleOdds(5).sometimes).toBeCloseTo(0.3);
    expect(rustleOdds(25)).toEqual(ten);
  });

  it("makes 별난 1 in 400, rising to 1 in 100", () => {
    expect(rareChance(0)).toBeCloseTo(1 / 400);
    expect(rareChance(10)).toBeCloseTo(1 / 100);
  });

  it("knows every wild spirit from the content, and never the kittens", () => {
    const pool = wildSpirits();
    expect(pool.often).toEqual(expect.arrayContaining(["solbangul"]));
    expect(pool.rarely).toContain("mongdang");
    expect(Object.values(pool).flat()).not.toContain("norangi");
  });

  it("picks rarities at about the right rate, levels within the patch's range", () => {
    const rng = seeded(7);
    const pool = wildSpirits();
    const count = { often: 0, sometimes: 0, rarely: 0 };
    for (let i = 0; i < 20000; i++) {
      const r = pickRustler([5, 6], 0, rng);
      expect(r.level === 5 || r.level === 6).toBe(true);
      for (const k of ["often", "sometimes", "rarely"] as const) if (pool[k].includes(r.id)) count[k]++;
    }
    expect(count.often / 20000).toBeCloseTo(0.73, 1);
    expect(count.rarely / 20000).toBeCloseTo(0.05, 1);
  });

  it("skips a rarity nobody belongs to", () => {
    const r = pickRustler([4, 4], 0, () => 0.99, { often: ["solbangul"], sometimes: [], rarely: [] });
    expect(r.id).toBe("solbangul");
  });
});

describe("wild fights", () => {
  it("gives wild spirits 70% of their health", () => {
    const full = makeFighter("solbangul", 5).max;
    const w = wildFighter({ id: "solbangul", level: 5, rare: false });
    expect(w.max).toBe(Math.floor(full * 0.7));
    expect(w.hp).toBe(w.max);
  });

  it("brings a team member in with the health it has", () => {
    expect(memberFighter(member("norangi", 6, 9)).hp).toBe(9);
  });
});

describe("catching", () => {
  it("matches the plan's table at a quarter health", () => {
    expect(catchChance("solbangul", 0.25, false)).toBeCloseTo(0.5625);
    expect(catchChance("solbangul", 0.25, true)).toBeCloseTo(0.84375);
    expect(catchChance("mikkuraji", 0.25, false)).toBeCloseTo(0.4);
    expect(catchChance("mikkuraji", 0.25, true)).toBeCloseTo(0.6);
    expect(catchChance("mongdang", 0.25, false)).toBeCloseTo(0.25);
    expect(catchChance("mongdang", 0.25, true)).toBeCloseTo(0.375);
  });

  it("never goes above 95%, and a wrong name changes nothing but the bonus", () => {
    expect(catchChance("solbangul", 0, true)).toBe(0.95);
    expect(catchChance("solbangul", 1, false)).toBeLessThan(catchChance("solbangul", 1, true));
  });

  it("keeps the caught spirit's share of health, at its full size", () => {
    const r = { id: "solbangul", level: 5, rare: true };
    const foe = wildFighter(r);
    foe.hp = Math.round(foe.max / 2);
    const m = caught(r, foe);
    expect(m.hp / maxHp(r)).toBeCloseTo(0.5, 1);
    expect(m.rare).toBe(true);
  });

  it("sends the seventh to a jar", () => {
    const team = Array.from({ length: 6 }, () => member("solbangul", 5));
    const jars: Member[] = [];
    expect(addCaught(team, jars, member("kkachi", 5))).toBe("jar");
    expect(team.length).toBe(6);
    expect(jars.length).toBe(1);
  });
});

describe("XP", () => {
  it("follows the plan's formula", () => {
    expect(xpFor(5, 6, 0)).toBe(20);
    expect(xpFor(5, 6, 5)).toBe(40);
    expect(xpFor(5, 6, 30)).toBe(60);
    expect(xpFor(5, 8, 0)).toBe(Math.round(20 * 0.6));
    expect(xpFor(2, 30, 0)).toBe(1);
    expect(xpFor(4, 30, 0)).toBe(Math.round(16 * 0.1));
    expect(xpToNext(6)).toBe(72);
  });

  it("plan 03: pays more for stronger, trained and grown foes; levels get dearer", () => {
    expect(xpFor(8, 6, 0)).toBe(Math.round(32 * 1.4));
    expect(xpFor(20, 6, 0)).toBe(Math.round(80 * 2));
    expect(xpFor(8, 8, 0, { owned: true })).toBe(Math.round(32 * 1.5));
    expect(xpFor(8, 8, 0, { stage: 2 })).toBe(Math.round(32 * 1.3));
    expect(xpFor(8, 8, 0, { stage: 3, owned: true })).toBe(Math.round(32 * 1.6 * 1.5));
    expect(xpToNext(7)).toBe(91);
    expect(xpToNext(10)).toBe(160);
  });

  it("levels up and grows health by what the level adds", () => {
    const m = member("norangi", 6, 10);
    const before = maxHp(m);
    expect(addXp(m, 72 + 91)).toBe(2);
    expect(m.level).toBe(8);
    expect(m.xp).toBe(0);
    expect(m.hp).toBe(10 + maxHp(m) - before);
  });

  it("gives whoever fought all of it and the rest half", () => {
    const team = [member("norangi", 6), member("solbangul", 6)];
    shareXp(team, new Set([0]), 5, 0);
    expect(team[0].xp).toBe(20);
    expect(team[1].xp).toBe(10);
  });
});

describe("healing and the team", () => {
  it("heals 10% after a win (plan 03; it was 20%), only those who fought and are still up", () => {
    const team = [member("norangi", 6, 5), member("solbangul", 6, 0), member("kkachi", 6, 5)];
    healAfterWin(team, new Set([0, 1]));
    expect(team[0].hp).toBe(5 + Math.round(maxHp(team[0]) * 0.1));
    expect(team[1].hp).toBe(0);
    expect(team[2].hp).toBe(5);
  });

  it("knows who is next and when everyone is out; soup fixes everything", () => {
    const team = [member("norangi", 6, 0), member("solbangul", 6, 3)];
    expect(firstAble(team)).toBe(1);
    team[1].hp = 0;
    expect(allOut(team)).toBe(true);
    healAll(team);
    expect(team.every((m) => m.hp === maxHp(m))).toBe(true);
  });
});

describe("who is about", () => {
  it("evening and night have their own crowds; most don't care", () => {
    const evening = wildSpirits(), night = wildSpirits("night");
    expect(evening.often).toEqual(["solbangul", "dukkeobi", "kkachi", "bamsongi"]);
    expect(night.often).toEqual(["dukkeobi", "bamsongi", "jipsin"]);
    expect(evening.sometimes).not.toContain("bueongi");
    expect(night.sometimes).toContain("bueongi");
    expect(Object.values(evening).flat()).not.toContain("jangseung");
  });
});

describe("the chain", () => {
  it("grows when right, drops by one when wrong, never to zero", () => {
    expect(nextChain(0, true)).toBe(1);
    expect(nextChain(4, false)).toBe(3);
    expect(nextChain(1, false)).toBe(1);
    expect(nextChain(0, false)).toBe(0);
  });
});

describe("arranging the team", () => {
  it("puts one at the front, rests one in a jar, brings one back, with the limits", async () => {
    const { toFront, toJar, fromJar } = await import("./wild");
    const team = [member("norangi", 6), member("solbangul", 5), member("kkachi", 5)];
    const jars: Member[] = [];
    toFront(team, 2);
    expect(team.map((m) => m.id)).toEqual(["kkachi", "norangi", "solbangul"]);
    expect(toJar(team, jars, 1)).toBe("ok");
    expect(jars.map((m) => m.id)).toEqual(["norangi"]);
    expect(toJar(team, jars, 0)).toBe("ok");
    expect(toJar(team, jars, 0)).toBe("last");
    while (team.length < 6) team.push(member("solbangul", 5));
    expect(fromJar(team, jars, 0)).toBe("full");
    team.pop();
    expect(fromJar(team, jars, 0)).toBe("ok");
    expect(team.length).toBe(6);
  });

  it("caps health at its maximum when a save is loaded", async () => {
    const { capHp } = await import("./wild");
    const m = { ...member("kkachi", 6), hp: 999 };
    const low = { ...member("kkachi", 6), hp: -3 };
    capHp([m, low]);
    expect(m.hp).toBe(maxHp(m));
    expect(low.hp).toBe(0);
  });

  it("never leaves only worn-out spirits on the team", async () => {
    const { toJar } = await import("./wild");
    const tired = { ...member("norangi", 6), hp: 0 };
    const team = [tired, member("solbangul", 5)];
    const jars: Member[] = [];
    expect(toJar(team, jars, 1)).toBe("last");
    expect(toJar(team, jars, 0)).toBe("ok");
    expect(team.map((m) => m.id)).toEqual(["solbangul"]);
  });
});

describe("plan 03 on the team", () => {
  it("soup brings back breath and settles a stomach; a fight keeps only an upset stomach", async () => {
    const { settle } = await import("./wild");
    const m = member("norangi", 8);
    const f = memberFighter(m);
    expect(m.breath).toEqual({ bulssi: 15, eusdaegi: 10, keunsori: 10 });
    f.breath!.bulssi = 3;
    expect(m.breath!.bulssi).toBe(3);
    f.trouble = "numb";
    settle(m, f);
    expect(m.trouble).toBeNull();
    f.trouble = "stomach";
    settle(m, f);
    expect(m.trouble).toBe("stomach");
    healAll([m]);
    expect(m.breath!.bulssi).toBe(15);
    expect(m.trouble).toBeNull();
  });

  it("a charm on a spirit in trouble has × 1.2 the odds; wild spirits have a personality", () => {
    expect(catchChance("solbangul", 0.5, false, true)).toBeCloseTo(catchChance("solbangul", 0.5, false) * 1.2);
    expect(pickRustler([5, 6], 0, seeded(3)).personality).toBeDefined();
  });
});

describe("learning moves (plan 03 step 3)", () => {
  it("every learns entry is a real move, at a level, forest spirits at 8 and 12, kittens at 10 and 16", async () => {
    const { moves, spirits } = await import("./content");
    for (const [id, s] of Object.entries(spirits)) {
      for (const [lv, m] of s.learns ?? []) {
        expect(moves[m], `${id} learns ${m}`).toBeDefined();
        expect(Number.isInteger(lv)).toBe(true);
      }
    }
    expect((spirits.solbangul.learns ?? []).map(([lv]) => lv)).toEqual([8, 12]);
    expect((spirits.norangi.learns ?? []).map(([lv]) => lv)).toEqual([10, 16]);
  });

  it("a spirit met at a level knows its plain hit and the newest three", async () => {
    const { movesAt, knewAt, plainHit } = await import("./wild");
    expect(plainHit("norangi")).toBe("apbal");
    expect(movesAt("solbangul", 5)).toEqual(["momkung", "sollipchim", "ungkeurigi"]);
    expect(movesAt("solbangul", 8)).toEqual(["momkung", "sollipchim", "ungkeurigi", "solhyanggi"]);
    expect(movesAt("solbangul", 12)).toEqual(["momkung", "ungkeurigi", "solhyanggi", "solbangulsonagi"]);
    expect(knewAt("solbangul", 12)).toHaveLength(5);
  });

  it("learns into a free slot, or remembers it and says it's full; the inn swaps back any move it knew", async () => {
    const { learn, learnsBetween, swapMove } = await import("./wild");
    const s = member("solbangul", 7);
    expect(learnsBetween("solbangul", 7, 8)).toEqual(["solhyanggi"]);
    expect(learnsBetween("solbangul", 8, 13)).toEqual(["solbangulsonagi"]);
    expect(learn(s, "solhyanggi")).toBe("added");
    expect(s.moves).toHaveLength(4);
    expect(learn(s, "solbangulsonagi")).toBe("full");
    expect(s.moves).not.toContain("solbangulsonagi");
    expect(s.knew).toContain("solbangulsonagi");
    expect(swapMove(s, "momkung", "solbangulsonagi")).toBe(false);
    expect(swapMove(s, "sollipchim", "solbangulsonagi")).toBe(true);
    expect(s.moves).toEqual(["momkung", "solbangulsonagi", "ungkeurigi", "solhyanggi"]);
    expect(swapMove(s, "solbangulsonagi", "sollipchim")).toBe(true);
    expect(swapMove(s, "ungkeurigi", "bulssi")).toBe(false);
  });

  it("a caught spirit comes with the moves for its level", () => {
    const f = memberFighter({ ...member("kkachi", 9), moves: undefined });
    expect(f.moves).toEqual(["burikok", "dolgaebaram", "jansori"]);
    const w = wildFighter({ id: "kkachi", level: 12, rare: false });
    expect(w.moves).toEqual(["burikok", "jansori", "tteolbeungam", "ssonsalgachi"]);
  });
});

describe("growing up (plan 03 step 4)", () => {
  it("grows at its level into a form that exists, keeps its moves, gains the health the new body adds", async () => {
    const { growsInto, grow, stay } = await import("./wild");
    const k = { ...member("norangi", 15, 30), moves: ["apbal", "bulssi", "eusdaegi", "bulmeori"] };
    expect(growsInto(k)).toBeUndefined();
    k.level = 16;
    expect(growsInto(k)).toBe("gaehoju");
    stay(k);
    expect(growsInto(k)).toBeUndefined();
    k.level = 17;
    expect(growsInto(k)).toBe("gaehoju");
    const before = maxHp(k);
    expect(grow(k)).toBe("gaehoju");
    expect(k.id).toBe("gaehoju");
    expect(k.hp).toBe(30 + maxHp(k) - before);
    expect(k.moves).toEqual(["apbal", "bulssi", "eusdaegi", "bulmeori"]);
    expect(growsInto(k)).toBeUndefined();
    // A spirit with no grown form never grows.
    expect(growsInto(member("kkachi", 40))).toBeUndefined();
  });

  it("a chestnut burr grows at 10 and a pine cone at 14, and both go on learning", async () => {
    const { growsInto, grow, learnsBetween } = await import("./wild");
    const b = member("bamsongi", 10);
    expect(growsInto(b)).toBe("goseumdochi");
    expect(grow(b)).toBe("goseumdochi");
    expect(learnsBetween(b.id, 11, 12)).toEqual(["bamsongibyeorak"]);
    expect(growsInto(member("solbangul", 13))).toBeUndefined();
    expect(growsInto(member("solbangul", 14))).toBe("jangseung");
  });
});
