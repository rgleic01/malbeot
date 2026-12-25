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
    expect(map.patches).toHaveLength(5);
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
