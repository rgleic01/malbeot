/*
 * One battle's state and the run of battles around it: the first fight, the learning moment,
 * rematches with shouts, and "all grown up". Plain TypeScript, random source passed in.
 */
import { counterpick, finalForm, moves, script, spirits, type Shout, type Stance } from "./content";
import {
  isShoutTurn, makeFighter, pickShout, rivalMove, round, shoutMove,
  type BattleEvent, type Brain, type Fighter, type Rng, type Side,
} from "./engine";

export type Stage = "first" | "rematch" | "giants";

export type FighterSetup = { id: string; level: number; rare?: boolean; plain?: boolean; cantLose?: boolean };
export type BattleSetup = { stage: Stage; player: FighterSetup; rival: FighterSetup; brain: Brain; shouts: boolean };

export type Progress = {
  kitten: string;
  rival: string;
  playerLevel: number;
  rivalLevel: number;
  learned: boolean;
  rematches: number;
  wins: number;
  losses: number;
};

export const GIANT_LEVEL = 45;

export function startProgress(kitten: string): Progress {
  return { kitten, rival: counterpick[kitten], playerLevel: 5, rivalLevel: 5, learned: false, rematches: 0, wins: 0, losses: 0 };
}

export function grownUpUnlocked(p: Progress): boolean {
  return p.rematches >= 1;
}

export function setupFor(p: Progress, stage: Stage): BattleSetup {
  if (stage === "giants") {
    return {
      stage,
      player: { id: finalForm(p.kitten), level: GIANT_LEVEL },
      rival: { id: finalForm(p.rival), level: GIANT_LEVEL },
      brain: "proper",
      shouts: true,
    };
  }
  if (stage === "first") {
    return {
      stage,
      player: { id: p.kitten, level: 5, plain: true, cantLose: true },
      rival: { id: p.rival, level: 5, plain: true },
      brain: "random",
      shouts: false,
    };
  }
  return { stage, player: { id: p.kitten, level: p.playerLevel }, rival: { id: p.rival, level: p.rivalLevel }, brain: "proper", shouts: true };
}

export type Outcome = { progress: Progress; levelUp?: number; learned?: string };

/** What a finished battle changes. */
export function afterBattle(p: Progress, stage: Stage, won: boolean): Outcome {
  const next = { ...p, wins: p.wins + (won ? 1 : 0), losses: p.losses + (won ? 0 : 1) };
  if (stage === "first") {
    next.playerLevel = 6;
    next.learned = true;
    return { progress: next, levelUp: 6, learned: typedMoveOf(p.kitten) };
  }
  if (stage === "rematch") {
    next.rematches += 1;
    if (won) next.rivalLevel = next.playerLevel;
    else {
      next.playerLevel += 1;
      return { progress: next, levelUp: next.playerLevel };
    }
  }
  return { progress: next };
}

export function typedMoveOf(id: string): string | undefined {
  return spirits[id].moves.find((m) => moves[m].type);
}

export type TurnStart = { turn: number; shout?: number; rivalMove: string };

/** One battle in progress. */
export class Battle {
  player: Fighter;
  rival: Fighter;
  turn = 0;
  lastShout = -1;
  /** What the other side shouts: 정호's by default; a person on the road brings their own (plan 03). */
  shouts: Shout[] = script.shouts;
  private planned?: TurnStart;

  /** `given`: fighters already built (a wild spirit at 70% health, a team member as hurt as it is). */
  constructor(readonly setup: BattleSetup, given: { player?: Fighter; rival?: Fighter } = {}) {
    this.player = given.player ?? makeFighter(setup.player.id, setup.player.level, "player", setup.player);
    this.rival = given.rival ?? makeFighter(setup.rival.id, setup.rival.level, "rival", setup.rival);
  }

  /** A different spirit of yours comes out. */
  swapPlayer(f: Fighter): void {
    this.player = f;
  }

  /** The rival sends out his next spirit: a fresh count of turns, so the shouts come on the same beat. */
  swapRival(f: Fighter): void {
    this.rival = f;
    this.turn = 0;
  }

  fighter(side: Side): Fighter {
    return side === "player" ? this.player : this.rival;
  }

  winner(): Side | undefined {
    if (this.rival.hp <= 0) return "player";
    if (this.player.hp <= 0) return "rival";
    return undefined;
  }

  /** Starts a turn: maybe a shout, and the rival's pick (made before the player's, never looking at it). */
  begin(rng: Rng): TurnStart {
    this.turn += 1;
    let shout: number | undefined;
    let pick: string | undefined;
    if (this.setup.shouts && isShoutTurn(this.turn)) {
      pick = shoutMove(this.rival);
      if (pick) {
        shout = pickShout(this.shouts.length, this.lastShout, rng);
        this.lastShout = shout;
      }
    }
    pick ??= rivalMove(this.rival, this.player, this.setup.brain, rng);
    this.planned = { turn: this.turn, shout, rivalMove: pick };
    return this.planned;
  }

  /** Plays the turn. `stance` is the player's answer to a shout, if any. `playerMove` null: only the rival acts. */
  resolve(playerMove: string | null, stance: Stance | undefined, rng: Rng): { events: BattleEvent[]; readRight: boolean } {
    if (!this.planned) throw new Error("resolve() before begin()");
    const { shout, rivalMove: rm } = this.planned;
    this.planned = undefined;
    const readRight = shout !== undefined && stance === this.shouts[shout].stance;
    this.player.read = readRight;
    const events: BattleEvent[] = [];
    round(this.player, this.rival, playerMove, rm, rng, (e) => events.push(e));
    return { events, readRight };
  }
}
