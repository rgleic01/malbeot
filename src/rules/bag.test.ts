import { describe, expect, it } from "vitest";
import { feed } from "./bag";
import { fullBreath } from "./engine";
import { maxHp, type Member } from "./wild";

const tired = (): Member => {
  const m: Member = { id: "norangi", level: 10, xp: 0, hp: 0, rare: false, breath: fullBreath("norangi"), trouble: "stomach" };
  for (const k of Object.keys(m.breath!)) m.breath![k] = 2;
  return m;
};

describe("rice balls", () => {
  it("give half its health and five breath a move, and settle an upset stomach", () => {
    const m = tired(), bag = { riceBalls: 2 };
    expect(feed(m, bag)).toBe("gave");
    expect(m.hp).toBe(Math.floor(maxHp(m) / 2));
    for (const n of Object.values(m.breath!)) expect(n).toBe(7);
    expect(m.trouble).toBeNull();
    expect(bag.riceBalls).toBe(1);
  });

  it("aren't wasted on a friend who's fine, and run out", () => {
    const m: Member = { id: "norangi", level: 10, xp: 0, hp: 0, rare: false, breath: fullBreath("norangi"), trouble: null };
    m.hp = maxHp(m);
    const bag = { riceBalls: 1 };
    expect(feed(m, bag)).toBe("notHungry");
    expect(bag.riceBalls).toBe(1);
    expect(feed(tired(), { riceBalls: 0 })).toBe("none");
  });
});
