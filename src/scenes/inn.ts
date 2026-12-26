// The inn (주막) yard: 에일로이 on her platform takes orders, 티오 hides behind the rice chest whenever you face him and
// creeps out when you turn away, and the jars hold the friends who aren't travelling with you.
import Phaser from "phaser";
import walkersJson from "../../public/assets/walkers/walkers.json";
import { playSfx } from "../audio/sfx";
import { clock } from "../clock";
import { spirits, type Line } from "../rules/content";
import { fromJar, healAll, toFront, toJar, WILD } from "../rules/wild";
import { restAll } from "../rules/people";
import type { Time } from "../rules/night";
import type { SaveData } from "../state/save";
import { choose } from "../ui/forestUi";
import { bi, escapeHtml } from "../ui/lang";
import { noticeHtml } from "../ui/screens";
import { TeamList } from "../ui/team";
import { tip } from "../ui/tips";
import { SpiritPage } from "../ui/spiritPage";
import { STEP, type Dir } from "../world/forest";
import { forestScript, pickOne } from "../world/forestContent";

const T = 16;
const A = forestScript.aloy as unknown as Record<string, Line | Line[]> & { name: Line; first: Line[]; wake: Line[] };
const W = walkersJson.walkers as Record<string, { poses: Record<string, number[]> }>;

export type InnHost = {
  scene: Phaser.Scene;
  ui: HTMLElement;
  save: SaveData;
  you(): { tx: number; ty: number; dir: Dir; moving: boolean };
  talk(line: Line, who?: Line, voice?: string, vars?: Record<string, string | number>): Promise<void>;
  store(): void;
  setBusy(on: boolean): void;
  /** Something that takes the keys while it's open (the team list, the jars). */
  setOverlay(o: { key(code: string): void } | undefined): void;
  /** A bed (plan 03): fade out, sleep until evening or night, wake at the inn. */
  sleep(until: Time): Promise<void>;
};

export class InnYard {
  private aloy?: Phaser.GameObjects.Sprite;
  private theo?: Phaser.GameObjects.Sprite;
  private theoHome = { hide: { x: 0, y: 0 }, out: { x: 0, y: 0 } };
  private theoOut = false;
  private unseenMs = 0;
  private theoBusy = false;

  constructor(private h: InnHost, platform?: { x: number; y: number }, chest?: { x: number; y: number }) {
    const { scene } = h;
    if (platform) this.aloy = scene.add.sprite(platform.x - 10, platform.y - 6, "w-aloy", W.aloy.poses.idle[0]).setOrigin(0.5, 1).setDepth(platform.y + 0.2);
    if (chest) {
      this.theoHome = { hide: { x: chest.x - 1, y: chest.y - 14 }, out: { x: chest.x + 17, y: chest.y } };
      this.theo = scene.add.sprite(this.theoHome.hide.x, this.theoHome.hide.y, "w-theo", W.theo.poses.peek[0]).setOrigin(0.5, 1).setDepth(chest.y - 0.5);
    }
  }

  // ── 티오 ─────────────────────────────────────────────────────────────────

  /** Facing him (looking his way, close enough to see him): he hides. Looking away for a moment: he creeps out. */
  update(dt: number): void {
    if (!this.theo || this.theoBusy) return;
    const you = this.h.you();
    const px = you.tx * T + 8, py = you.ty * T + 8;
    const tx = this.theoHome.out.x, ty = this.theoHome.out.y - 8;
    const dx = tx - px, dy = ty - py;
    const dist = Math.hypot(dx, dy);
    const { dx: fx, dy: fy } = STEP[you.dir];
    const facing = dist < T * 9 && (dx * fx + dy * fy) / Math.max(1, dist) > 0.35;
    if (facing) {
      this.unseenMs = 0;
      if (this.theoOut) this.hide();
    } else if (!this.theoOut) {
      this.unseenMs += dt;
      if (this.unseenMs > 900) this.creepOut();
    }
  }

  private hide(): void {
    if (!this.theo) return;
    this.theoOut = false;
    const t = this.theo;
    this.h.scene.tweens.killTweensOf(t);
    // Ducks back fast.
    t.setFrame(W.theo.poses.peek[0]).setFlipX(false);
    t.setPosition(this.theoHome.hide.x, this.theoHome.hide.y).setDepth(this.theoHome.out.y - 1.5);
  }

  private creepOut(): void {
    if (!this.theo) return;
    this.theoOut = true;
    const t = this.theo;
    t.setFrame(W.theo.poses.idle[0]).setDepth(this.theoHome.out.y + 0.1);
    t.setPosition(this.theoHome.hide.x + 6, this.theoHome.out.y);
    // Slowly, a pixel at a time.
    this.h.scene.tweens.add({ targets: t, x: this.theoHome.out.x, duration: 900, ease: "Sine.InOut" });
  }

  /** E on the chest. He doesn't speak; a line says what he does. */
  async lookAtTheo(): Promise<void> {
    await this.h.talk(pickOne(forestScript.theo));
  }

  // ── 에일로이 ──────────────────────────────────────────────────────────────

  private async say(line: Line, vars?: Record<string, string | number>): Promise<void> {
    this.aloy?.setFrame(W.aloy.poses.talk[0]);
    await this.h.talk(line, A.name, "aloy", vars);
    this.aloy?.setFrame(W.aloy.poses.idle[0]);
  }

  private async you(line: Line): Promise<void> {
    await this.h.talk(line, { ko: escapeHtml(this.h.save.name), en: escapeHtml(this.h.save.name) });
  }

  async talkToAloy(): Promise<void> {
    const { save } = this.h;
    const Y = forestScript.you;
    this.h.setBusy(true);
    if (!save.flags.aloy) {
      for (const line of A.first) await this.say(line);
      save.flags.aloy = true;
    } else {
      await this.say(pickOne(A.greet as Line[]));
    }
    if (save.flags.jeongho && !save.flags.eggs) {
      await this.say(A.beatJeongho as Line);
      save.flags.eggs = true;
    }
    const caught = Object.values(save.book).reduce((s, b) => s + (b.caught > 0 ? 1 : 0), 0);
    if (caught > save.innFriends) {
      await this.say(A.newFriend as Line);
      if (save.jars.length && save.team.length >= WILD.teamSize) await this.say(A.tableFull as Line);
      save.innFriends = caught;
    }
    // Once you've beaten 정호 she offers you a bed, until you've slept in it once.
    if (save.flags.jeongho && !save.flags.slept) {
      await this.say(A.bed as Line);
      this.h.setBusy(true);
      const yes = await choose(this.h.ui, null, [{ id: "night", line: Y.untilNight }, { id: "no", line: Y.noBed }]);
      if (yes === "night") return this.goToBed("night", Y.untilNight);
      await this.you(Y.noBed);
      await this.say(A.bedNo as Line);
    }
    await this.say(A.ask as Line);
    tip(save, "aloyMenu");
    this.h.setBusy(true);
    const menu = [{ id: "soup", line: Y.soup }, ...(save.flags.jeongho ? [{ id: "bed", line: Y.bed }] : []), { id: "moves", line: Y.moves }, { id: "theo", line: Y.theo }, { id: "bye", line: Y.bye }];
    const pick = await choose(this.h.ui, null, menu);
    if (pick === "soup") await this.soup();
    else if (pick === "bed") {
      await this.you(Y.bed);
      this.h.setBusy(true);
      const times = save.time === "evening" ? ["night", "evening"] : ["evening", "night"];
      const lineFor = (t: string) => (t === "night" ? Y.untilNight : Y.untilEvening);
      const when = await choose(this.h.ui, null, [...times.map((t) => ({ id: t, line: lineFor(t) })), { id: "no", line: Y.noBed }]);
      if (when === "night" || when === "evening") return this.goToBed(when, lineFor(when));
      await this.you(Y.noBed);
    }
    else if (pick === "moves") {
      await this.you(Y.moves);
      this.h.store();
      this.h.setBusy(false);
      // The team list, where a friend's page can swap its moves; the list closes back to the forest.
      return this.openTeam(true);
    }
    else if (pick === "theo") {
      await this.you(Y.theo);
      await this.say(pickOne(A.theo as Line[]));
    } else {
      await this.you(Y.bye);
      await this.say(A.noSoup as Line);
    }
    this.h.store();
    this.h.setBusy(false);
  }

  /** "Sleep until night", and she sends you off to the room. */
  private async goToBed(until: Time, line: Line): Promise<void> {
    await this.you(line);
    await this.say(A.goodNight as Line);
    this.h.store();
    await this.h.sleep(until);
  }

  /** One bowl of soup: everyone back to full, charms up to ten, saved. On the tab, of course. */
  private async soup(): Promise<void> {
    const { save } = this.h;
    await this.you(forestScript.you.soup);
    await this.say(pickOne(A.order as Line[]));
    await this.theoRuns();
    playSfx("heal");
    healAll(save.team);
    healAll(save.jars);
    // The people on the road are up for another match after your soup (plan 03).
    restAll(save.people);
    await this.say(pickOne(A.serve as Line[]));
    if (save.charms < WILD.charms) {
      save.charms = WILD.charms;
      await this.say(A.charms as Line);
    }
    save.tab += 1;
    await this.say(pickOne(A.pay as Line[]));
    noticeHtml(this.h.ui, bi(forestScript.tab, { N: save.tab }, { N: save.tab }), 2200);
    await this.say(A.done as Line);
  }

  /** 티오 brings the bowl: out from behind the chest, to the platform and back, quick and low. */
  private async theoRuns(): Promise<void> {
    if (!this.theo || !this.aloy) return;
    this.theoBusy = true;
    const t = this.theo;
    const scene = this.h.scene;
    scene.tweens.killTweensOf(t);
    t.setFrame(W.theo.poses.idle[0]).setDepth(this.theoHome.out.y + 0.1).setPosition(this.theoHome.out.x, this.theoHome.out.y);
    const to = { x: this.aloy.x + 22, y: this.aloy.y + 8 };
    const run = (x: number, y: number) => new Promise<void>((r) => scene.tweens.add({ targets: t, x, y, duration: 420, ease: "Sine.InOut", onComplete: () => r() }));
    t.setFlipX(true);
    playSfx("run");
    await run(to.x, to.y);
    playSfx("blip");
    await clock.wait(350);
    t.setFlipX(false);
    await run(this.theoHome.out.x, this.theoHome.out.y);
    this.theoOut = true;
    this.theoBusy = false;
  }

  // ── the jars and the team ────────────────────────────────────────────────

  /** E on the jars: move friends between the team and the jars. */
  openJars(): void {
    const { save } = this.h;
    const TM = forestScript.team;
    this.h.setBusy(true);
    const list = new TeamList(this.h.ui, {
      title: TM.title, team: save.team, jars: save.jars, jarsTitle: TM.jars, emptyJars: TM.empty,
      foot: "<b>↑ ↓ ← →</b> choose · <b>Enter</b> " + `${bi(TM.rest)} / ${bi(TM.bring)}` + " · <b>Esc</b> close",
    });
    list.onPick = ({ list: which, i }) => {
      if (which === "team") {
        const m = save.team[i];
        if (toJar(save.team, save.jars, i) === "last") return void (playSfx("back"), list.setNote(bi(TM.last)));
        playSfx("drop");
        list.setNote(bi(TM.toJars, { B: spirits[m.id].ko }, { B: spirits[m.id].en }));
      } else {
        if (fromJar(save.team, save.jars, i) === "full") return void (playSfx("back"), list.setNote(bi(TM.full)));
        playSfx("hop");
        list.setNote(undefined);
      }
    };
    list.onBack = () => this.close(list);
    this.h.setOverlay(list);
  }

  /** C anywhere: the team, and who goes out first. */
  openTeam(swap = false): void {
    const { save } = this.h;
    const TM = forestScript.team;
    this.h.setBusy(true);
    const list = new TeamList(this.h.ui, {
      title: TM.title, team: save.team, active: 0,
      note: `${bi(forestScript.catch.count as Line, { N: save.charms }, { N: save.charms })} · ${bi(forestScript.bag.riceballs, { N: save.bag.riceBalls }, { N: save.bag.riceBalls })} · ${bi(forestScript.tab, { N: save.tab }, { N: save.tab })}`,
      foot: `<b>↑ ↓</b> choose · <b>Enter</b> open its page${swap ? " (M changes moves)" : ""} · <b>C</b> close`,
    });
    // Enter: the friend's page, where it can be put at the front.
    list.onPick = ({ i }) => {
      playSfx("pick");
      list.root.hidden = true;
      const page = new SpiritPage(this.h.ui, save.team, i, () => {
        list.root.hidden = false;
        list.render(false);
        this.h.setOverlay(list);
      }, (k) => toFront(save.team, k), swap ? () => this.h.store() : undefined);
      page.bag = save.bag;
      page.onFed = () => this.h.store();
      this.h.setOverlay(page);
    };
    list.onBack = () => this.close(list);
    this.h.setOverlay(list);
  }

  private close(list: TeamList): void {
    playSfx("back");
    list.destroy();
    this.h.setOverlay(undefined);
    this.h.store();
    this.h.setBusy(false);
  }
}
