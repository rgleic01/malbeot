import { describe, expect, it } from "vitest";
import castJson from "../../content/story/cast.json";
import { SFX_NAMES } from "../audio/sfxNames";
import { ForestMap } from "../world/forest";
import { spirits, type Line } from "./content";
import { checkScene, playScene, type Known, type Scene, type SceneHost } from "./scene";

const files = import.meta.glob("../../content/story/s*.json", { eager: true }) as Record<string, { default: Scene }>;
const scenes = Object.values(files).map((m) => m.default);
const map = new ForestMap();
const known: Known = {
  cast: new Set(Object.keys(castJson.cast)),
  sounds: new Set(SFX_NAMES),
  spirits: new Set(Object.keys(spirits)),
  places: new Set(castJson.places),
  letters: new Set(map.rows.join("")),
};

describe("scenes", () => {
  it("every scene's people, sounds, spirits, places and lines exist", () => {
    expect(scenes.length).toBeGreaterThan(0);
    for (const s of scenes) expect(checkScene(s, known), s.id).toEqual([]);
    expect(new Set(scenes.map((s) => s.id)).size).toBe(scenes.length);
  });

  it("every tile a scene uses on the forest map can be stood on", () => {
    for (const s of scenes.filter((x) => x.place === "forest")) {
      const tiles = JSON.stringify(s.steps).match(/"(?:at|to)":\[(\d+),(\d+)\]/g) ?? [];
      for (const t of tiles) {
        const [x, y] = t.match(/\d+/g)!.map(Number);
        expect(map.walkable(map.at(x, y), { shortcut: true, clearing: true }), `${s.id} ${x},${y}`).toBe(true);
      }
    }
  });

  it("catches unknown people, sounds, spirits and kinds", () => {
    const bad: Scene = { id: "x", place: "moon", steps: [
      { say: "nobody", line: { ko: "a", en: "b" } }, { sound: "kazoo" }, { fight: "jeongho", team: [["dragon", 5]] },
      { ask: null, options: [{ line: { ko: "a", en: "b" } }] }, { light: "noon" } as never, { dance: 1 } as never,
    ] };
    const errs = checkScene(bad, known).join("\n");
    for (const w of ["unknown place moon", "unknown person nobody", "unknown sound kazoo", "unknown spirit dragon", "two or three options", "unknown light noon", "unknown step"]) {
      expect(errs).toContain(w);
    }
  });
});

/** A host that records what happens and answers with `answer`. */
function fakeHost(answer = 0, won = true) {
  const flags = new Map<string, boolean>();
  const log: string[] = [];
  const host: SceneHost = {
    say: async (who, line) => void log.push(`say ${who} ${line.en}`),
    ask: async (_w, options: Line[]) => (log.push(`ask ${options.length}`), answer),
    walk: async (who, to, _run, fast) => void log.push(`walk ${who} ${JSON.stringify(to)}${fast ? " fast" : ""}`),
    face: (who, dir) => void log.push(`face ${who} ${dir}`),
    show: (who) => void log.push(`show ${who}`),
    hide: (who) => void log.push(`hide ${who}`),
    give: (what, n) => void log.push(`give ${what} ${n}`),
    flag: (name, v) => void flags.set(name, v),
    getFlag: (name) => !!flags.get(name),
    goal: (line) => void log.push(`goal ${line?.en ?? "null"}`),
    sound: (n) => void log.push(`sound ${n}`),
    light: async (l, fast) => void log.push(`light ${l}${fast ? " fast" : ""}`),
    wait: async (ms) => void log.push(`wait ${ms}`),
    shake: () => void log.push("shake"),
    fight: async (who) => (log.push(`fight ${who}`), won),
    map: async (p) => void log.push(`map ${p}`),
  };
  return { host, log, flags };
}

const L = (en: string) => ({ ko: "TODO", en });
const scene: Scene = { id: "t", place: "forest", steps: [
  { say: "aloy", line: L("hello") },
  { ask: null, options: [{ line: L("a"), flag: "picked.a", then: [{ say: "aloy", line: L("you said a") }] }, { line: L("b"), then: [{ give: "money", n: 5 }] }] },
  { wait: 500 },
  { fight: "jeongho", team: [["dukkeobi", 5]], win: [{ flag: "won" }], lose: [{ say: "jeongho", line: L("ha") }] },
  { if: "picked.a", then: [{ say: "aloy", line: L("remembered") }], else: [{ say: "aloy", line: L("forgot") }] },
  { light: "dusk" },
] };

describe("playing a scene", () => {
  it("answers change what comes back, and small things later", async () => {
    const a = fakeHost(0);
    await playScene(scene, a.host);
    expect(a.log).toContain("say aloy you said a");
    expect(a.log).toContain("say aloy remembered");
    expect(a.flags.get("won")).toBe(true);
    const b = fakeHost(1, false);
    await playScene(scene, b.host);
    expect(b.log).toContain("give money 5");
    expect(b.log).toContain("say aloy forgot");
    expect(b.log).toContain("say jeongho ha");
  });

  it("skipping runs the rest fast: nothing said or waited for, but flags, gifts and light still happen, and fights are played", async () => {
    const a = fakeHost(1);
    let n = 0;
    await playScene(scene, a.host, () => ++n > 1);
    expect(a.log[0]).toBe("say aloy hello");
    expect(a.log.filter((l) => l.startsWith("say"))).toHaveLength(1);
    expect(a.log).not.toContain("ask 2");
    expect(a.flags.get("picked.a")).toBe(true);
    expect(a.log).not.toContain("wait 500");
    expect(a.log).toContain("fight jeongho");
    expect(a.log).toContain("light dusk fast");
  });
});
