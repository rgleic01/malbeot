import { describe, expect, it } from "vitest";
import { eraseSlot, loadSlot, newSave, parseSave, SAVE_VERSION, slotSummary, writeSlot, type Storage } from "./save";

function memory(): Storage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe("saves", () => {
  it("round-trips through a slot", () => {
    const store = memory();
    const s = newSave("Rob", "norangi", { x: 36, y: 49 });
    writeSlot(0, s, store);
    const back = loadSlot(0, store)!;
    expect(back.name).toBe("Rob");
    expect(back.team).toEqual([{ id: "norangi", level: 6, xp: 0, hp: 0, rare: false }]);
    expect(loadSlot(1, store)).toBeNull();
    eraseSlot(0, store);
    expect(loadSlot(0, store)).toBeNull();
  });

  it("loads a real save from version 1", () => {
    // Written by the first build that saved (plan 02, step 2).
    const v1 = '{"version":1,"name":"Ana","kitten":"godeungeo","at":{"x":20,"y":41,"dir":"left"},"team":[{"id":"godeungeo","level":7,"xp":12,"hp":30,"rare":false},{"id":"solbangul","level":5,"xp":0,"hp":21,"rare":true}],"jars":[],"book":{"godeungeo":{"seen":1,"caught":1},"solbangul":{"seen":3,"caught":1},"mikkuraji":{"seen":1,"caught":0}},"charms":8,"chain":0,"tab":1,"flags":{"shortcut":false,"broom":false,"jeongho":false,"hunt":true},"savedAt":1798200000000}';
    const s = parseSave(v1)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.at).toEqual({ x: 20, y: 41, dir: "left" });
    expect(s.team[1].rare).toBe(true);
    expect(slotSummary(s)).toEqual({ level: 7, pages: 2 });
  });

  it("fills in anything missing and refuses what isn't a save", () => {
    const s = parseSave('{"version":1,"name":"A","kitten":"norangi","at":{"x":1,"y":2},"team":[{"id":"norangi","level":6}]}')!;
    expect(s.charms).toBe(10);
    expect(s.flags.shortcut).toBe(false);
    expect(s.at.dir).toBe("down");
    for (const bad of [null, "", "nonsense", "{}", '{"version":1}', '{"version":1,"name":"A","kitten":"x","at":{},"team":[]}']) {
      expect(parseSave(bad), String(bad)).toBeNull();
    }
  });

  it("leaves a save from a newer build alone", () => {
    expect(parseSave(JSON.stringify({ ...newSave("A", "norangi", { x: 0, y: 0 }), version: SAVE_VERSION + 1 }))).toBeNull();
  });
});

describe("fields added later", () => {
  it("gives an older version-1 save the defaults for the flags added later", () => {
    const old = { version: 1, name: "Ana", kitten: "norangi", at: { x: 1, y: 2, dir: "up" }, team: [{ id: "norangi", level: 6, xp: 0, hp: 20, rare: false }], flags: { shortcut: true } };
    const s = parseSave(JSON.stringify(old))!;
    expect(s.flags).toEqual({ shortcut: true, broom: false, jeongho: false, hunt: false, aloy: false, met: false, eggs: false, hunted: false });
    expect(s.innFriends).toBe(1);
  });
});
