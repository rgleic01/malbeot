import { describe, expect, it } from "vitest";
import golden from "../../content/battle/golden.json";
import { moves, script, spirits } from "./content";
import {
  act, damage, isShoutTurn, legalMoves, makeFighter, pickShout, round, seeded, stats, typeMul, usedUp,
  type BattleEvent, type Rng,
} from "./engine";
import { attach, fill } from "./particles";

/** A random source that returns the given values in turn, then repeats the last. */
const fixed = (...values: number[]): Rng => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
};
const events = () => {
  const list: BattleEvent[] = [];
  return { list, sink: (e: BattleEvent) => list.push(e) };
};

describe("golden examples", () => {
  it.each(golden.stats)("stats of $id at level $level", ({ id, level, hp, attack, defence, speed }) => {
    expect(stats(id, level)).toEqual({ hp, attack, defence, speed });
  });

  it.each(golden.damage)("$attacker $move → $defender = $damage", (ex) => {
    const a = makeFighter(ex.attacker, ex.attackerLevel);
    const d = makeFighter(ex.defender, ex.defenderLevel);
    Object.assign(a.st, (ex as { attackerSteps?: object }).attackerSteps);
    Object.assign(d.st, (ex as { defenderSteps?: object }).defenderSteps);
    const e = ex as { crit?: boolean; roll?: number; scale?: number };
    expect(damage(a, d, moves[ex.move], { crit: e.crit ?? false, roll: e.roll ?? 1, scale: e.scale ?? 1 })).toBe(ex.damage);
  });

  it.each(golden.ticks)("$trouble on $id at level $level ($max health) takes $tick a turn", ({ id, level, trouble, max, tick }) => {
    const a = makeFighter("solbangul", 10);
    const b = makeFighter(id, level, "rival", { trouble: trouble as "burn" | "stomach" });
    expect(b.max).toBe(max);
    const { list, sink } = events();
    round(a, b, "ungkeurigi", "eusdaegi", fixed(0.99), sink);
    expect(list.find((e) => e.k === "tick")).toMatchObject({ who: "rival", trouble, amount: tick });
  });

  it.each(golden.typeMultiplier)("%s on %s is ×%s", (a, d, m) => {
    expect(typeMul(a as string, d as string)).toBe(m);
  });

  it("plain moves are always ×1", () => {
    expect(typeMul(null, "water")).toBe(1);
  });
});

describe("particles", () => {
  it.each(script.particleTests)("%s + %s = %s", (word, pair, expected) => {
    expect(attach(word, pair)).toBe(expected);
  });

  it("fills every placeholder in a line", () => {
    expect(fill("{A:은/는} 레벨 {N:이/가} 되었다!", { A: "노랑이", N: 6 })).toBe("노랑이는 레벨 6이 되었다!");
    expect(fill("{A:은/는} {M:을/를} 배웠다!", { A: "물범", M: "물벼락" })).toBe("물범은 물벼락을 배웠다!");
    expect(fill("{A}의 {M}!", { A: "풀쾡이", M: "풀잎칼" })).toBe("풀쾡이의 풀잎칼!");
  });

  it("every Korean template in the script uses only known placeholders", () => {
    const all = JSON.stringify(script) + JSON.stringify(moves);
    for (const [, name] of all.matchAll(/\{([A-Z])[:}]/g)) expect("ABMN").toContain(name);
  });
});

describe("turn order", () => {
  it("the faster spirit goes first", () => {
    const a = makeFighter("pulkwaengi", 5, "player"); // speed 11
    const b = makeFighter("norangi", 5, "rival"); // speed 10
    const { list, sink } = events();
    round(a, b, "kkaemul", "apbal", fixed(0.5), sink);
    expect(list.filter((e) => e.k === "use").map((e) => e.who)).toEqual(["player", "rival"]);
  });

  it("숨죽이기 and the attack after it go first, and that attack hits ×1.8", () => {
    const a = makeFighter("pulkwaengi", 6, "player");
    const b = makeFighter("pulkwaengi", 12, "rival"); // much faster
    const first = events();
    round(a, b, "sumjugigi", "kkaemul", fixed(0.5), first.sink);
    expect(first.list.find((e) => e.k === "use")).toMatchObject({ who: "player", move: "sumjugigi" });
    const hitOnHider = first.list.find((e) => e.k === "hit");
    expect(hitOnHider && hitOnHider.k === "hit" && hitOnHider.calc.scale).toBe(0.5);
    const second = events();
    round(a, b, "kkaemul", "kkaemul", fixed(0.5), second.sink);
    const hit = second.list.find((e) => e.k === "hit");
    expect(hit).toMatchObject({ who: "player", ambush: true });
    expect(hit?.k === "hit" && hit.calc.scale).toBe(1.8);
    expect(a.ambush).toBe(false);
  });

  it("a tie is a coin flip", () => {
    const whoFirst = (r: number) => {
      const a = makeFighter("norangi", 5, "player");
      const b = makeFighter("norangi", 5, "rival");
      const { list, sink } = events();
      round(a, b, "apbal", "apbal", fixed(r, 0.5), sink);
      return list.find((e) => e.k === "use")?.who;
    };
    expect(whoFirst(0.2)).toBe("player");
    expect(whoFirst(0.8)).toBe("rival");
  });

  it("a worn-out spirit does not act", () => {
    const a = makeFighter("norangi", 45, "player");
    const b = makeFighter("godeungeo", 5, "rival");
    b.hp = 1;
    const { list, sink } = events();
    round(a, b, "apbal", "baechigi", fixed(0.5), sink);
    expect(list.filter((e) => e.k === "use")).toHaveLength(1);
    expect(list.at(-1)).toEqual({ k: "faint", who: "rival" });
  });
});

describe("moves", () => {
  it("steps stop at their limits and say so", () => {
    const a = makeFighter("norangi", 6, "player");
    const b = makeFighter("godeungeo", 6, "rival");
    const { list, sink } = events();
    for (let i = 0; i < 3; i++) act(a, b, "eusdaegi", fixed(0.5), sink);
    expect(a.st.attack).toBe(2);
    expect(list.filter((e) => e.k === "steps").map((e) => e.k === "steps" && e.changed)).toEqual([true, true, false]);
  });

  it("a move with uses runs out", () => {
    const a = makeFighter("godeungeo", 6, "player");
    const b = makeFighter("norangi", 6, "rival");
    a.hp = 5;
    act(a, b, "natjam", fixed(0.5));
    expect(a.hp).toBe(5 + Math.round(a.max * 0.3));
    expect(usedUp(a, "natjam")).toBe(true);
    expect(legalMoves(a)).not.toContain("natjam");
  });

  it("the first fight hides typed moves", () => {
    expect(legalMoves(makeFighter("norangi", 5, "player", { plain: true }))).toEqual(["apbal", "eusdaegi", "keunsori"]);
  });

  it("burns tick 1/20 of full health at the end of the turn", () => {
    const a = makeFighter("norangi", 12, "player");
    const b = makeFighter("pulkwaengi", 12, "rival");
    b.trouble = "burn";
    const { list, sink } = events();
    round(a, b, "eusdaegi", "jjaeryeobogi", fixed(0.5), sink);
    expect(list.at(-1)).toEqual({ k: "tick", who: "rival", trouble: "burn", amount: Math.round(b.max / 20), hp: b.hp });
  });
});

describe("the shout", () => {
  it("comes on turn 2 and every third turn after it", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].filter(isShoutTurn)).toEqual([2, 5, 8]);
  });

  it("read right: the hit is halved and your attack lands ×1.5", () => {
    const a = makeFighter("norangi", 6, "player");
    const b = makeFighter("godeungeo", 6, "rival");
    a.read = true;
    const { list, sink } = events();
    round(a, b, "apbal", "mulbyeorak", fixed(0.5), sink);
    const hits = list.filter((e) => e.k === "hit");
    expect(hits.map((h) => h.k === "hit" && [h.who, h.calc.scale])).toEqual([["player", 1.5], ["rival", 0.5]]);
    expect(a.read).toBe(false);
  });

  it("is never the same twice in a row", () => {
    const rng = seeded(7);
    let last = -1;
    for (let i = 0; i < 500; i++) {
      const next = pickShout(script.shouts.length, last, rng);
      expect(next).not.toBe(last);
      expect(next).toBeGreaterThanOrEqual(0);
      expect(next).toBeLessThan(script.shouts.length);
      last = next;
    }
  });
});

describe("the can't-lose rule", () => {
  it("leaves 1 health, then his attacks do 1 and never finish you", () => {
    const a = makeFighter("norangi", 5, "player", { cantLose: true });
    const b = makeFighter("godeungeo", 45, "rival");
    const { list, sink } = events();
    act(b, a, "baechigi", fixed(0.5), sink);
    expect(a.hp).toBe(1);
    expect(list.map((e) => e.k)).toEqual(["use", "hit", "holdOn"]);
    a.hp = 4;
    act(b, a, "baechigi", fixed(0.5));
    expect(a.hp).toBe(3);
    a.hp = 1;
    act(b, a, "baechigi", fixed(0.5));
    expect(a.hp).toBe(1);
  });
});

describe("content", () => {
  it("every spirit's moves exist, and every move has an effect", () => {
    for (const s of Object.values(spirits)) for (const m of s.moves) expect(moves[m]?.fx).toBeTruthy();
  });
});

describe("a turn spent on something else", () => {
  it("lets only the other side act", () => {
    const a = makeFighter("norangi", 6, "player"), b = makeFighter("solbangul", 5, "rival");
    const events: string[] = [];
    round(a, b, null, "momkung", seeded(1), (e) => events.push(e.k + ":" + ("who" in e ? e.who : "")));
    expect(events.filter((e) => e.startsWith("use"))).toEqual(["use:rival"]);
    expect(a.hp).toBeLessThan(a.max);
    expect(b.hp).toBe(b.max);
  });
});
