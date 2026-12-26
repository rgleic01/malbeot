import { describe, expect, it } from "vitest";
import { newSave } from "../state/save";
import { currentGoal } from "./goals";
import { NIGHT, patchLevels, sleep } from "./night";
import { maxHp, wildSpirits } from "./wild";

describe("the forest at night", () => {
  it("puts every patch four levels up", () => {
    expect(patchLevels([4, 5], "night")).toEqual([8, 9]);
    expect(patchLevels([4, 5], "evening")).toEqual([4, 5]);
    expect(NIGHT.hear).toBeGreaterThan(NIGHT.see);
  });

  it("changes the crowd: magpies and pine cones asleep, owls and straw shoes out, brooms and fireflies twice as likely", () => {
    const ev = wildSpirits("evening"), night = wildSpirits("night");
    const all = (p: Record<string, string[]>) => Object.values(p).flat();
    expect(all(ev)).toContain("kkachi");
    expect(all(night)).not.toContain("kkachi");
    expect(all(night)).not.toContain("solbangul");
    expect(all(night)).toContain("bueongi");
    expect(all(ev)).not.toContain("jipsin");
    expect(night.rarely.filter((id) => id === "mongdang")).toHaveLength(2);
    expect(night.sometimes.filter((id) => id === "banditbul")).toHaveLength(2);
    expect(ev.sometimes.filter((id) => id === "banditbul")).toHaveLength(1);
  });

  it("a bed does what soup does, ends the rumour and wakes you at the time you chose", () => {
    const s = newSave("T", "norangi", { x: 1, y: 1 });
    s.team[0].hp = 1;
    s.charms = 2;
    s.people = { bamjumneun: { wins: 1, fights: 1, ready: false, met: true } };
    s.rumour = { patch: "grove", last: "grove" };
    sleep(s, "night");
    expect(s.team[0].hp).toBe(maxHp(s.team[0]));
    expect(s.charms).toBe(10);
    expect(s.people.bamjumneun.ready).toBe(true);
    expect(s.rumour).toEqual({ last: "grove" });
    expect(s.time).toBe("night");
    expect(s.tab).toBe(1);
  });

  it("the goal line goes on to sleeping, then the night, once 정호 is beaten", () => {
    const s = newSave("T", "norangi", { x: 1, y: 1 });
    Object.assign(s.flags, { aloy: true, hunted: true, jeongho: true });
    s.book.solbangul = { seen: 1, caught: 1 };
    expect(currentGoal(s)?.id).toBe("sleep");
    s.flags.slept = true;
    expect(currentGoal(s)?.id).toBe("night");
    s.flags.night = true;
    expect(currentGoal(s)?.id).toBe("grow");
  });
});
