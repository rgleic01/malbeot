import Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { FORCED_MUTE, sound } from "../audio/sound";
import { stopSpeaking } from "../audio/speech";
import { clock } from "../clock";
import { script, spirits, type Line } from "../rules/content";
import type { BattleEvent } from "../rules/engine";
import { Battle, type BattleSetup } from "../rules/match";
import { makeFighter, type Fighter } from "../rules/engine";
import type { Foe } from "../rules/shrine";
import { addCaught, caught, firstAble, healAfterWin, maxHp, memberFighter, shareXp, tryCatch, wildFighter, xpToNext, type Member, type Rustler } from "../rules/wild";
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
import { FighterView, loadSpirit, sheets } from "./fighterView";
import { playGrow } from "./growFx";
import { pickName } from "./catchFx";
import { Fx } from "./fx";
import { art, loadBackdrop, Stage } from "./stage";
import { makeTextures } from "./textures";
import { tip } from "../ui/tips";
import { logAnswer, nameKey, shoutKey } from "../rules/answers";
import { grow, growsInto, stay, learn, learnsBetween, movesAt, plainHit, randomPersonality, settle, swapMove, xpParts } from "../rules/wild";
import { makeRoom } from "../ui/learnPanel";
import { kittenPersonality, moves, type Shout } from "../rules/content";
import { PEOPLE } from "../rules/people";

/**
 * `jeongho`: a match instead of a wild spirit (`who` is then the first spirit): 정호 at the shrine, or with `person`
 * one of the people on the road (plan 03), with their own lines, voice and shouts.
 */
export type WildStart = { slot: number; save: SaveData; who: Rustler; jeongho?: { team: Foe[]; again: boolean; person?: string; scene?: SceneFight } };
/** A fight in a story scene (plan 04): the scene says what's said before and after, so the fight says nothing itself. */
export type SceneFight = { name: Line; voice?: string; shouts?: Shout[] };
/** How a fight ended, for the forest. "beat": you beat 정호; "lost": he beat you. */
export type WildEnd = "won" | "ran" | "caught" | "out" | "beat" | "lost";
const J = forestScript.jeongho as unknown as Record<string, Line | Line[]>;
const lines = (v: Line | Line[]) => (Array.isArray(v) ? v : [v]);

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
  /** For test scripts: which choice the fight is waiting for, the battle and who is out. */
  phase: "busy" | "action" | "move" | "team" = "busy";
  battle?: Battle;
  active = 0;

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
    if (this.start.save.time === "night") this.stage.setNight();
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
      case "KeyH": {
        if (!this.start.jeongho) break;
        const mode = this.director.pressH();
        if (mode !== undefined) notice(this.ui, mode ? "Shout words hidden until you ask (H shows them)" : "Shout words shown", 2200);
        return;
      }
    }
    this.keyHandler?.({ key: e.key, code: e.code });
  }

  private get team(): Member[] {
    return this.start.save.team;
  }

  // ── the fight ────────────────────────────────────────────────────────────

  private async fight(): Promise<void> {
    const { who, save, jeongho } = this.start;
    let active = Math.max(0, firstAble(this.team));
    const me = this.team[active];
    const setup: BattleSetup = jeongho
      ? { stage: "rematch", player: { id: me.id, level: me.level }, rival: jeongho.team[0], brain: "proper", shouts: !jeongho.scene || !!jeongho.scene.shouts?.length }
      : { stage: "rematch", player: { id: me.id, level: me.level }, rival: { id: who.id, level: who.level }, brain: "random", shouts: false };
    const b = new Battle(setup, { player: memberFighter(me), rival: jeongho ? this.hisFighter(jeongho.team[0]) : wildFighter(who) });
    const person = jeongho?.person ? PEOPLE[jeongho.person] : undefined;
    const sf = jeongho?.scene;
    this.director.speaker = sf ? { name: sf.name, voice: sf.voice ?? "" } : person ? { name: person.name, voice: jeongho!.person! } : { name: script.rival.name, voice: "jeongho" };
    if (jeongho) b.shouts = this.shoutsFor(jeongho.team[0]);
    let fought = new Set([active]);
    let foe = 0;
    this.battle = b;
    this.active = active;

    // It lands as the ink lifts; your spirit is already standing there.
    this.hud.showPanel(true);
    this.hud.setWide(false);
    this.hud.clearRight();
    this.hud.setFighter("player", me.id, me.level, b.player.hp, b.player.max);
    this.hud.setXp(me.xp / xpToNext(me.level));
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
    // Met before: the moves show how they'd do against it.
    this.director.showMarks = entry.seen > 0;
    entry.seen += 1;
    if (jeongho) await this.message(script.messages.sendOut, { B: spirits[who.id].ko }, 500);
    else {
      if (who.rare) playSfx("sparkle");
      await this.message(who.rare ? B.appearOdd : B.appear, { B: spirits[who.id].ko }, 500);
    }

    // A turn begins once and stays begun while you look at the menus and back out of them.
    let shout: Line | undefined;
    let begun = false;
    for (;;) {
      if (!begun) {
        const start = b.begin(Math.random);
        begun = true;
        shout = start.shout !== undefined ? b.shouts[start.shout] : undefined;
        if (shout) await this.director.shoutIntro(shout);
        if (shout) tip(save, "shout");
      }
      if (!jeongho) tip(save, "wild");
      const action = await this.chooseAction();
      let events: BattleEvent[];
      let readRight = false;
      if (action === "run") {
        playSfx("run");
        await this.message(B.ran, undefined, 200);
        await this.fx.tween(this.pv.sprite, { x: -art(70) }, 380, "Quad.In");
        return this.leave("ran");
      } else if (action === "fight") {
        tip(save, "moves");
        this.phase = "move";
        const choice = await this.director.choose(b, !!shout, true);
        this.phase = "busy";
        if (!choice) continue;
        ({ events, readRight } = b.resolve(choice.move, choice.stance, Math.random));
        if (b.player.breath && Object.values(b.player.breath).some((n) => n <= 3)) tip(save, "breath");
        if (shout) logAnswer(save.answers, shoutKey(shout.ko), readRight ? "right" : choice.stance ? "wrong" : "heard", englishShown());
      } else if (action === "charm") {
        if (save.charms <= 0) {
          playSfx("back");
          await this.message(forestScript.catch.none as Line, undefined, 900);
          continue;
        }
        save.charms -= 1;
        tip(save, "charm");
        if (save.charms <= 3) tip(save, "charmsLow");
        const share = b.rival.hp / b.rival.max;
        const caught = await playCatch({
          scene: this, stage: this.stage, fx: this.fx, hud: this.hud, director: this.director, ui: this.ui,
          pv: this.pv, rv: this.rv, id: who.id, rare: who.rare, rng: Math.random,
          setKeys: (h) => (this.keyHandler = h),
          decide: (right) => {
            logAnswer(save.answers, nameKey(who.id), right ? "right" : "wrong", englishShown());
            return this.forceCatch ?? tryCatch(who.id, share, right, Math.random, !!b.rival.trouble);
          },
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
      begun = false;
      this.director.endShout();
      if (readRight) await this.director.readRight(this.pv);
      await this.director.play(events, b, { player: this.pv, rival: this.rv }, false);
      if (events.some((e) => e.k === "trouble")) tip(save, "trouble");
      if (shout) this.hud.log(`${this.director.speaker.name.en}: “${shout.en}”`);
      settle(this.team[active], b.player);

      if (b.rival.hp <= 0 && jeongho) {
        // Each of his spirits pays like a wild one; then the next comes out, or you've won.
        await this.reward(fought, active, false, jeongho.team[foe].level);
        foe += 1;
        if (foe >= jeongho.team.length) return this.beatJeongho();
        await this.sendOutHis(b, jeongho.team[foe]);
        fought = new Set([active]);
        continue;
      }
      if (b.rival.hp <= 0) return this.won(b, fought, active);
      if (b.player.hp <= 0) {
        tip(save, "fainted");
        const next = firstAble(this.team);
        if (next < 0) return jeongho ? this.lostToJeongho() : this.allOut();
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
    this.phase = "team";
    const list = new TeamList(this.ui, { title: B.whoNext, team: this.team, active, foot: "<b>↑ ↓</b> choose · <b>Enter</b> send out" + (voluntary ? " · <b>Esc</b> back" : "") });
    return new Promise((resolve) => {
      let busy = false;
      const done = (i: number | null) => {
        this.keyHandler = undefined;
        this.phase = "busy";
        if (i !== null) this.active = i;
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
    this.active = active;
    const m = this.team[active];
    if (this.pv.sprite.alpha > 0.1) await this.fx.tween(this.pv.sprite, { x: -art(70) }, 260, "Quad.In");
    this.pv.destroy();
    b.swapPlayer(memberFighter(m));
    this.pv = new FighterView(this, this.stage.layers.actors, m.id, m.rare, true, PLAYER_FEET);
    const home = this.pv.home.x;
    this.pv.sprite.x = -art(70);
    this.hud.setFighter("player", m.id, m.level, b.player.hp, b.player.max);
    this.hud.setXp(m.xp / xpToNext(m.level));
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
    const match = !!this.start.jeongho;
    const hints: Record<Action, string> = {
      fight: "Choose a move.",
      charm: match ? "Not in a match: his spirits are his friends." : `Lay a paper charm to catch it. ${save.charms} left.`,
      swap: canSwap ? "Send out another friend. It costs your turn." : "Nobody else to send out yet.",
      run: match ? "Not from a match." : "Get away. It always works.",
    };
    const slots: MoveSlot[] = ACTIONS.map((a) => ({
      id: a, line: B[a], hint: hints[a],
      state: (a === "swap" && !canSwap) || (match && (a === "charm" || a === "run")) ? "off" : "ok",
    }));
    this.hud.showMoves(slots, this.cursor);
    this.phase = "action";
    return new Promise((resolve) => {
      const pick = (i: number) => {
        if (slots[i].state !== "ok") {
          playSfx("back");
          return;
        }
        this.cursor = i;
        playSfx("pick");
        this.keyHandler = undefined;
        this.phase = "busy";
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
    if (where === "jar") {
      tip(save, "jar");
      await this.message(forestScript.team.toJars, { B: spirits[who.id].ko }, 900);
    }
    tip(save, "caught");
    if (first) {
      playSfx("learn");
      await this.message(forestScript.catch.newPage as Line, undefined, 400);
      await showPage(this.ui, save, who.id, (h) => (this.keyHandler = h));
      tip(save, "personality");
    }
    if (save.team.some((t) => t.id === save.kitten && t.hp > 0)) {
      await this.message(forestScript.kitten.sniff, { A: spirits[save.kitten].ko, B: spirits[who.id].ko }, 900);
    }
    return this.leave("caught");
  }

  /** XP for everyone (and levels, and new moves), 10% health back for those who fought, the kitten struts if it was out. */
  private async reward(fought: Set<number>, active: number, strut = true, level = this.start.who.level): Promise<void> {
    const { save } = this.start;
    const before = this.team.map((m) => m.level);
    const xpBefore = this.team.map((m) => m.xp);
    // The chain is the sound hunt's: a match with 정호 pays without it, but his spirits are somebody's, so they pay more.
    const chain = this.start.jeongho ? 0 : save.chain;
    const payer = { owned: !!this.start.jeongho, stage: spirits[this.battle?.rival.id ?? this.start.who.id]?.stage ?? 1 };
    shareXp(this.team, fought, level, chain, payer);
    for (const i of fought) {
      const m = this.team[i];
      const gained = gainedXp(before[i], xpBefore[i], m);
      await this.message(B.xp, { A: spirits[m.id].ko, N: gained }, 450);
      // Say what helped, beside the number.
      const parts = xpParts(level, before[i], chain, payer);
      if (parts.gap) await this.message(B.xpGap, undefined, 300);
      if (parts.chain) await this.message(B.xpChain, { N: chain }, 300);
      if (m.level > before[i]) {
        if (i === active) await this.director.learn(this.pv, m.id, m.level, undefined);
        else await this.message(script.messages.levelUp, { A: spirits[m.id].ko, N: m.level }, 600);
        this.hud.setFighter("player", this.team[active].id, this.team[active].level, this.team[active].hp, maxHp(this.team[active]));
      }
    }
    await this.learnNew(before);
    this.hud.setXp(this.team[active].xp / xpToNext(this.team[active].level));
    healAfterWin(this.team, fought);
    void this.hud.setHp("player", this.team[active].hp, 500);
    playSfx("heal", 0.3);
    await this.message(B.breath, undefined, 500);
    if (this.team[active].id === save.kitten) {
      void this.fx.tween(this.pv.sprite, { y: this.pv.home.y - art(10) }, 120, "Quad.Out", { yoyo: true, repeat: 1 });
      if (strut) await this.message(forestScript.kitten.strut, { A: spirits[save.kitten].ko }, 700);
    }
    await this.growUp(active);
  }

  /** Anyone whose level has come grows up, on screen, one at a time (plan 03 step 4). */
  private async growUp(active: number): Promise<void> {
    const { save } = this.start;
    const G = forestScript.grow;
    const setKeys = (h: ((k: Key) => void) | undefined) => (this.keyHandler = h);
    for (let i = 0; i < this.team.length; i++) {
      const m = this.team[i];
      const to = growsInto(m);
      if (!to || !sheets[to]) continue;
      if (this.pv.id !== m.id || i !== active) {
        // Somebody else on the team: it comes out to grow.
        this.pv.destroy();
        this.pv = new FighterView(this, this.stage.layers.actors, m.id, m.rare, true, PLAYER_FEET);
        this.hud.setFighter("player", m.id, m.level, m.hp, maxHp(m));
        active = i;
      }
      // The fight is over: the rival and its plate leave and don't come back.
      const quiet = (on: boolean) => {
        if (!on) return;
        this.hud.showPlate(false);
        this.tweens.add({ targets: this.rv.sprite, alpha: 0, duration: 500 });
      };
      const nv = await playGrow({ scene: this, stage: this.stage, fx: this.fx, director: this.director, ui: this.ui, pv: this.pv, feet: PLAYER_FEET, rare: m.rare, quiet, setKeys }, to);
      // Tips are hidden while it happens; this one says Esc keeps it as it is, next time.
      tip(save, "grow");
      if (!nv) {
        stay(m);
        continue;
      }
      const was = spirits[m.id].ko;
      grow(m);
      this.pv = nv;
      this.hud.setFighter("player", m.id, m.level, m.hp, maxHp(m));
      await this.message(G.grew, { A: was, B: spirits[m.id].ko }, 900);
      // You hear its new name and call it for the first time. Right or wrong, it answers.
      const right = await pickName({ id: m.id, rng: Math.random, director: this.director, hud: this.hud, setKeys }, G.call);
      logAnswer(save.answers, nameKey(m.id), right ? "right" : "wrong", englishShown());
      playSfx(right ? "readRight" : "hop");
      void this.fx.tween(nv.sprite, { y: nv.home.y - art(right ? 10 : 5) }, 130, "Quad.Out", { yoyo: true, repeat: right ? 1 : 0 });
      await this.message(G.answered, { B: spirits[m.id].ko }, 700);
      // The old page stays in the book; the new one opens.
      const entry = (save.book[m.id] ??= { seen: 0, caught: 0 });
      entry.seen = Math.max(1, entry.seen);
      entry.caught = Math.max(1, entry.caught);
      writeSlot(this.start.slot, save);
      await showPage(this.ui, save, m.id, setKeys);
    }
  }

  /** Moves learned on the levels just gained: into a free slot, or the player chooses what makes room (or not now). */
  private async learnNew(before: number[]): Promise<void> {
    const L = forestScript.learn;
    for (let i = 0; i < this.team.length; i++) {
      const m = this.team[i];
      for (const move of learnsBetween(m.id, before[i] ?? m.level, m.level)) {
        const vars = { A: spirits[m.id].ko, M: moves[move].ko };
        const got = learn(m, move);
        if (got === "added") {
          playSfx("learn");
          await this.message(script.messages.learn, vars, 800);
        } else if (got === "full") {
          playSfx("pick");
          tip(this.start.save, "learnFull");
          const out = await makeRoom(this.ui, spirits[m.id].ko, spirits[m.id].en, m.moves!, plainHit(m.id), move, (h) => (this.keyHandler = h ? (k) => h(k) : undefined));
          if (out && swapMove(m, out, move)) {
            playSfx("learn");
            await this.message(L.forgot, { ...vars, B: moves[out].ko }, 900);
          } else await this.message(L.later, vars, 900);
        }
      }
    }
  }

  /** One of 정호's spirits: his kitten has its own personality, the rest a random one; the moves for its level. */
  private hisFighter(f: Foe): Fighter {
    return makeFighter(f.id, f.level, "rival", { personality: kittenPersonality[f.id] ?? randomPersonality(Math.random), moves: movesAt(f.id, f.level) });
  }

  /** His next spirit drops in. */
  /** The person's own shouts; 정호's two-part ones once his spirit is level 10 or more. */
  private shoutsFor(f: Foe): Shout[] {
    const sf = this.start.jeongho?.scene;
    if (sf) return sf.shouts?.length ? sf.shouts : script.shouts;
    const person = this.start.jeongho?.person;
    if (person) return PEOPLE[person].shouts;
    return f.level >= 10 && script.longShouts?.length ? script.longShouts : script.shouts;
  }

  private async sendOutHis(b: Battle, f: Foe): Promise<void> {
    this.rv.destroy();
    b.swapRival(this.hisFighter(f));
    b.shouts = this.shoutsFor(f);
    const entry = (this.start.save.book[f.id] ??= { seen: 0, caught: 0 });
    this.director.showMarks = entry.seen > 0;
    entry.seen += 1;
    this.rv = new FighterView(this, this.stage.layers.actors, f.id, false, false, RIVAL_FEET);
    this.rv.sprite.y = this.rv.home.y - art(90);
    this.hud.setFighter("rival", f.id, f.level, b.rival.hp, b.rival.max);
    await this.fx.tween(this.rv.sprite, { y: this.rv.home.y }, 220, "Quad.In");
    playSfx("drop");
    this.fx.dust(this.rv.home.x, this.rv.home.y, -1, 8);
    this.fx.dust(this.rv.home.x, this.rv.home.y, 1, 8);
    await this.message(script.messages.sendOut, { B: spirits[f.id].ko }, 500);
  }

  private async beatJeongho(): Promise<void> {
    const { save, jeongho } = this.start;
    playSfx("win");
    await clock.wait(400);
    const person = jeongho!.person ? PEOPLE[jeongho!.person] : undefined;
    if (jeongho!.scene) {
      // The scene says what comes after.
    } else if (person) await this.director.jeongho(jeongho!.again ? person.againYouWin : person.youWin);
    else {
      for (const line of lines(jeongho!.again ? J.againYouWin : J.youWin)) await this.director.jeongho(line);
      save.flags.jeongho = true;
    }
    return this.leave("beat");
  }

  private async lostToJeongho(): Promise<void> {
    await this.message(B.allTired, undefined, 900);
    const id = this.start.jeongho!.person;
    if (this.start.jeongho!.scene) {
      // The scene says what comes after.
    } else if (id) await this.director.jeongho(this.start.jeongho!.again ? PEOPLE[id].againYouLose : PEOPLE[id].youLose);
    else for (const line of lines(this.start.jeongho!.again ? J.againYouLose : J.youLose)) await this.director.jeongho(line);
    return this.leave("lost");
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
  for (let l = level; l < m.level; l++) total += xpToNext(l);
  return total;
}

/** T is on: English shows under the lines (for the answer log). */
const englishShown = () => document.body.classList.contains("show-en");
