import { describe, expect, it } from "vitest";
import { PLACES, placeMap } from "./maps";

const OPEN = { shortcut: true, clearing: true };

describe("the maps", () => {
  it("are the forest and the village so far", () => {
    expect(PLACES).toEqual(expect.arrayContaining(["forest", "village"]));
  });

  for (const id of PLACES) {
    const map = placeMap(id);
    describe(id, () => {
      it("has exits that stand on walkable tiles and lead to a walkable tile on a real map", () => {
        for (const e of map.exits) {
          expect(PLACES, `${id} → ${e.to}`).toContain(e.to);
          for (const [x, y] of e.at) expect(map.walkable(map.at(x, y), OPEN), `${id} exit at ${x},${y}`).toBe(true);
          const there = placeMap(e.to);
          const [ax, ay] = e.arrive;
          expect(there.walkable(there.at(ax, ay), OPEN), `${e.to} arrive at ${ax},${ay}`).toBe(true);
          expect(there.exitAt(ax, ay), "arriving on an exit would bounce you straight back").toBeUndefined();
        }
      });

      it("has a way back from wherever an exit takes you", () => {
        for (const e of map.exits) expect(placeMap(e.to).exits.some((b) => b.to === id), `${e.to} → ${id}`).toBe(true);
      });

      it("lets you walk from where you arrive to every way out", () => {
        const arrivals = PLACES.flatMap((p) => placeMap(p).exits.filter((e) => e.to === id).map((e) => ({ x: e.arrive[0], y: e.arrive[1] })));
        for (const from of arrivals) {
          for (const e of map.exits) {
            const [x, y] = e.at[0];
            expect(map.path(from, { x, y }, OPEN, [], 0, 20000), `${id}: ${from.x},${from.y} → ${e.to}`).toBeDefined();
          }
        }
      });
    });
  }

  it.each(PLACES.filter((p) => p !== "forest"))("%s: every tile you can stand on is reachable from where you come in", (id) => {
    const map = placeMap(id);
    const start = map.find("@") ?? { x: map.exits[0].at[0][0], y: map.exits[0].at[0][1] };
    const seen = new Set([`${start.x},${start.y}`]);
    const todo = [start];
    while (todo.length) {
      const p = todo.pop()!;
      for (const d of ["up", "down", "left", "right"] as const) {
        const n = map.step(p.x, p.y, d, OPEN);
        if (n && !seen.has(`${n.x},${n.y}`)) {
          seen.add(`${n.x},${n.y}`);
          todo.push(n);
        }
      }
    }
    const lost: string[] = [];
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) if (map.walkable(map.at(x, y), OPEN) && !seen.has(`${x},${y}`)) lost.push(`${x},${y}`);
    expect(lost).toEqual([]);
  });
});
