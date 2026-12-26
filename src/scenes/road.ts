// The people on the road (plan 03 step 5): four people stand looking along the path. Come within four tiles in front of
// them and they call out, walk up and ask for a match; "later" is always fine. The first win brings a prize.
import { playSfx } from "../audio/sfx";
import { clock } from "../clock";
import { fullBreath } from "../rules/engine";
import type { Line } from "../rules/content";
import { addRiceBalls, afterMatch, inSight, PEOPLE, personTeam, pickRumour, RUMOURS, stateOf, upForIt, type Person } from "../rules/people";
import { bestLevel } from "../rules/shrine";
import type { SaveData } from "../state/save";
import { choose } from "../ui/forestUi";
import { tip } from "../ui/tips";
import { STEP, type Dir, type ForestMap } from "../world/forest";
import { forestScript, pickOne } from "../world/forestContent";
import type { WildStart } from "./WildScene";

/** What the road needs of the forest scene. */
export type RoadHost = {
  ui: HTMLElement;
  save: SaveData;
  map: ForestMap;
  walkMs: number;
  /** A figure on the map (the forest's Walker). */
  walker(name: string, x: number, y: number): RoadWalker;
  you(): RoadWalker;
  talk(line: Line, who?: Line, voice?: string, vars?: Record<string, string | number>): Promise<void>;
  setBusy(on: boolean): void;
  store(): void;
  /** Cover the screen and start the match. */
  fight(start: Omit<WildStart, "slot" | "save">): Promise<void>;
  /** The fallen trunk on the map goes. */
  clearTrunk(): void;
  /** The patch the rumour is about, for the rustling. */
  setRumour(patch: string | undefined): void;
};
export type RoadWalker = {
  tx: number;
  ty: number;
  dir: Dir;
  readonly moving: boolean;
  sprite: { destroy(): void; visible: boolean; setVisible(v: boolean): unknown };
  face(d: Dir): void;
  place(): void;
  start(x: number, y: number, ms: number, jump: boolean): void;
  update(dt: number): boolean;
};

type Here = { id: string; p: Person; w: RoadWalker; home: { x: number; y: number; dir: Dir } };
const BACK: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
/** Said "later": they don't call again until you've gone this far away. */
const FORGET = 12;

export class Road {
  private here: Here[] = [];
  private time?: string;
  /** Said "later" to: they wait until you come and ask, or walk well away and come back. */
  private waived = new Set<string>();
  /** The person whose match is on. */
  pending?: string;

  constructor(private h: RoadHost) {
    this.refresh();
    h.setRumour(h.save.rumour.patch);
  }

  /** The people out at this time of day, each at their place. */
  refresh(): void {
    this.time = this.h.save.time;
    for (const e of this.here) e.w.sprite.destroy();
    this.here = [];
    for (const [id, spot] of Object.entries(this.h.map.people)) {
      const p = PEOPLE[id];
      if (!p || p.when !== this.h.save.time) continue;
      const w = this.h.walker(id, spot.at[0], spot.at[1]);
      w.face(spot.dir);
      this.here.push({ id, p, w, home: { x: spot.at[0], y: spot.at[1], dir: spot.dir } });
    }
  }

  update(dt: number): void {
    if (this.time !== this.h.save.time) this.refresh();
    for (const e of this.here) e.w.update(dt);
  }

  /** Tiles somebody stands on: you can't walk through them, nor can your cat. */
  get blocked(): { x: number; y: number }[] {
    return this.here.map((e) => ({ x: e.w.tx, y: e.w.ty }));
  }

  blocks(x: number, y: number): boolean {
    return this.here.some((e) => e.w.tx === x && e.w.ty === y);
  }

  /** Everyone back at their place, as they were (after a match the screen is covered anyway). */
  home(): void {
    for (const e of this.here) {
      e.w.tx = e.home.x;
      e.w.ty = e.home.y;
      e.w.place();
      e.w.face(e.home.dir);
    }
  }

  /** You've just stepped onto a tile: does somebody see you? (Then `callOut` them.) */
  spotted(): string | undefined {
    const you = this.h.you();
    const { save } = this.h;
    for (const e of this.here) {
      if (Math.abs(e.w.tx - you.tx) + Math.abs(e.w.ty - you.ty) > FORGET) this.waived.delete(e.id);
    }
    return this.here.find((e) => !this.waived.has(e.id) && upForIt(save.people, e.id, save.time) && inSight({ x: e.w.tx, y: e.w.ty, dir: e.w.dir }, { x: you.tx, y: you.ty }) && this.clearBetween(e, you))?.id;
  }

  /** They call out, walk up to you and ask. */
  async callOut(id: string): Promise<void> {
    const e = this.here.find((x) => x.id === id)!;
    const you = this.h.you();
    const { save } = this.h;
    this.h.setBusy(true);
    playSfx("whistle");
    await this.say(e, e.p.call);
    // They walk up to the tile in front of you.
    const { dx, dy } = STEP[e.w.dir];
    while (Math.abs(you.tx - e.w.tx) + Math.abs(you.ty - e.w.ty) > 1) {
      e.w.start(e.w.tx + dx, e.w.ty + dy, this.h.walkMs * 1.2, false);
      await clock.wait(this.h.walkMs * 1.2 + 20);
    }
    you.face(BACK[e.w.dir]);
    tip(save, "person");
    await this.offer(e);
  }

  /** E on a tile: if somebody stands there, they talk. True if they did. */
  async look(x: number, y: number): Promise<boolean> {
    const e = this.here.find((e) => e.w.tx === x && e.w.ty === y);
    if (!e) return false;
    const { save } = this.h;
    e.w.face(BACK[this.h.you().dir]);
    this.waived.delete(e.id);
    this.h.setBusy(true);
    if (!upForIt(save.people, e.id, save.time)) {
      await this.say(e, pickOne(e.p.idle));
      this.h.setBusy(false);
      return true;
    }
    await this.offer(e);
    return true;
  }

  /** "Want a match?": now or later. */
  private async offer(e: Here): Promise<void> {
    const { save } = this.h;
    const st = stateOf(save.people, e.id);
    const again = st.fights > 0;
    if (!st.met) {
      await this.say(e, e.p.meet);
      st.met = true;
      this.h.store();
    }
    await this.say(e, again ? e.p.again : e.p.ask);
    const pick = await choose(this.h.ui, null, [{ id: "now", line: e.p.now }, { id: "later", line: e.p.later }]);
    if (pick !== "now") {
      await this.say(e, e.p.laterReply);
      this.waived.add(e.id);
      this.h.setBusy(false);
      void this.walkHome(e);
      return;
    }
    await this.say(e, e.p.start);
    const team = personTeam(e.id, again ? bestLevel(save.team, save.jars) : 0);
    this.pending = e.id;
    await this.h.fight({ who: { ...team[0], rare: false }, jeongho: { team, again, person: e.id } });
  }

  /** Back from their match: they want a rest until your next soup; the first win brings their prize. */
  async after(won: boolean): Promise<void> {
    const id = this.pending;
    this.pending = undefined;
    if (!id) return;
    const { save } = this.h;
    const first = afterMatch(save.people, id, won);
    this.home();
    this.h.store();
    if (!won) return;
    const e = this.here.find((x) => x.id === id);
    const p = PEOPLE[id];
    this.h.setBusy(true);
    await clock.wait(300);
    if (first) await this.say(e, p.gift);
    const prize = p.prize;
    if (first && prize.riceballs) {
      const got = addRiceBalls(save.bag, prize.riceballs);
      playSfx("learn");
      if (got) await this.line(forestScript.bag.got, { N: got });
      if (got) tip(save, "riceball");
      if (got < prize.riceballs) await this.line(forestScript.bag.full);
    }
    if (first && prize.opens === "clearing" && !save.flags.clearing) {
      save.flags.clearing = true;
      this.h.clearTrunk();
      await clock.wait(500);
      playSfx("learn");
      await this.line(forestScript.clearing.opened);
    }
    // Her rumours: a new one after every win.
    if (prize.rumour) {
      const patch = pickRumour(save.rumour.last, save.flags.clearing, Math.random);
      save.rumour = { patch, last: patch };
      this.h.setRumour(patch);
      await this.say(e, RUMOURS[patch]);
      tip(save, "rumour");
    }
    if (first && prize.taffy) {
      for (const m of [...save.team, ...save.jars]) m.breath = fullBreath(m.id, m.moves);
      playSfx("heal");
      await this.line(forestScript.bag.taffy);
    }
    this.h.store();
    this.h.setBusy(false);
  }

  /** Dev: everyone up for a match again, as if you'd never met. */
  reset(): void {
    this.h.save.people = {};
    this.waived.clear();
    this.home();
  }

  /** A line from them; still busy afterwards (the scene's talk lets go when it's done). */
  private async say(e: Here | undefined, line: Line): Promise<void> {
    if (e) await this.h.talk(line, e.p.name, e.id);
    this.h.setBusy(true);
  }

  private async line(line: Line, vars?: Record<string, string | number>): Promise<void> {
    await this.h.talk(line, undefined, undefined, vars);
    this.h.setBusy(true);
  }

  /** Nothing in the way between them and you (a tree, somebody else). */
  private clearBetween(e: Here, you: { tx: number; ty: number }): boolean {
    const { dx, dy } = STEP[e.w.dir];
    for (let x = e.w.tx + dx, y = e.w.ty + dy; x !== you.tx || y !== you.ty; x += dx, y += dy) {
      if (!this.h.map.walkable(this.h.map.at(x, y), this.h.save.flags)) return false;
    }
    return true;
  }

  private async walkHome(e: Here): Promise<void> {
    while (e.w.tx !== e.home.x || e.w.ty !== e.home.y) {
      const { dx, dy } = STEP[BACK[e.home.dir]];
      e.w.start(e.w.tx + dx, e.w.ty + dy, this.h.walkMs * 1.4, false);
      await clock.wait(this.h.walkMs * 1.4 + 20);
    }
    e.w.face(e.home.dir);
  }
}
