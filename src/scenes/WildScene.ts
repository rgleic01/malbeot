import Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { FORCED_MUTE, sound } from "../audio/sound";
import { stopSpeaking } from "../audio/speech";
import { clock } from "../clock";
import { script, spirits, type Line } from "../rules/content";
import type { BattleEvent } from "../rules/engine";
import { Battle, type BattleSetup } from "../rules/match";
import { addCaught, caught, firstAble, healAfterWin, maxHp, memberFighter, shareXp, tryCatch, wildFighter, type Member, type Rustler } from "../rules/wild";
import { showPage } from "../ui/book";
import { TeamList } from "../ui/team";
import { playCatch } from "./catchFx";
import { writeSlot, type SaveData } from "../state/save";
import { Hud, type MoveSlot } from "../ui/hud";
import { inkReveal } from "../ui/inkWipe";
import { showEnglish } from "../ui/lang";
import { notice } from "../ui/screens";
import { forestScript } from "../world/forestContent";
import { PLAYER_FEET, RIVAL_FEET } from "./ArenaScene";
import { Director, type Key } from "./director";
import { FighterView, loadSpirit } from "./fighterView";
import { Fx } from "./fx";
import { art, loadBackdrop, Stage } from "./stage";
import { makeTextures } from "./textures";

export type WildStart = { slot: number; save: SaveData; who: Rustler };
/** How a wild fight ended, for the forest. */
export type WildEnd = "won" | "ran" | "caught" | "out";

type Action = "fight" | "charm" | "swap" | "run";
const ACTIONS: Action[] = ["fight", "charm", "swap", "run"];
const ACTION_KEYS: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };
const B = forestScript.battle;

/** A fight with a wild spirit from the grass. The forest sleeps underneath and wakes when it's over. */
export class WildScene extends Phaser.Scene {
  private stage!: Stage;
  private hud!: Hud;
  private fx!: Fx;
  private director!: Director;
  private ui!: HTMLElement;
  private keyHandler?: (k: Key) => void;
  private start!: WildStart;
  private pv!: FighterView;
  private rv!: FighterView;
  private cursor = 0;
  /** Dev: every catch works (true) or fails (false). */
  forceCatch?: boolean;

  constructor() {
    super("wild");
  }

  preload(): void {
    loadBackdrop(this, "forest-dusk");
    for (const id of Object.keys(spirits)) loadSpirit(this, id);
  }

  create(data: WildStart): void {
    this.start = data;
    this.cursor = 0;
    makeTextures(this);
    this.ui = document.getElementById("ui")!;
    this.ui.replaceChildren();
    this.stage = new Stage(this, "forest-dusk");
    this.fx = new Fx(this, this.stage.layers.fx);
    this.hud = new Hud(this.ui);
    this.director = new Director({ scene: this, stage: this.stage, fx: this.fx, hud: this.hud, rng: Math.random, setKeys: (h) => (this.keyHandler = h) });
    this.events.on("notice", (t: string) => notice(this.ui, t));
    const onKey = (e: KeyboardEvent) => this.key(e);
    window.addEventListener("keydown", onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("keydown", onKey);
      this.keyHandler = undefined;
    });
    void this.fight();
  }

  update(_t: number, dt: number): void {
    clock.tick(dt);
    this.stage?.update(dt);
  }

  private key(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    if (e.repeat) return;
    switch (e.code) {
      case "KeyT":
        notice(this.ui, showEnglish() ? "English shown" : "English hidden", 1200);
        return;
      case "KeyM":
        if (FORCED_MUTE) return notice(this.ui, "Muted by ?mute in the address", 1500);
        sound.setMuted(!sound.isMuted());
        if (sound.isMuted()) stopSpeaking();
        notice(this.ui, sound.isMuted() ? "Sound off" : "Sound on", 1200);
        return;
      case "KeyR":
        this.director.hearAgain();
        return;
    }
    this.keyHandler?.({ key: e.key, code: e.code });
  }

  private get team(): Member[] {
    return this.start.save.team;
  }

  // ── the fight ────────────────────────────────────────────────────────────

  private async fight(): Promise<void> {
    const { who, save } = this.start;
    let active = Math.max(0, firstAble(this.team));
    const me = this.team[active];
    const setup: BattleSetup = { stage: "rematch", player: { id: me.id, level: me.level }, rival: { id: who.id, level: who.level }, brain: "random", shouts: false };
    const b = new Battle(setup, { player: memberFighter(me), rival: wildFighter(who) });
    const fought = new Set([active]);

    // It lands as the ink lifts; your spirit is already standing there.
    this.hud.showPanel(true);
    this.hud.setWide(false);
    this.hud.clearRight();
    this.hud.setFighter("player", me.id, me.level, b.player.hp, b.player.max);
    this.hud.setFighter("rival", who.id, who.level, b.rival.hp, b.rival.max);
    this.pv = new FighterView(this, this.stage.layers.actors, me.id, me.rare, true, PLAYER_FEET);
    this.rv = new FighterView(this, this.stage.layers.actors, who.id, who.rare, false, RIVAL_FEET);
    this.rv.sprite.y = this.rv.home.y - art(90);
    const reveal = inkReveal();
    await clock.wait(90);
    await this.fx.tween(this.rv.sprite, { y: this.rv.home.y }, 220, "Quad.In");
    playSfx("drop");
    this.fx.dust(this.rv.home.x, this.rv.home.y, -1, 8);
    this.fx.dust(this.rv.home.x, this.rv.home.y, 1, 8);
    await reveal;
    this.hud.showPlate(true);
    const entry = (save.book[who.id] ??= { seen: 0, caught: 0 });
    entry.seen += 1;
    if (who.rare) playSfx("sparkle");
    await this.message(who.rare ? B.appearOdd : B.appear, { B: spirits[who.id].ko }, 500);

    for (;;) {
      b.begin(Math.random);
      const action = await this.chooseAction();
      let events: BattleEvent[];
      if (action === "run") {
        playSfx("run");
        await this.message(B.ran, undefined, 200);
        await this.fx.tween(this.pv.sprite, { x: -art(70) }, 380, "Quad.In");
        return this.leave("ran");
      } else if (action === "fight") {
        const choice = await this.director.choose(b, false, true);
        if (!choice) continue;
        events = b.resolve(choice.move, undefined, Math.random).events;
      } else if (action === "charm") {
        if (save.charms <= 0) {
          playSfx("back");
          await this.message(forestScript.catch.none as Line, undefined, 900);
          continue;
        }
        save.charms -= 1;
        const share = b.rival.hp / b.rival.max;
        const caught = await playCatch({
          scene: this, stage: this.stage, fx: this.fx, hud: this.hud, director: this.director, ui: this.ui,
          pv: this.pv, rv: this.rv, id: who.id, rare: who.rare, rng: Math.random,
          setKeys: (h) => (this.keyHandler = h),
          decide: (right) => (this.forceCatch ?? tryCatch(who.id, share, right, Math.random)),
        });
        if (caught) return this.caught(b, fought, active);
        // A failed charm is spent, and the spirit takes its turn.
        events = b.resolve(null, undefined, Math.random).events;
      } else if (action === "swap") {
        const next = await this.chooseMember(active, true);
        if (next === null) continue;
        const old = this.team[active];
        await this.message(B.rest, { A: spirits[old.id].ko }, 300);
        if (old.id === save.kitten) await this.message(forestScript.kitten.sulk, { A: spirits[old.id].ko }, 500);
        active = next;
        fought.add(active);
        await this.sendOut(b, active);
        // Swapping costs the turn: the wild spirit acts.
        events = b.resolve(null, undefined, Math.random).events;
      } else {
        continue;
      }
      await this.director.play(events, b, { player: this.pv, rival: this.rv }, false);
      this.team[active].hp = Math.max(0, b.player.hp);

      if (b.rival.hp <= 0) return this.won(b, fought, active);
      if (b.player.hp <= 0) {
        const next = firstAble(this.team);
        if (next < 0) return this.allOut();
        // Worn out: you choose who goes next.
        const others = this.team.filter((m) => m.hp > 0).length;
        active = others === 1 ? next : (await this.chooseMember(active, false))!;
        fought.add(active);
        await this.sendOut(b, active);
      }
    }
  }

  /** "Who's going out?": the team list. Resolves with an index, or null if you backed out (only when it was your choice). */
  private chooseMember(active: number, voluntary: boolean): Promise<number | null> {
    const list = new TeamList(this.ui, { title: B.whoNext, team: this.team, active, foot: "<b>↑ ↓</b> choose · <b>Enter</b> send out" + (voluntary ? " · <b>Esc</b> back" : "") });
    return new Promise((resolve) => {
      let busy = false;
      const done = (i: number | null) => {
        this.keyHandler = undefined;
        list.destroy();
        resolve(i);
      };
      list.onPick = async ({ i }) => {
        if (busy) return;
        const m = this.team[i];
        if (m.hp <= 0 || i === active) {
          busy = true;
          playSfx("back");
          await this.message(m.hp <= 0 ? B.tooTired : B.alreadyOut, { A: spirits[m.id].ko }, 600);
          busy = false;
          return;
        }
        playSfx("pick");
        done(i);
      };
      if (voluntary) list.onBack = () => (playSfx("back"), done(null));
      this.keyHandler = (k) => !busy && list.key(k.code);
    });
  }

  /** Your spirit goes back (if still standing) and the chosen one comes out. */
  private async sendOut(b: Battle, active: number): Promise<void> {
    const m = this.team[active];
    if (this.pv.sprite.alpha > 0.1) await this.fx.tween(this.pv.sprite, { x: -art(70) }, 260, "Quad.In");
    this.pv.destroy();
    b.swapPlayer(memberFighter(m));
    this.pv = new FighterView(this, this.stage.layers.actors, m.id, m.rare, true, PLAYER_FEET);
    const home = this.pv.home.x;
    this.pv.sprite.x = -art(70);
    this.hud.setFighter("player", m.id, m.level, b.player.hp, b.player.max);
    playSfx("hop");
    await this.fx.tween(this.pv.sprite, { x: home }, 300, "Quad.Out");
    playSfx("drop");
    this.fx.dust(home, this.pv.home.y, 1, 6);
    await this.message(B.go, { A: spirits[m.id].ko }, 400);
  }

  /** Fight, charm, swap or run, in the move panel's four places (keys 1–4). */
  private chooseAction(): Promise<Action> {
    const { save } = this.start;
    const canSwap = this.team.filter((m) => m.hp > 0).length > 1;
    const hints: Record<Action, string> = {
      fight: "Choose a move.",
      charm: `Lay a paper charm to catch it. ${save.charms} left.`,
      swap: canSwap ? "Send out another friend. It costs your turn." : "Nobody else to send out yet.",
      run: "Get away. It always works.",
    };
    const slots: MoveSlot[] = ACTIONS.map((a) => ({
      id: a, line: B[a], hint: hints[a],
      state: a === "swap" && !canSwap ? "off" : "ok",
    }));
    this.hud.showMoves(slots, this.cursor);
    return new Promise((resolve) => {
      const pick = (i: number) => {
        if (slots[i].state !== "ok") {
          playSfx("back");
          return;
        }
        this.cursor = i;
        playSfx("pick");
        this.keyHandler = undefined;
        this.hud.onMoveClick = this.hud.onMoveHover = undefined;
        resolve(ACTIONS[i]);
      };
      const move = (dx: number, dy: number) => {
        const col = this.cursor % 2, row = Math.floor(this.cursor / 2);
        this.cursor = ((row + dy + 2) % 2) * 2 + ((col + dx + 2) % 2);
        playSfx("move");
        this.hud.selectMove(this.cursor);
      };
      this.hud.onMoveClick = pick;
      this.hud.onMoveHover = (i) => {
        if (i !== this.cursor) (this.cursor = i), this.hud.selectMove(i);
      };
      this.keyHandler = (k) => {
        if (k.code in ACTION_KEYS) return pick(ACTION_KEYS[k.code]);
        if (k.code === "ArrowLeft" || k.code === "KeyA") return move(-1, 0);
        if (k.code === "ArrowRight" || k.code === "KeyD") return move(1, 0);
        if (k.code === "ArrowUp" || k.code === "KeyW") return move(0, -1);
        if (k.code === "ArrowDown" || k.code === "KeyS") return move(0, 1);
        if (k.code === "Enter" || k.code === "NumpadEnter" || k.code === "Space") return pick(this.cursor);
      };
    });
  }

  // ── endings ──────────────────────────────────────────────────────────────

  private async won(_b: Battle, fought: Set<number>, active: number): Promise<void> {
    playSfx("win");
    await clock.wait(300);
    await this.reward(fought, active);
    return this.leave("won");
  }

  /** Caught: it pays the same as a win; it joins the team (or a jar), gets its page, and your kitten has a sniff. */
  private async caught(b: Battle, fought: Set<number>, active: number): Promise<void> {
    const { who, save } = this.start;
    const m = caught(who, b.rival);
    await this.reward(fought, active, false);
    const where = addCaught(this.team, save.jars, m);
    const entry = (save.book[who.id] ??= { seen: 1, caught: 0 });
    const first = entry.caught === 0;
    entry.caught += 1;
    if (who.rare) entry.rare = true;
    if (where === "jar") await this.message(forestScript.team.toJars, { B: spirits[who.id].ko }, 900);
    if (first) {
      playSfx("learn");
      await this.message(forestScript.catch.newPage as Line, undefined, 400);
      await showPage(this.ui, save, who.id, (h) => (this.keyHandler = h));
    }
    if (save.team.some((t) => t.id === save.kitten && t.hp > 0)) {
      await this.message(forestScript.kitten.sniff, { A: spirits[save.kitten].ko, B: spirits[who.id].ko }, 900);
    }
    return this.leave("caught");
  }

  /** XP for everyone (and levels), 20% health back for those who fought, the kitten struts if it was out. */
  private async reward(fought: Set<number>, active: number, strut = true): Promise<void> {
    const { who, save } = this.start;
    const before = this.team.map((m) => m.level);
    const xpBefore = this.team.map((m) => m.xp);
    shareXp(this.team, fought, who.level, save.chain);
    for (const i of fought) {
      const m = this.team[i];
      const gained = gainedXp(before[i], xpBefore[i], m);
      await this.message(B.xp, { A: spirits[m.id].ko, N: gained }, 450);
      if (m.level > before[i]) {
        if (i === active) await this.director.learn(this.pv, m.id, m.level, undefined);
        else await this.message(script.messages.levelUp, { A: spirits[m.id].ko, N: m.level }, 600);
        this.hud.setFighter("player", this.team[active].id, this.team[active].level, this.team[active].hp, maxHp(this.team[active]));
      }
    }
    healAfterWin(this.team, fought);
    void this.hud.setHp("player", this.team[active].hp, 500);
    playSfx("heal", 0.3);
    await this.message(B.breath, undefined, 500);
    if (this.team[active].id === save.kitten) {
      void this.fx.tween(this.pv.sprite, { y: this.pv.home.y - art(10) }, 120, "Quad.Out", { yoyo: true, repeat: 1 });
      if (strut) await this.message(forestScript.kitten.strut, { A: spirits[save.kitten].ko }, 700);
    }
  }

  private async allOut(): Promise<void> {
    await this.message(B.allTired, undefined, 1200);
    return this.leave("out");
  }

  private async message(line: Line, vars?: Record<string, string | number>, hold = 500): Promise<void> {
    await this.director.message(line, vars, hold);
  }

  /** Save, fade, and give the forest back. */
  private async leave(end: WildEnd): Promise<void> {
    this.start.save.savedAt = Date.now();
    writeSlot(this.start.slot, this.start.save);
    this.cameras.main.fadeOut(260, 14, 17, 25);
    await clock.wait(280);
    this.hud.destroy();
    this.scene.stop();
    this.scene.wake("forest", { end });
  }
}

/** XP gained, from the level and XP before and after (levels may have been crossed). */
function gainedXp(level: number, xp: number, m: Member): number {
  let total = m.xp - xp;
  for (let l = level; l < m.level; l++) total += 12 * l;
  return total;
}
