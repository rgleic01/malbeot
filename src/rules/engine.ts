/*
 * The battle rules (docs/BATTLE_RULES.md). Plain TypeScript: no Phaser, no DOM. Every random
 * choice comes from the `rng` passed in. tools/duel.mjs plays thousands of duels with this same
 * code, so the hot path (act, round) mutates fighters and only builds events when asked to.
 */
import { moves, spirits, typeMultiplier, types, type Move, type StatKey, type Steps } from "./content";

export type Rng = () => number;
export type Side = "player" | "rival";
export type Brain = "random" | "proper";

export const RULES = {
  hpMul: 1.3,
  crit: 1 / 10,
  critMul: 1.5,
  step: 1.5,
  range: { attack: [-1, 2], defence: [-2, 1] } as Record<StatKey, [number, number]>,
  burn: 1 / 16,
  roll: [0.78, 1] as [number, number],
  ambush: 1.8,
  guard: 0.5,
  readMul: 0.5,
  readBonus: 1.5,
  shoutEvery: 3,
  greedy: 0.85,
};

export type Stats = { hp: number; attack: number; defence: number; speed: number };

export type Fighter = {
  side: Side;
  id: string;
  level: number;
  type: string;
  max: number;
  hp: number;
  s: Stats;
  st: Record<StatKey, number>;
  burn: boolean;
  /** Used 숨죽이기: the next attack goes first and hits ×1.8. */
  ambush: boolean;
  /** Used 숨죽이기 this turn: hits on it are halved. */
  guard: boolean;
  /** Read the shout this turn. */
  read: boolean;
  uses: Record<string, number>;
  /** Knows no typed move yet (the first fight). */
  plain: boolean;
  /** The first fight: can't be finished off. */
  cantLose: boolean;
  heldOn: boolean;
};

export function stats(id: string, level: number): Stats {
  const b = spirits[id].base;
  const s = (x: number) => Math.floor((2 * x * level) / 100) + 5;
  return {
    hp: Math.floor(((2 * b.hp * level) / 100 + level + 12) * RULES.hpMul),
    attack: s(b.attack),
    defence: s(b.defence),
    speed: s(b.speed),
  };
}

export function typeMul(moveType: string | null, defender: string): number {
  if (!moveType) return 1;
  if (types[moveType].strong.includes(defender)) return typeMultiplier.strong;
  if (types[defender].strong.includes(moveType)) return typeMultiplier.weak;
  return 1;
}

export function makeFighter(id: string, level: number, side: Side = "player", options: { plain?: boolean; cantLose?: boolean } = {}): Fighter {
  const s = stats(id, level);
  return {
    side, id, level, type: spirits[id].type, max: s.hp, hp: s.hp, s,
    st: { attack: 0, defence: 0 }, burn: false, ambush: false, guard: false, read: false, uses: {},
    plain: options.plain ?? false, cantLose: options.cantLose ?? false, heldOn: false,
  };
}

export function copyFighter(f: Fighter): Fighter {
  return { ...f, st: { ...f.st }, uses: { ...f.uses } };
}

const stepMul = (n: number) => RULES.step ** n;

export type DamageOptions = { crit?: boolean; roll?: number; scale?: number };
export type DamageCalc = { base: number; type: number; crit: number; scale: number; roll: number; damage: number };

export function damageCalc(a: Fighter, d: Fighter, m: Move, { crit = false, roll = 1, scale = 1 }: DamageOptions = {}): DamageCalc {
  const A = a.s.attack * stepMul(a.st.attack);
  const D = d.s.defence * stepMul(d.st.defence);
  const base = (((2 * a.level) / 5 + 2) * (m.power ?? 0) * A) / D / 50 + 2;
  const type = typeMul(m.type, d.type);
  const critMul = crit ? RULES.critMul : 1;
  return { base, type, crit: critMul, scale, roll, damage: Math.max(1, Math.round(base * type * critMul * roll * scale)) };
}

export function damage(a: Fighter, d: Fighter, m: Move, options?: DamageOptions): number {
  return damageCalc(a, d, m, options).damage;
}

export type BattleEvent =
  | { k: "use"; who: Side; move: string }
  | { k: "hit"; who: Side; target: Side; move: string; damage: number; crit: boolean; eff: number; ambush: boolean; readDef: boolean; readAtk: boolean; hp: number; calc: DamageCalc }
  | { k: "holdOn"; who: Side }
  | { k: "burned"; who: Side }
  | { k: "steps"; who: Side; target: Side; move: string; changed: boolean }
  | { k: "heal"; who: Side; amount: number; hp: number }
  | { k: "hide"; who: Side }
  | { k: "burnTick"; who: Side; amount: number; hp: number }
  | { k: "faint"; who: Side };

export type Sink = ((e: BattleEvent) => void) | undefined;

const clamp = (k: StatKey, n: number) => Math.max(RULES.range[k][0], Math.min(RULES.range[k][1], n));

function applySteps(f: Fighter, steps: Steps | undefined): boolean {
  let changed = false;
  for (const k in steps ?? {}) {
    const key = k as StatKey;
    const next = clamp(key, f.st[key] + steps![key]!);
    if (next !== f.st[key]) changed = true;
    f.st[key] = next;
  }
  return changed;
}

/** Takes damage, minding the can't-lose rule of the first fight. Returns what was really taken. */
function takeDamage(d: Fighter, amount: number, sink: Sink): number {
  if (d.cantLose) {
    if (d.heldOn) amount = 1;
    if (amount >= d.hp) {
      amount = Math.max(0, d.hp - 1);
      if (!d.heldOn) {
        d.heldOn = true;
        d.hp -= amount;
        sink?.({ k: "holdOn", who: d.side });
        return amount;
      }
    }
  }
  d.hp -= amount;
  return amount;
}

/** One spirit uses one move on the other. */
export function act(a: Fighter, d: Fighter, id: string, rng: Rng, sink?: Sink): void {
  const m = moves[id];
  a.uses[id] = (a.uses[id] ?? 0) + 1;
  sink?.({ k: "use", who: a.side, move: id });
  if (m.power) {
    const crit = rng() < (m.crit ?? RULES.crit);
    const ambush = a.ambush;
    const scale = (ambush ? RULES.ambush : 1) * (d.guard ? RULES.guard : 1) * (d.read ? RULES.readMul : 1) * (a.read ? RULES.readBonus : 1);
    a.ambush = false;
    const roll = RULES.roll[0] + rng() * (RULES.roll[1] - RULES.roll[0]);
    if (sink) {
      const calc = damageCalc(a, d, m, { crit, scale, roll });
      const hold = d.cantLose && !d.heldOn;
      const events: BattleEvent[] = [];
      const taken = takeDamage(d, calc.damage, (e) => events.push(e));
      sink({ k: "hit", who: a.side, target: d.side, move: id, damage: taken, crit, eff: calc.type, ambush, readDef: d.read, readAtk: a.read, hp: Math.max(0, d.hp), calc });
      if (hold) events.forEach(sink);
    } else {
      takeDamage(d, damage(a, d, m, { crit, scale, roll }), undefined);
    }
    if (m.burn && !d.burn && d.hp > 0 && rng() < m.burn) {
      d.burn = true;
      sink?.({ k: "burned", who: d.side });
    }
  }
  if (m.self || m.foe) {
    const selfChanged = applySteps(a, m.self);
    const foeChanged = applySteps(d, m.foe);
    const changed = selfChanged || foeChanged;
    sink?.({ k: "steps", who: a.side, target: m.foe ? d.side : a.side, move: id, changed });
  }
  if (m.heal) {
    const before = a.hp;
    a.hp = Math.min(a.max, a.hp + Math.round(a.max * m.heal));
    sink?.({ k: "heal", who: a.side, amount: a.hp - before, hp: a.hp });
  }
  if (m.ambush) {
    a.ambush = a.guard = true;
    sink?.({ k: "hide", who: a.side });
  }
}

/** True if this move goes before ordinary speed: 숨죽이기 and the first attack after it. */
export function goesFirst(f: Fighter, id: string): boolean {
  return (f.ambush && !!moves[id].power) || !!moves[id].ambush;
}

/**
 * One turn: order, both actions, burns. `a` and `b` read the shout via their `read` flag.
 * `ma` null: `a` spent the turn on something else (a charm, a swap), so only `b` acts.
 */
export function round(a: Fighter, b: Fighter, ma: string | null, mb: string, rng: Rng, sink?: Sink): void {
  let order: [Fighter, Fighter, string][];
  if (ma === null) order = [[b, a, mb]];
  else {
    const pa = goesFirst(a, ma) ? 1 : 0;
    const pb = goesFirst(b, mb) ? 1 : 0;
    const first = pa !== pb ? pa > pb : a.s.speed !== b.s.speed ? a.s.speed > b.s.speed : rng() < 0.5;
    order = first ? [[a, b, ma], [b, a, mb]] : [[b, a, mb], [a, b, ma]];
  }
  for (const [x, y, m] of order) {
    if (x.hp <= 0 || y.hp <= 0) break;
    act(x, y, m, rng, sink);
    if (y.hp <= 0) sink?.({ k: "faint", who: y.side });
  }
  a.guard = b.guard = a.read = b.read = false;
  for (const x of [a, b]) {
    if (x.burn && a.hp > 0 && b.hp > 0) {
      const before = x.hp;
      takeDamage(x, Math.max(1, Math.round(x.max * RULES.burn)), sink);
      sink?.({ k: "burnTick", who: x.side, amount: before - x.hp, hp: Math.max(0, x.hp) });
      if (x.hp <= 0) sink?.({ k: "faint", who: x.side });
    }
  }
}

/** Moves the spirit can pick now. */
export function legalMoves(f: Fighter): string[] {
  return spirits[f.id].moves.filter((m) => !(f.plain && moves[m].type) && (!moves[m].uses || (f.uses[m] ?? 0) < moves[m].uses!));
}

/** True if the move is known but used up for this battle. */
export function usedUp(f: Fighter, id: string): boolean {
  const limit = moves[id].uses;
  return !!limit && (f.uses[id] ?? 0) >= limit;
}

const pickOne = <T>(list: T[], rng: Rng): T => list[Math.floor(rng() * list.length)];

/** Any legal move. */
export function randomMove(f: Fighter, rng: Rng): string {
  return pickOne(legalMoves(f), rng);
}

/** Mostly an attack, sometimes anything. */
export function quickMove(f: Fighter, rng: Rng): string {
  const legal = legalMoves(f);
  const attacks = legal.filter((m) => moves[m].power);
  return rng() < 0.8 && attacks.length ? pickOne(attacks, rng) : pickOne(legal, rng);
}

/** The attack that would do the most damage, ignoring luck. */
export function strongestMove(x: Fighter, y: Fighter): string | undefined {
  let best: string | undefined;
  let most = -1;
  for (const m of legalMoves(x)) {
    if (!moves[m].power) continue;
    const q = damage(x, y, moves[m]);
    if (q > most) [most, best] = [q, m];
  }
  return best;
}

/** The rival's "proper" brain: his strongest attack 85% of the time, anything otherwise. */
export function greedyMove(x: Fighter, y: Fighter, rng: Rng): string {
  const best = strongestMove(x, y);
  return rng() < RULES.greedy && best ? best : quickMove(x, rng);
}

/** The typed move a spirit uses when its trainer shouts. */
export function shoutMove(f: Fighter): string | undefined {
  return legalMoves(f).find((m) => moves[m].type);
}

export function rivalMove(rival: Fighter, player: Fighter, brain: Brain, rng: Rng): string {
  return brain === "proper" ? greedyMove(rival, player, rng) : randomMove(rival, rng);
}

/** From turn 2, every third turn. */
export function isShoutTurn(turn: number): boolean {
  return turn % RULES.shoutEvery === 2;
}

/** A shout at random, never the same one twice in a row. */
export function pickShout(count: number, last: number, rng: Rng): number {
  if (count <= 1) return 0;
  if (last < 0) return Math.floor(rng() * count);
  let i = Math.floor(rng() * (count - 1));
  if (i >= last) i += 1;
  return i;
}

/** mulberry32: a small seeded random source. */
export function seeded(seed: number): Rng {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
