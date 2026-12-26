import { describe, expect, it } from "vitest";
import { TIPS } from "./tips";

/** Every moment the game fires a tip (grep `tip(` in src). */
const FIRED = ["learnFull", "forest", "talk", "rustle", "wild", "moves", "charm", "charmsLow", "caught", "team2", "fainted", "jar", "aloyMenu", "huntUnlocked", "chain2", "bell", "shout", "breath", "saved", "person", "rumour", "night", "riceball", "trouble", "personality", "grow"];

describe("tips", () => {
  it("have unique ids and only use moments the game fires", () => {
    expect(new Set(TIPS.map((t) => t.id)).size).toBe(TIPS.length);
    for (const t of TIPS) expect(FIRED, t.id).toContain(t.trigger);
  });

  it("cover everything the help page must answer (plan 03)", () => {
    const topics = new Set(TIPS.map((t) => t.topic));
    for (const need of ["keys", "types", "shouts", "catching", "charms", "team", "inn", "hunt", "chain", "bell", "english", "breath", "saving"]) {
      expect(topics, need).toContain(need);
    }
  });
});
