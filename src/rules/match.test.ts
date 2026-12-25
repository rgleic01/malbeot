import { describe, expect, it } from "vitest";
import { KITTENS, script } from "./content";
import { seeded } from "./engine";
import { afterBattle, Battle, grownUpUnlocked, setupFor, startProgress } from "./match";

describe("the run of battles", () => {
  it("he takes the kitten that beats yours", () => {
    expect(startProgress("norangi").rival).toBe("godeungeo");
    expect(startProgress("godeungeo").rival).toBe("pulkwaengi");
    expect(startProgress("pulkwaengi").rival).toBe("norangi");
  });

  it("first fight: level 5 each, no typed moves, no shouts, random rival, can't lose", () => {
    const s = setupFor(startProgress("norangi"), "first");
    expect(s).toMatchObject({ brain: "random", shouts: false, player: { level: 5, plain: true, cantLose: true }, rival: { level: 5, plain: true } });
  });

  it("you can't lose the first fight", () => {
    for (const kitten of KITTENS) {
      for (let seed = 1; seed <= 200; seed++) {
        const rng = seeded(seed);
        const b = new Battle(setupFor(startProgress(kitten), "first"));
        // The player does nothing useful: shows off forever (until it stops changing anything).
        while (!b.winner() && b.turn < 400) {
          b.begin(rng);
          b.resolve(kitten === "godeungeo" ? "ttansaenggak" : kitten === "norangi" ? "eusdaegi" : "jjaeryeobogi", undefined, rng);
        }
        expect(b.winner()).not.toBe("rival");
        expect(b.player.hp).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("after the first fight you reach level 6 and learn the typed move; he stays at 5", () => {
    const { progress, levelUp, learned } = afterBattle(startProgress("pulkwaengi"), "first", true);
    expect(levelUp).toBe(6);
    expect(learned).toBe("pullipkal");
    expect(progress).toMatchObject({ playerLevel: 6, rivalLevel: 5, learned: true });
    expect(grownUpUnlocked(progress)).toBe(false);
  });

  it("a rematch win puts him at your level; a loss gives you a level", () => {
    let p = afterBattle(startProgress("norangi"), "first", true).progress;
    p = afterBattle(p, "rematch", true).progress;
    expect([p.playerLevel, p.rivalLevel]).toEqual([6, 6]);
    expect(grownUpUnlocked(p)).toBe(true);
    const lost = afterBattle(p, "rematch", false);
    expect(lost.levelUp).toBe(7);
    expect([lost.progress.playerLevel, lost.progress.rivalLevel]).toEqual([7, 6]);
    expect(setupFor(lost.progress, "rematch")).toMatchObject({ brain: "proper", shouts: true, player: { id: "norangi", level: 7 }, rival: { id: "godeungeo", level: 6 } });
  });

  it("all grown up: both final forms at level 45", () => {
    expect(setupFor(startProgress("godeungeo"), "giants")).toMatchObject({ player: { id: "haetae", level: 45 }, rival: { id: "pyobeom", level: 45 } });
  });
});

describe("a battle", () => {
  it("shouts on turn 2 and then uses his typed move; reading it right is reported", () => {
    const rng = seeded(3);
    const b = new Battle(setupFor({ ...startProgress("norangi"), playerLevel: 30 }, "rematch"));
    b.begin(rng);
    b.resolve("eusdaegi", undefined, rng);
    const t2 = b.begin(rng);
    expect(t2.shout).toBeDefined();
    expect(t2.rivalMove).toBe("mulbyeorak");
    const right = script.shouts[t2.shout!].stance;
    const { readRight, events } = b.resolve("eusdaegi", right, rng);
    expect(readRight).toBe(true);
    const hit = events.find((e) => e.k === "hit" && e.who === "rival");
    expect(hit?.k === "hit" && hit.readDef).toBe(true);
  });

  it("a wrong answer changes nothing at all", () => {
    const run = (stance: "block" | "dodge" | "counter" | undefined) => {
      const rng = seeded(11);
      const b = new Battle(setupFor({ ...startProgress("norangi"), playerLevel: 30 }, "rematch"));
      b.begin(rng);
      b.resolve("eusdaegi", undefined, rng);
      const t2 = b.begin(rng);
      const wrong = (["block", "dodge", "counter"] as const).find((s) => s !== script.shouts[t2.shout!].stance)!;
      return b.resolve("apbal", stance ?? wrong, rng).events;
    };
    expect(run(undefined)).toEqual(run(undefined));
    const rngA = seeded(11);
    const plain = new Battle(setupFor({ ...startProgress("norangi"), playerLevel: 30 }, "rematch"));
    plain.begin(rngA);
    plain.resolve("eusdaegi", undefined, rngA);
    plain.begin(rngA);
    expect(run(undefined)).toEqual(plain.resolve("apbal", undefined, rngA).events);
  });

  it("the first fight never shouts", () => {
    const rng = seeded(5);
    const b = new Battle(setupFor(startProgress("norangi"), "first"));
    for (let i = 0; i < 6; i++) {
      expect(b.begin(rng).shout).toBeUndefined();
      b.resolve("eusdaegi", undefined, rng);
    }
  });
});
