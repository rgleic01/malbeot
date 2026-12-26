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
    expect(back.team).toEqual([{ id: "norangi", level: 6, xp: 0, hp: 0, rare: false, personality: "brave", breath: { bulssi: 15, eusdaegi: 10, keunsori: 10 }, trouble: null, moves: ["apbal", "bulssi", "eusdaegi", "keunsori"], knew: ["apbal", "bulssi", "eusdaegi", "keunsori"] }]);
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
    expect(s.flags).toEqual({ shortcut: true, broom: false, jeongho: false, hunt: false, aloy: false, met: false, eggs: false, hunted: false, clearing: false, slept: false, night: false });
    expect(s.people).toEqual({});
    expect(s.rumour).toEqual({});
    expect(s.innFriends).toBe(1);
  });
});

describe("version 2 (plan 03)", () => {
  // A plan-02 save at the end of an evening: 정호 beaten, a full team and a jar (written by the build of 26 Dec 2026).
  const plan02 = '{"version":1,"name":"Rob","kitten":"norangi","at":{"x":36,"y":9,"dir":"up"},"team":[{"id":"norangi","level":9,"xp":40,"hp":12,"rare":false},{"id":"solbangul","level":7,"xp":20,"hp":31,"rare":false},{"id":"dukkeobi","level":7,"xp":3,"hp":0,"rare":false}],"jars":[{"id":"mongdang","level":7,"xp":0,"hp":30,"rare":true}],"book":{"norangi":{"seen":1,"caught":1},"solbangul":{"seen":4,"caught":1},"dukkeobi":{"seen":3,"caught":1},"godeungeo":{"seen":1,"caught":0},"mongdang":{"seen":1,"caught":1,"rare":true}},"charms":6,"chain":3,"tab":2,"flags":{"shortcut":true,"broom":true,"jeongho":true,"hunt":true,"aloy":true,"met":true,"eggs":false},"innFriends":3,"savedAt":1798300000000}';

  it("migrates a plan-02 save: moves kept, full breath, a personality each, the kitten's own", () => {
    const s = parseSave(plan02)!;
    expect(s.version).toBe(2);
    expect(s.team.map((m) => [m.id, m.level, m.hp])).toEqual([["norangi", 9, 12], ["solbangul", 7, 31], ["dukkeobi", 7, 0]]);
    expect(s.team[0].personality).toBe("brave");
    for (const m of [...s.team, ...s.jars]) {
      expect(["brave", "stubborn", "calm", "easygoing", "timid", "hasty"]).toContain(m.personality);
      expect(m.trouble).toBeNull();
      expect(Object.values(m.breath).every((n) => n > 0)).toBe(true);
    }
    expect(s.team[0].breath).toEqual({ bulssi: 15, eusdaegi: 10, keunsori: 10 });
    expect(s.jars[0].rare).toBe(true);
    expect(s.answers).toEqual({});
    expect(s.bag).toEqual({ riceBalls: 0 });
    expect(s.time).toBe("evening");
    expect(s.flags.jeongho).toBe(true);
    expect(s.flags.hunted).toBe(true);
  });

  it("keeps breath spent and an upset stomach, and nothing it shouldn't", () => {
    const s = newSave("A", "pulkwaengi", { x: 0, y: 0 });
    s.team[0].breath.pullipkal = 4;
    s.team[0].trouble = "stomach";
    const back = parseSave(JSON.stringify(s))!;
    expect(back.team[0].breath.pullipkal).toBe(4);
    expect(back.team[0].trouble).toBe("stomach");
    expect(back.team[0].personality).toBe("hasty");
    const odd = parseSave(JSON.stringify({ ...s, team: [{ ...s.team[0], trouble: "numb", breath: { pullipkal: 99 } }] }))!;
    expect(odd.team[0].trouble).toBeNull();
    expect(odd.team[0].breath.pullipkal).toBe(15);
  });
});

describe("moves in the save (plan 03 step 3)", () => {
  it("keeps the moves known and every move known before; drops what isn't a move", () => {
    const s = newSave("A", "norangi", { x: 0, y: 0 });
    s.team[0].moves = ["apbal", "bulmeori", "eusdaegi", "keunsori"];
    s.team[0].knew = ["apbal", "bulssi", "eusdaegi", "keunsori", "bulmeori", "nonsense"];
    const back = parseSave(JSON.stringify(s))!;
    expect(back.team[0].moves).toEqual(["apbal", "bulmeori", "eusdaegi", "keunsori"]);
    expect(back.team[0].knew).toEqual(["apbal", "bulssi", "eusdaegi", "keunsori", "bulmeori"]);
    expect(back.team[0].breath.bulmeori).toBe(10);
  });

  it("a placeholder move learned before the content came becomes the real one", () => {
    const s = newSave("A", "norangi", { x: 0, y: 0 });
    s.team[0].moves = ["apbal", "bulmeori", "eusdaegi", "p_norangi16"];
    s.team[0].knew = ["apbal", "bulssi", "eusdaegi", "bulmeori", "p_norangi16"];
    const back = parseSave(JSON.stringify(s))!;
    expect(back.team[0].moves).toEqual(["apbal", "bulmeori", "eusdaegi", "tteugeounapbal"]);
    expect(back.team[0].knew).toContain("tteugeounapbal");
  });

  it("gives an old spirit the moves it had", () => {
    const old = { version: 1, name: "A", kitten: "godeungeo", at: { x: 1, y: 2 }, team: [{ id: "godeungeo", level: 12, xp: 0, hp: 20 }] };
    expect(parseSave(JSON.stringify(old))!.team[0].moves).toEqual(["baechigi", "mulbyeorak", "natjam", "ttansaenggak"]);
  });
});
