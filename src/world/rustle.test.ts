import { describe, expect, it } from "vitest";
import { seeded } from "../rules/engine";
import { ForestMap } from "./forest";
import { RUSTLE, Rustling, spawnSpots, THEO, wakingPatch } from "./rustle";

const map = new ForestMap();
const inn = map.patches.find((p) => p.id === "inn")!;
const grass = inn.tiles.map((k) => k.split(",").map(Number) as [number, number]);

describe("rustling spots", () => {
  it("wakes a patch only when you're near its grass", () => {
    const [gx, gy] = grass[0];
    expect(wakingPatch(map, gx, gy)?.id).toBe("inn");
    const start = map.find("j")!;
    expect(wakingPatch(map, start.x, start.y)?.id).not.toBe("inn");
  });

  it("puts one or two spots on the patch's grass, on screen, apart from you and each other", () => {
    const rng = seeded(3);
    const [px, py] = grass[Math.floor(grass.length / 2)];
    let twos = 0;
    for (let i = 0; i < 300; i++) {
      const spots = spawnSpots(inn, px, py, 0, rng);
      expect(spots.length).toBeGreaterThanOrEqual(1);
      expect(spots.length).toBeLessThanOrEqual(2);
      if (spots.length === 2) {
        twos++;
        expect(Math.max(Math.abs(spots[0].x - spots[1].x), Math.abs(spots[0].y - spots[1].y))).toBeGreaterThan(RUSTLE.minGap);
      }
      for (const s of spots) {
        expect(map.isGrass(s.x, s.y)).toBe(true);
        expect(Math.max(Math.abs(s.x - px), Math.abs(s.y - py))).toBeGreaterThanOrEqual(RUSTLE.minGap);
        if (s.who.id === THEO) continue;
        expect(s.who.level).toBeGreaterThanOrEqual(4);
        expect(s.who.level).toBeLessThanOrEqual(5);
      }
    }
    expect(twos).toBeGreaterThan(60);
  });

  it("is only 티오 about one time in forty, and never twice at once; at night it's the night crowd, four levels up", () => {
    const rng = seeded(8);
    const [px, py] = grass[Math.floor(grass.length / 2)];
    let theo = 0, n = 0;
    for (let i = 0; i < 8000; i++) {
      const spots = spawnSpots(inn, px, py, 0, rng, 1, "night");
      n++;
      expect(spots.filter((s) => s.who.id === THEO).length).toBeLessThanOrEqual(1);
      if (spots.some((s) => s.who.id === THEO)) theo++;
      for (const s of spots) if (s.who.id !== THEO) expect([8, 9]).toContain(s.who.level);
      for (const s of spots) expect(["kkachi", "solbangul"]).not.toContain(s.who.id);
    }
    expect(theo / n).toBeGreaterThan(0.018);
    expect(theo / n).toBeLessThan(0.033);
  });

  it("keeps spots waiting, and rests the patch after a fight", () => {
    const r = new Rustling(map);
    const [gx, gy] = grass[0];
    const rng = seeded(11);
    const fresh = r.step(gx, gy, 0, rng);
    expect(fresh.length).toBeGreaterThan(0);
    // Still there while you walk about; nothing new on top.
    expect(r.step(gx, gy, 0, rng)).toEqual([]);
    expect(r.spots).toEqual(fresh);
    const spot = fresh[0];
    expect(r.at(spot.x, spot.y)).toBe(spot);
    r.fought(spot);
    expect(r.spots.length).toBe(0);
    for (let i = 0; i < RUSTLE.rest - 1; i++) expect(r.step(gx, gy, 0, rng)).toEqual([]);
    expect(r.step(gx, gy, 0, rng).length).toBeGreaterThan(0);
  });

  it("dev: a forced spirit is the next to rustle, once", () => {
    const r = new Rustling(map);
    const [gx, gy] = grass[0];
    r.force = { id: "mongdang", level: 9, rare: true };
    const fresh = r.step(gx, gy, 0, seeded(11));
    expect(fresh[0].who).toEqual({ id: "mongdang", level: 9, rare: true });
    expect(r.force).toBeUndefined();
  });

  it("never makes a spot out of nothing: no grass near, no spots", () => {
    const r = new Rustling(map);
    const j = map.find("@")!;
    expect(wakingPatch(map, j.x, j.y)).toBeUndefined();
    expect(r.step(j.x, j.y, 0, seeded(1))).toEqual([]);
  });
});
