// The forest map as rules: which tiles you can walk on, ledges, the shortcut, the trunk, the grass patches and their landmarks.
// Plain TypeScript, no Phaser: content/forest/layout.txt and map.json are the source.
import layoutText from "../../content/forest/layout.txt?raw";
import mapJson from "../../content/forest/map.json";

export type Dir = "up" | "down" | "left" | "right";
export const STEP: Record<Dir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 }, down: { dx: 0, dy: 1 }, left: { dx: -1, dy: 0 }, right: { dx: 1, dy: 0 },
};
export type Landmark = "rock" | "tree" | "water" | "bridge" | "stump" | "stones";
export type Patch = {
  id: string;
  at: [number, number];
  levels: [number, number];
  landmarks: Partial<Record<Landmark, [number, number]>>;
  /** Grass tiles of this patch, as "x,y". */
  tiles: string[];
};
export type Flags = { shortcut: boolean; clearing?: boolean };
/** A way out of a map (plan 04): step onto one of `at` and you're on `to`, standing on `arrive`, facing `dir`. */
export type Exit = { at: [number, number][]; to: string; arrive: [number, number]; dir: Dir };
/** A map's map.json: only `tile` is needed. The forest's has the grass patches, the broom and the people on the road. */
export type MapData = {
  tile: number;
  walk?: string;
  exits?: Exit[];
  broom?: { id: string; level: number };
  patches?: { id: string; at: number[]; levels: number[]; landmarks: Record<string, number[] | undefined> }[];
  people?: Record<string, { at: [number, number]; dir: Dir }>;
};

const WALK = new Set([".", ",", "g", "=", "s", "y", "@", "j", "v"]);
const BRANCHES = "x";
/** The fallen trunk on the way up to the clearing (plan 03): gone once the woodcutter has moved it. */
const TRUNK = "k";

export class ForestMap {
  readonly rows: string[];
  readonly width: number;
  readonly height: number;
  readonly tile: number;
  readonly patches: Patch[];
  /** Who the old broom really is. */
  readonly broom: { id: string; level: number };
  /** The ways out to other maps. */
  readonly exits: Exit[];
  private readonly walk: Set<string>;
  /** Where each person on the road stands, and which way they look (plan 03). */
  readonly people: Record<string, { at: [number, number]; dir: Dir }>;

  constructor(text: string = layoutText, data: MapData = mapJson as unknown as MapData) {
    this.rows = text.split("\n").filter((r) => r.length > 0);
    this.width = this.rows[0].length;
    this.height = this.rows.length;
    if (this.rows.some((r) => r.length !== this.width)) throw new Error("layout.txt: every row must be the same length");
    this.tile = data.tile;
    this.broom = data.broom ? { id: data.broom.id, level: data.broom.level } : { id: "", level: 0 };
    this.people = data.people ?? {};
    this.exits = data.exits ?? [];
    this.walk = data.walk ? new Set([...data.walk]) : WALK;
    this.patches = (data.patches ?? []).map((p) => ({ ...p, at: p.at as [number, number], levels: p.levels as [number, number], landmarks: p.landmarks as Patch["landmarks"], tiles: [] }));
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.at(x, y) !== "g" || !this.patches.length) continue;
        let best = this.patches[0];
        for (const p of this.patches) if (dist(p.at, [x, y]) < dist(best.at, [x, y])) best = p;
        best.tiles.push(`${x},${y}`);
      }
    }
  }

  at(x: number, y: number): string {
    return this.rows[y]?.[x] ?? "T";
  }

  /** The first tile with this letter. */
  find(ch: string): { x: number; y: number } | undefined {
    for (let y = 0; y < this.height; y++) {
      const x = this.rows[y].indexOf(ch);
      if (x >= 0) return { x, y };
    }
    return undefined;
  }

  all(ch: string): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    this.rows.forEach((r, y) => [...r].forEach((c, x) => c === ch && out.push({ x, y })));
    return out;
  }

  /**
   * Where a step from (x, y) towards `dir` lands, or null if it is blocked. A ledge (v) can only be jumped down:
   * stepping onto it from above carries you to the tile below it.
   */
  step(x: number, y: number, dir: Dir, flags: Flags): { x: number; y: number; jump: boolean } | null {
    const { dx, dy } = STEP[dir];
    const nx = x + dx, ny = y + dy;
    const c = this.at(nx, ny);
    if (c === "v") {
      if (dir !== "down") return null;
      const below = this.at(nx, ny + 1);
      return this.walkable(below, flags) && below !== "v" ? { x: nx, y: ny + 1, jump: true } : null;
    }
    return this.walkable(c, flags) ? { x: nx, y: ny, jump: false } : null;
  }

  walkable(c: string, flags: Flags): boolean {
    if (c === BRANCHES) return flags.shortcut;
    if (c === TRUNK) return !!flags.clearing;
    return this.walk.has(c);
  }

  /** The way out you'd take by standing here, if any. */
  exitAt(x: number, y: number): Exit | undefined {
    return this.exits.find((e) => e.at.some(([ex, ey]) => ex === x && ey === y));
  }

  isGrass(x: number, y: number): boolean {
    return this.at(x, y) === "g";
  }

  /** A goal's `at` as a tile: a map letter (the first one), or patch:<id> (its grass tile nearest the patch's centre). */
  point(at: string | undefined): { x: number; y: number } | undefined {
    if (!at) return undefined;
    if (at.startsWith("patch:")) {
      const p = this.patches.find((q) => q.id === at.slice(6));
      if (!p) return undefined;
      const [x, y] = p.tiles.map((k) => k.split(",").map(Number)).sort((a, b) => dist(a as [number, number], p.at) - dist(b as [number, number], p.at))[0];
      return { x, y };
    }
    return this.find(at);
  }

  /**
   * The shortest walk from one tile to within `reach` tiles of a target (1: next to it, for a person or a building; 0: onto
   * it), step by step, ledges only downwards. `blocked` tiles can't be walked onto. Empty if already there; undefined if
   * there's no way.
   */
  path(from: { x: number; y: number }, to: { x: number; y: number }, flags: Flags, blocked: { x: number; y: number }[] = [], reach = 1, limit = 6000): { x: number; y: number; jump: boolean }[] | undefined {
    const near = (x: number, y: number) => Math.abs(x - to.x) + Math.abs(y - to.y) <= reach;
    if (near(from.x, from.y)) return [];
    const key = (x: number, y: number) => y * this.width + x;
    const prev = new Map<number, { k: number; x: number; y: number; jump: boolean }>();
    const start = key(from.x, from.y);
    prev.set(start, { k: -1, x: from.x, y: from.y, jump: false });
    const queue: [number, number][] = [[from.x, from.y]];
    const stop = new Set(blocked.map((b) => key(b.x, b.y)));
    for (let i = 0; i < queue.length && i < limit; i++) {
      const [x, y] = queue[i];
      for (const dir of ["up", "down", "left", "right"] as Dir[]) {
        const n = this.step(x, y, dir, flags);
        if (!n) continue;
        const k = key(n.x, n.y);
        if (prev.has(k) || stop.has(k)) continue;
        prev.set(k, { k: key(x, y), x: n.x, y: n.y, jump: n.jump });
        if (near(n.x, n.y)) {
          const out: { x: number; y: number; jump: boolean }[] = [];
          for (let c = prev.get(k)!; c.k !== -1; c = prev.get(c.k)!) out.unshift({ x: c.x, y: c.y, jump: c.jump });
          return out;
        }
        queue.push([n.x, n.y]);
      }
    }
    return undefined;
  }

  patchAt(x: number, y: number): Patch | undefined {
    const key = `${x},${y}`;
    return this.patches.find((p) => p.tiles.includes(key));
  }
}

function dist(a: [number, number], b: [number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export const LANDMARK_LETTER: Record<Landmark, string> = { rock: "R", tree: "B", stump: "U", stones: "O", bridge: "=", water: "w" };
