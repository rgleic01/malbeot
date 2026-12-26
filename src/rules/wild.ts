/*
 * The forest's rules (plan 02, "Numbers"): who rustles, wild fights, catching, XP, the chain and the team.
 * Plain TypeScript: no Phaser, no DOM. Every random choice comes from the `rng` passed in.
 */
import { spirits } from "./content";
import { makeFighter, stats, type Fighter, type Rng } from "./engine";

export type Rarity = "often" | "sometimes" | "rarely";
export const RARITIES: Rarity[] = ["often", "sometimes", "rarely"];

/** A spirit you own: on the team or in a jar. */
export type Member = { id: string; level: number; xp: number; hp: number; rare: boolean };

export const WILD = {
  /** Wild spirits have this share of their health until caught. */
  hp: 0.7,
  /** Chance of each rarity at chain 0 and at chain 10; a straight line in between. */
  rustle: { 0: { often: 0.73, sometimes: 0.22, rarely: 0.05 }, 10: { often: 0.45, sometimes: 0.38, rarely: 0.17 } } as Record<0 | 10, Record<Rarity, number>>,
  /** 별난 (the rare colours): 1 in 400 at chain 0, 1 in 100 at chain 10. */
  rare: [1 / 400, 1 / 100] as [number, number],
  catchRate: { often: 0.45, sometimes: 0.32, rarely: 0.2 } as Record<Rarity, number>,
  rightName: 1.5,
  catchMax: 0.95,
  /** After a win every spirit that fought gets this share of its health back. */
  winHeal: 0.2,
  maxChain: 10,
  teamSize: 6,
  charms: 10,
};

const chainShare = (chain: number) => Math.max(0, Math.min(WILD.maxChain, chain)) / WILD.maxChain;

export function rarityOf(id: string): Rarity | undefined {
  const r = (spirits[id] as { rarity?: string }).rarity;
  return RARITIES.includes(r as Rarity) ? (r as Rarity) : undefined;
}

/** The chance of each rarity rustling at this chain. */
export function rustleOdds(chain: number): Record<Rarity, number> {
  const t = chainShare(chain);
  const a = WILD.rustle[0], b = WILD.rustle[10];
  return { often: a.often + (b.often - a.often) * t, sometimes: a.sometimes + (b.sometimes - a.sometimes) * t, rarely: a.rarely + (b.rarely - a.rarely) * t };
}

export function rareChance(chain: number): number {
  return WILD.rare[0] + (WILD.rare[1] - WILD.rare[0]) * chainShare(chain);
}

/** Every wild spirit there is, by rarity. Adding one to spirits.json adds it here. */
export function wildSpirits(): Record<Rarity, string[]> {
  const out: Record<Rarity, string[]> = { often: [], sometimes: [], rarely: [] };
  for (const id of Object.keys(spirits)) {
    const r = rarityOf(id);
    if (r) out[r].push(id);
  }
  return out;
}

export type Rustler = { id: string; level: number; rare: boolean };

/** Who is in a rustling spot: a rarity by the odds (skipping any with nobody in it), a spirit, a level, maybe 별난. */
export function pickRustler(levels: [number, number], chain: number, rng: Rng, pool = wildSpirits()): Rustler {
  const odds = rustleOdds(chain);
  const open = RARITIES.filter((r) => pool[r].length);
  const total = open.reduce((s, r) => s + odds[r], 0);
  let roll = rng() * total;
  let rarity = open[open.length - 1];
  for (const r of open) {
    if (roll < odds[r]) {
      rarity = r;
      break;
    }
    roll -= odds[r];
  }
  const list = pool[rarity];
  const id = list[Math.floor(rng() * list.length)];
  const level = levels[0] + Math.floor(rng() * (levels[1] - levels[0] + 1));
  return { id, level, rare: rng() < rareChance(chain) };
}

/** A wild spirit ready to fight: 70% of its health, random moves, no shouts. */
export function wildFighter(r: Rustler): Fighter {
  const f = makeFighter(r.id, r.level, "rival");
  f.max = f.hp = Math.max(1, Math.floor(f.max * WILD.hp));
  return f;
}

/** Full health of a spirit you own. */
export const maxHp = (m: Pick<Member, "id" | "level">) => stats(m.id, m.level).hp;

/** A team member as a fighter, with the health it has now. */
export function memberFighter(m: Member): Fighter {
  const f = makeFighter(m.id, m.level, "player");
  f.hp = Math.max(0, Math.min(f.max, m.hp));
  return f;
}

/** chance = rate × (1.5 − share of health left) × 1.5 for the right name, never above 95%. */
export function catchChance(id: string, hpShare: number, rightName: boolean): number {
  const rate = WILD.catchRate[rarityOf(id) ?? "rarely"];
  const share = Math.max(0, Math.min(1, hpShare));
  return Math.min(WILD.catchMax, rate * (1.5 - share) * (rightName ? WILD.rightName : 1));
}

export function tryCatch(id: string, hpShare: number, rightName: boolean, rng: Rng): boolean {
  return rng() < catchChance(id, hpShare, rightName);
}

/** The newly caught spirit, with the same share of health it had in the fight. */
export function caught(r: Rustler, foe: Fighter): Member {
  const share = foe.max ? foe.hp / foe.max : 1;
  return { id: r.id, level: r.level, xp: 0, hp: Math.max(1, Math.round(maxHp(r) * share)), rare: r.rare };
}

/** 4 × foe level × (1 + 0.2 × chain, up to ten), 20% less per level beyond one that you're above it, at least a tenth. */
export function xpFor(foeLevel: number, myLevel: number, chain: number): number {
  const bonus = 1 + 0.2 * Math.max(0, Math.min(WILD.maxChain, chain));
  const above = Math.max(0, myLevel - foeLevel - 1);
  return Math.max(1, Math.round(4 * foeLevel * bonus * Math.max(0.1, 1 - 0.2 * above)));
}

export const xpToNext = (level: number) => 12 * level;

/** Adds XP; returns the levels gained. Health grows by what the new levels add. */
export function addXp(m: Member, amount: number): number {
  let gained = 0;
  m.xp += amount;
  while (m.xp >= xpToNext(m.level)) {
    m.xp -= xpToNext(m.level);
    const before = maxHp(m);
    m.level += 1;
    m.hp = Math.min(maxHp(m), m.hp + (maxHp(m) - before));
    gained++;
  }
  return gained;
}

/** XP for a win or a catch: whoever fought gets it all, the rest of the team half (by its own level). */
export function shareXp(team: Member[], fought: Set<number>, foeLevel: number, chain: number): number[] {
  return team.map((m, i) => {
    const full = xpFor(foeLevel, m.level, chain);
    return addXp(m, fought.has(i) ? full : Math.round(full / 2));
  });
}

/** After a win: every spirit that fought (and is still up) gets 20% of its health back. */
export function healAfterWin(team: Member[], fought: Set<number>): void {
  team.forEach((m, i) => {
    if (fought.has(i) && m.hp > 0) m.hp = Math.min(maxHp(m), m.hp + Math.round(maxHp(m) * WILD.winHeal));
  });
}

/** No spirit has more health than its maximum (an old save, a level changed by hand). */
export function capHp(list: Member[]): void {
  for (const m of list) m.hp = Math.max(0, Math.min(maxHp(m), m.hp));
}

/** A bowl of soup, or waking at the inn: everyone back to full. */
export function healAll(team: Member[]): void {
  for (const m of team) m.hp = maxHp(m);
}

/** The first spirit that can still fight, or -1 if all are worn out. */
export const firstAble = (team: Member[]) => team.findIndex((m) => m.hp > 0);
export const allOut = (team: Member[]) => firstAble(team) < 0;

/** A caught spirit joins the team, or waits in a jar once the team is full. */
export function addCaught(team: Member[], jars: Member[], m: Member): "team" | "jar" {
  if (team.length < WILD.teamSize) {
    team.push(m);
    return "team";
  }
  jars.push(m);
  return "jar";
}

/** The sound hunt: right grows the chain; wrong drops it by one, never to zero. */
export function nextChain(chain: number, right: boolean): number {
  if (right) return chain + 1;
  return chain > 0 ? Math.max(1, chain - 1) : 0;
}

/** Puts team member i at the front: it goes out first. */
export function toFront(team: Member[], i: number): void {
  if (i <= 0 || i >= team.length) return;
  const [m] = team.splice(i, 1);
  team.unshift(m);
}

/** Team member i goes to rest in a jar. Refused for the last one who can still fight: you always bring at least one. */
export function toJar(team: Member[], jars: Member[], i: number): "ok" | "last" {
  if (team.length <= 1 || team.every((m, k) => k === i || m.hp <= 0)) return "last";
  jars.push(...team.splice(i, 1));
  return "ok";
}

/** Brings jar j along. Refused when the team is full. */
export function fromJar(team: Member[], jars: Member[], j: number): "ok" | "full" {
  if (team.length >= WILD.teamSize) return "full";
  team.push(...jars.splice(j, 1));
  return "ok";
}
