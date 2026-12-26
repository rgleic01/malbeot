import { describe, expect, it } from "vitest";
import { ForestMap, LANDMARK_LETTER, type Landmark } from "./forest";

const map = new ForestMap();
const closed = { shortcut: false };

describe("the forest layout", () => {
  it("is the size the plan asks for, with you, 정호, the inn and the shrine on it", () => {
    expect([map.width, map.height]).toEqual([72, 54]);
    for (const ch of "@jHSb") expect(map.find(ch), ch).toBeDefined();
  });

  it("gives every patch three different landmarks on its screen, never the water and the bridge together", () => {
    expect(map.patches).toHaveLength(6);
    for (const p of map.patches) {
      const names = Object.keys(p.landmarks) as Landmark[];
      expect(names, p.id).toHaveLength(3);
      expect(names.includes("water") && names.includes("bridge"), p.id).toBe(false);
      for (const n of names) {
        const [x, y] = p.landmarks[n]!;
        expect(map.at(x, y), `${p.id} ${n}`).toBe(LANDMARK_LETTER[n]);
        // On one screen with the patch: a screen is about 27 x 15 tiles.
        expect(Math.abs(x - p.at[0]), `${p.id} ${n}`).toBeLessThanOrEqual(13);
        expect(Math.abs(y - p.at[1]), `${p.id} ${n}`).toBeLessThanOrEqual(7);
      }
      expect(p.tiles.length, p.id).toBeGreaterThan(10);
    }
  });

  it("lets you walk from the inn to the shrine without the shortcut", () => {
    const start = map.find("@")!, goal = map.find("j")!;
    expect(reach(start, closed).has(`${goal.x},${goal.y}`)).toBe(true);
  });

  it("only lets you jump down a ledge", () => {
    const v = map.find("v")!;
    expect(map.step(v.x, v.y - 1, "down", closed)).toEqual({ x: v.x, y: v.y + 1, jump: true });
    expect(map.step(v.x, v.y + 1, "up", closed)).toBeNull();
  });

  it("makes the way home shorter than the way out", () => {
    const start = map.find("@")!, shrine = map.find("j")!;
    const out = distance(start, shrine, closed), home = distance(shrine, start, closed);
    expect(home).toBeLessThan(out);
    // After beating 정호 the shortcut makes it much shorter again.
    expect(distance(shrine, start, { shortcut: true })).toBeLessThan(home * 0.75);
  });

  it("keeps the clearing behind the fallen trunk until it's moved, and lets you jump down out of it", () => {
    const [kx, ky] = [10, 4];
    expect(map.at(kx, ky)).toBe("k");
    expect(map.step(kx, ky + 1, "up", { shortcut: true })).toBeNull();
    expect(map.step(kx, ky + 1, "up", { shortcut: true, clearing: true })).toEqual({ x: kx, y: ky, jump: false });
    expect(map.step(8, 3, "down", { shortcut: false })).toEqual({ x: 8, y: 5, jump: true });
    expect(Object.keys(map.people)).toHaveLength(4);
    for (const { at } of Object.values(map.people)) expect(map.walkable(map.at(at[0], at[1]), { shortcut: false })).toBe(true);
  });

  it("puts the people where they can see down the path, and never in anybody's way", () => {
    const people = Object.values(map.people).map((p) => ({ x: p.at[0], y: p.at[1] }));
    const ahead = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
    for (const [id, p] of Object.entries(map.people)) {
      const [dx, dy] = ahead[p.dir];
      for (let i = 1; i <= 2; i++) expect(map.walkable(map.at(p.at[0] + dx * i, p.at[1] + dy * i), closed), id).toBe(true);
    }
    const from = map.find("@")!;
    expect(map.path(from, map.find("j")!, closed, people)).toBeDefined();
    for (const patch of map.patches) {
      if (patch.id === "clearing") continue;
      expect(map.path(from, map.point(`patch:${patch.id}`)!, closed, people, 0), patch.id).toBeDefined();
    }
    expect(map.path(from, map.point("patch:clearing")!, { shortcut: false, clearing: true }, people, 0)).toBeDefined();
  });

  it("keeps the branches shut until the shortcut opens", () => {
    const x = map.find("x")!;
    expect(map.walkable(map.at(x.x, x.y), closed)).toBe(false);
    expect(map.walkable(map.at(x.x, x.y), { shortcut: true })).toBe(true);
  });
});

function reach(from: { x: number; y: number }, flags: { shortcut: boolean }): Set<string> {
  const seen = new Set([`${from.x},${from.y}`]);
  const queue = [from];
  while (queue.length) {
    const p = queue.shift()!;
    for (const d of ["up", "down", "left", "right"] as const) {
      const n = map.step(p.x, p.y, d, flags);
      if (n && !seen.has(`${n.x},${n.y}`)) {
        seen.add(`${n.x},${n.y}`);
        queue.push(n);
      }
    }
  }
  return seen;
}

function distance(from: { x: number; y: number }, to: { x: number; y: number }, flags: { shortcut: boolean }): number {
  const dist = new Map([[`${from.x},${from.y}`, 0]]);
  const queue = [from];
  while (queue.length) {
    const p = queue.shift()!;
    const d0 = dist.get(`${p.x},${p.y}`)!;
    if (p.x === to.x && p.y === to.y) return d0;
    for (const d of ["up", "down", "left", "right"] as const) {
      const n = map.step(p.x, p.y, d, flags);
      if (n && !dist.has(`${n.x},${n.y}`)) {
        dist.set(`${n.x},${n.y}`, d0 + (n.jump ? 2 : 1));
        queue.push(n);
      }
    }
  }
  return Infinity;
}

describe("finding the way (your cat knows it)", () => {
  const map = new ForestMap();
  const flags = { shortcut: false };
  it("walks from the inn to beside 정호 at the shrine, one tile at a time, never through trees", () => {
    const from = map.find("@")!;
    const j = map.find("j")!;
    const p = map.path(from, j, flags)!;
    expect(p.length).toBeGreaterThan(20);
    let at = from;
    for (const s of p) {
      expect(Math.abs(s.x - at.x) + Math.abs(s.y - at.y)).toBeLessThanOrEqual(s.jump ? 2 : 1);
      expect(map.walkable(map.at(s.x, s.y), flags)).toBe(true);
      at = s;
    }
    expect(Math.abs(at.x - j.x) + Math.abs(at.y - j.y)).toBeLessThanOrEqual(1);
  });

  it("is shorter once the shortcut is open", () => {
    const from = map.find("@")!, j = map.find("j")!;
    expect(map.path(from, j, { shortcut: true })!.length).toBeLessThan(map.path(from, j, flags)!.length);
  });

  it("knows a patch by name and the platform by its letter", () => {
    const g = map.point("patch:inn")!;
    expect(map.isGrass(g.x, g.y)).toBe(true);
    expect(map.point("P")).toEqual(map.find("P"));
    expect(map.point(undefined)).toBeUndefined();
  });
});
