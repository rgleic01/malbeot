import Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { FORCED_MUTE, sound } from "../audio/sound";
import { stopSpeaking } from "../audio/speech";
import { clock } from "../clock";
import { KITTENS, moves, script, spirits } from "../rules/content";
import { makeFighter } from "../rules/engine";
import { afterBattle, grownUpUnlocked, setupFor, startProgress, type BattleSetup, type Progress, type Stage as Round } from "../rules/match";
import { forestDevOn } from "../ui/forestDev";
import { mountDevPanel, readDevSetup } from "../ui/dev";
import { Hud } from "../ui/hud";
import { newSave, writeSlot } from "../state/save";
import { ForestMap } from "../world/forest";
import { showEnglish } from "../ui/lang";
import { Menu, notice, PickUi } from "../ui/screens";
import { Director, type Key } from "./director";
import { FighterView, loadSpirit } from "./fighterView";
import { Fx } from "./fx";
import { playMove, type Hit } from "./moveAnims";
import { art, loadBackdrop, Stage } from "./stage";
import { makeTextures } from "./textures";

export const PLAYER_FEET = { x: 106, y: 187 };
export const RIVAL_FEET = { x: 318, y: 179 };
const PICK_FEET = [{ x: 92, y: 186 }, { x: 214, y: 186 }, { x: 336, y: 186 }];

/** Remembered while the page is open: 정호's hello is said once. */
let introDone = false;

/** story: a new game from the title screen; after the first fight it goes on to the forest. */
type StartData = { dev?: BattleSetup; story?: { slot: number; name: string } };

export class ArenaScene extends Phaser.Scene {
  stage!: Stage;
  hud!: Hud;
  fx!: Fx;
  director!: Director;
  private keyHandler?: (k: Key) => void;
  private ui!: HTMLElement;
  private views: FighterView[] = [];
  private sumsEl?: HTMLElement;
  private story?: { slot: number; name: string };

  constructor() {
    super("arena");
  }

  preload(): void {
    loadBackdrop(this, "forest-dusk");
    for (const id of Object.keys(spirits)) loadSpirit(this, id);
  }

  create(data: StartData): void {
    this.story = data.story;
    makeTextures(this);
    this.ui = document.getElementById("ui")!;
    this.ui.replaceChildren();
    this.stage = new Stage(this, "forest-dusk");
    this.fx = new Fx(this, this.stage.layers.fx);
    this.hud = new Hud(this.ui);
    this.director = new Director({
      scene: this, stage: this.stage, fx: this.fx, hud: this.hud, rng: Math.random,
      setKeys: (h) => (this.keyHandler = h),
      showSums: (t) => this.sumsEl && (this.sumsEl.textContent = t),
    });
    this.events.on("notice", (t: string) => notice(this.ui, t));
    const onKey = (e: KeyboardEvent) => this.key(e);
    window.addEventListener("keydown", onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener("keydown", onKey));

    const params = new URLSearchParams(location.search);
    if (params.has("test")) {
      void this.feelTest(params.get("test") || "swat");
      return;
    }
    if (params.has("dev") && !forestDevOn()) {
      mountDevPanel(this.ui, data.dev, (setup) => this.restartWith({ dev: setup }));
      this.sumsEl = document.createElement("div");
      this.sumsEl.className = "sums";
      this.ui.append(this.sumsEl);
      void this.devBattle(data.dev ?? readDevSetup());
      return;
    }
    void this.pickScreen();
  }

  private restartWith(data: StartData): void {
    clock.cancelAll();
    stopSpeaking();
    this.keyHandler = undefined;
    this.views = [];
    this.scene.restart(data);
  }

  // ── keys ─────────────────────────────────────────────────────────────────

  private key(e: KeyboardEvent): void {
    const target = e.target as HTMLElement | null;
    if (target && ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(target.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    if (e.repeat && e.code === "Space") return;
    switch (e.code) {
      case "KeyT": {
        const on = showEnglish();
        notice(this.ui, on ? "English shown" : "English hidden", 1200);
        return;
      }
      case "KeyM": {
        if (FORCED_MUTE) {
          notice(this.ui, "Muted by ?mute in the address", 1500);
          return;
        }
        sound.setMuted(!sound.isMuted());
        if (sound.isMuted()) stopSpeaking();
        notice(this.ui, sound.isMuted() ? "Sound off" : "Sound on", 1200);
        return;
      }
      case "KeyH": {
        const mode = this.director.pressH();
        if (mode !== undefined) notice(this.ui, mode ? "Shout words hidden until you ask (H shows them)" : "Shout words shown", 2200);
        return;
      }
      case "KeyR":
        this.director.hearAgain();
        return;
      case "Escape":
        if (this.story) {
          clock.cancelAll();
          stopSpeaking();
          this.scene.start("title");
        } else if (!new URLSearchParams(location.search).has("dev") || forestDevOn()) this.restartWith({});
        return;
    }
    this.keyHandler?.({ key: e.key, code: e.code });
  }

  // ── spirits on stage ─────────────────────────────────────────────────────

  private addView(id: string, rare: boolean, mirrored: boolean, feet: { x: number; y: number }): FighterView {
    const v = new FighterView(this, this.stage.layers.actors, id, rare, mirrored, feet);
    this.views.push(v);
    return v;
  }

  private clearViews(): void {
    this.views.forEach((v) => v.destroy());
    this.views = [];
  }

  /** Hops in from the side of the screen. */
  private async hopIn(v: FighterView): Promise<void> {
    const from = v.forward === 1 ? -art(60) : 1280 + art(60);
    v.sprite.x = from;
    const hops = 4;
    for (let i = 1; i <= hops; i++) {
      const x = from + ((v.home.x - from) * i) / hops;
      playSfx("hop");
      await this.fx.tween(v.sprite, { x }, 150, "Linear");
      void this.fx.tween(v.sprite, { y: v.home.y - art(8) }, 75, "Quad.Out", { yoyo: true });
    }
    v.sprite.setPosition(v.home.x, v.home.y);
    playSfx("drop");
    this.fx.dust(v.home.x, v.home.y, v.forward, 6);
  }

  /** A giant walks in: every step shakes the ground. */
  private async stompIn(v: FighterView, steps = 5): Promise<void> {
    const from = v.forward === 1 ? -art(110) : 1280 + art(110);
    v.sprite.x = from;
    for (let i = 1; i <= steps; i++) {
      const x = from + ((v.home.x - from) * i) / steps;
      await this.fx.tween(v.sprite, { x, y: v.home.y - art(5) }, 230, "Sine.InOut");
      v.sprite.y = v.home.y;
      this.stage.stomp(art(4 + i));
      this.stage.shake(10 + i * 3, 300, 1);
      playSfx("step", 0.5 + i * 0.1);
      this.fx.dust(v.sprite.x, v.home.y, v.forward, 12, 1.5);
      this.fx.dust(v.sprite.x, v.home.y, v.forward === 1 ? -1 : 1, 12, 1.5);
      await clock.wait(140);
    }
  }

  // ── the pick screen ──────────────────────────────────────────────────────

  private async pickScreen(): Promise<void> {
    this.hud.showPanel(false);
    const kittens = KITTENS.map((id, i) => this.addView(id, false, false, PICK_FEET[i]));
    const boxes = kittens.map((v) => {
      const w = art(v.sheet.frameWidth);
      return { x: v.home.x - art(v.sheet.feet.x), y: v.home.y - v.height, w, h: v.height };
    });
    const ui = new PickUi(this.ui, boxes);
    let index = 0;
    const select = (i: number, quiet = false) => {
      index = (i + KITTENS.length) % KITTENS.length;
      ui.show(KITTENS[index]);
      const v = kittens[index];
      if (!quiet) playSfx("hop");
      this.tweens.killTweensOf(v.sprite);
      v.sprite.y = v.home.y;
      void this.fx.tween(v.sprite, { y: v.home.y - art(10) }, 110, "Quad.Out", { yoyo: true });
      kittens.forEach((k, n) => k.sprite.setAlpha(n === index ? 1 : 0.8));
    };
    select(0, true);
    const chosen = await new Promise<number>((resolve) => {
      ui.onHover = (i) => i !== index && select(i);
      ui.onClick = (i) => (i < 0 || i === index ? resolve(index) : select(i));
      this.keyHandler = (k) => {
        if (k.code === "ArrowLeft" || k.code === "KeyA") select(index - 1);
        else if (k.code === "ArrowRight" || k.code === "KeyD") select(index + 1);
        else if (k.code === "Enter" || k.code === "Space" || k.code === "NumpadEnter") resolve(index);
      };
    });
    this.keyHandler = undefined;
    playSfx("pick");
    sound.unlock();
    ui.hideCaption();
    const kitten = KITTENS[chosen];
    const v = kittens[chosen];
    kittens.forEach((k) => k.sprite.setAlpha(1));
    // Its first word, mouth open.
    if (spirits[kitten].firstWord) await this.director.spiritSays(v, spirits[kitten].firstWord!);
    // The others wander off; the chosen one runs to its place.
    await Promise.all(kittens.map(async (k, n) => {
      if (n === chosen) return;
      await clock.wait(n * 80);
      await this.fx.tween(k.sprite, { x: k.home.x + (n < chosen ? -1 : 1) * 700 }, 520, "Quad.In");
    }));
    await this.fx.tween(v.sprite, { x: -art(60) }, 360, "Quad.In");
    ui.destroy();
    this.clearViews();
    await this.run(kitten);
  }

  // ── the run: first fight, learning, rematches, giants ────────────────────

  private async run(kitten: string): Promise<void> {
    let progress = startProgress(kitten);
    const epoch = clock.epoch;
    this.hud.setWide(true);
    this.hud.clearRight();
    let pv = this.addView(kitten, false, true, PLAYER_FEET);
    await this.hopIn(pv);
    if (!introDone) {
      for (const line of script.rival.intro) await this.director.jeongho(line);
      introDone = true;
    }
    await this.director.jeongho(script.rival.picks[progress.rival]);
    let rv = this.addView(progress.rival, false, false, RIVAL_FEET);
    await this.hopIn(rv);
    await this.sendOut(progress.rival, progress.rivalLevel, progress.playerLevel, pv);
    await this.director.jeongho(script.rival.start);

    let round: Round = "first";
    while (epoch === clock.epoch) {
      const setup = setupFor(progress, round);
      const winner = await this.director.battle(setup, pv, rv, round === "giants");
      const won = winner === "player";
      await clock.wait(400);
      if (won) {
        playSfx("win");
        await this.director.jeongho(script.rival.loses);
      } else {
        await this.director.jeongho(script.rival.wins);
        await this.director.message(script.messages.comfort, undefined, 900);
      }
      const before = progress;
      const out = afterBattle(progress, round, won);
      progress = out.progress;
      if (round === "first") await this.director.learn(pv, kitten, out.levelUp!, out.learned);
      else if (out.levelUp) await this.director.learn(pv, kitten, out.levelUp, undefined);
      if (this.story) return this.toForest(kitten, progress.playerLevel);
      const next = await this.menu(progress, !grownUpUnlocked(before) && grownUpUnlocked(progress));
      if (next === "otherCat") return this.restartWith({});
      round = next === "grownUp" ? "giants" : "rematch";
      // Set the stage for the next battle.
      this.hud.log(null);
      this.clearViews();
      const s = setupFor(progress, round);
      this.hud.showPanel(false);
      this.hud.showPlate(false);
      this.hud.clearRight();
      pv = this.addView(s.player.id, false, true, PLAYER_FEET);
      rv = this.addView(s.rival.id, false, false, RIVAL_FEET);
      if (round === "giants") {
        rv.sprite.setVisible(false);
        await this.giantsArrive(pv, rv);
        await this.director.jeongho(script.rival.giants);
      } else {
        await Promise.all([this.hopIn(pv), this.hopIn(rv)]);
        await this.director.jeongho(script.rival.rematch);
      }
      await this.sendOut(s.rival.id, s.rival.level, s.player.level, pv);
    }
  }

  /** A new game: the first fight is over, so write the save and fade to the edge of the forest. */
  private async toForest(kitten: string, level: number): Promise<void> {
    const { slot, name } = this.story!;
    const start = new ForestMap().find("@")!;
    writeSlot(slot, newSave(name, kitten, start, level, makeFighter(kitten, level, "player").max));
    await clock.wait(500);
    this.cameras.main.fadeOut(700, 14, 17, 25);
    this.hud.showPanel(false);
    this.hud.showPlate(false);
    await clock.wait(750);
    this.scene.start("forest", { slot, fresh: true });
  }

  /** "정호's ___ came out!" with your status on the left. */
  private async sendOut(rivalId: string, rivalLevel: number, playerLevel: number, pv: FighterView): Promise<void> {
    const p = makeFighter(pv.id, playerLevel, "player");
    this.hud.showPanel(true);
    this.hud.setWide(false);
    this.hud.setFighter("player", pv.id, playerLevel, p.max, p.max);
    const r = makeFighter(rivalId, rivalLevel, "rival");
    this.hud.setFighter("rival", rivalId, rivalLevel, r.max, r.max);
    this.hud.showPlate(true);
    await this.director.message(script.messages.sendOut, { B: spirits[rivalId].ko }, 700);
  }

  private async giantsArrive(pv: FighterView, rv: FighterView): Promise<void> {
    const dim = this.add.rectangle(640, 360, 1500, 900, 0x0a0610, 0).setDepth(2.5);
    await this.fx.tween(dim, { fillAlpha: 0.5 }, 500);
    playSfx("roar");
    this.stage.shake(6, 1400, 0.4);
    await clock.wait(700);
    await this.stompIn(pv);
    playSfx("roar");
    pv.talk(true);
    await clock.wait(500);
    rv.sprite.setVisible(true);
    await this.stompIn(rv);
    playSfx("roar");
    this.stage.shake(24, 700, 1);
    await this.fx.tween(dim, { fillAlpha: 0 }, 600);
    dim.destroy();
  }

  /** One more, another cat, or (once unlocked) all grown up. */
  private menu(progress: Progress, fresh: boolean): Promise<string> {
    this.hud.clearRight();
    const items = [
      { id: "again", line: script.ui.again },
      ...(grownUpUnlocked(progress) ? [{ id: "grownUp", line: script.ui.grownUp, fresh }] : []),
      { id: "otherCat", line: script.ui.otherCat },
    ];
    const menu = new Menu(this.ui, items);
    if (fresh) menu.select(1);
    return new Promise((resolve) => {
      const done = (id: string) => {
        playSfx("pick");
        this.keyHandler = undefined;
        menu.destroy();
        resolve(id);
      };
      menu.onPick = done;
      this.keyHandler = (k) => {
        if (k.code === "ArrowUp" || k.code === "KeyW") (menu.select(menu.selected - 1), playSfx("move"));
        else if (k.code === "ArrowDown" || k.code === "KeyS") (menu.select(menu.selected + 1), playSfx("move"));
        else if (k.code === "Enter" || k.code === "Space" || k.code === "NumpadEnter") done(menu.current());
      };
    });
  }

  // ── dev ──────────────────────────────────────────────────────────────────

  private async devBattle(setup: BattleSetup): Promise<void> {
    const pv = this.addView(setup.player.id, !!setup.player.rare, true, PLAYER_FEET);
    const rv = this.addView(setup.rival.id, !!setup.rival.rare, false, RIVAL_FEET);
    const giant = spirits[setup.player.id].stage === 3 || spirits[setup.rival.id].stage === 3;
    const winner = await this.director.battle(setup, pv, rv, giant);
    await this.director.message(winner === "player" ? script.rival.loses : script.rival.wins, undefined, 600);
    const next = await this.menu(startProgress("norangi"), false);
    if (next) this.restartWith({ dev: setup });
  }

  /** Dev: one move over and over, in every strength, both ways round. ?test=<fx>&slow=4 */
  private async feelTest(fxName: string): Promise<void> {
    const q = new URLSearchParams(location.search);
    const owner = Object.keys(spirits).find((id) => spirits[id].moves.some((m) => moves[m].fx === fxName)) ?? "norangi";
    const pid = q.get("p") ?? owner;
    const rid = q.get("r") ?? (spirits[pid].stage === 3 ? "haetae" : pid === "godeungeo" ? "norangi" : "godeungeo");
    const p = makeFighter(pid, 6, "player");
    const r = makeFighter(rid, 6, "rival");
    const pv = this.addView(pid, false, true, PLAYER_FEET);
    const rv = this.addView(rid, false, false, RIVAL_FEET);
    this.hud.setFighter("player", p.id, p.level, p.max, p.max);
    this.hud.setFighter("rival", r.id, r.level, r.max, r.max);
    this.hud.showPlate(true);
    const variants: Hit[] = [
      { damage: 6, frac: 0.2, crit: false, eff: 1 },
      { damage: 2, frac: 0.05, crit: false, eff: 0.6667 },
      { damage: 10, frac: 0.35, crit: false, eff: 1.5 },
      { damage: 12, frac: 0.4, crit: true, eff: 1 },
    ];
    await clock.wait(600);
    for (let i = 0; ; i++) {
      const hit = variants[(i + Number(q.get("v") ?? 0)) % variants.length];
      const playerTurn = Math.floor(i / variants.length) % 2 === 0;
      const [a, d, side, f] = playerTurn ? [pv, rv, "rival", r] as const : [rv, pv, "player", p] as const;
      const move = spirits[a.id].moves.find((m) => moves[m].fx === fxName) ?? spirits[a.id].moves[0];
      void this.hud.message(script.messages.use, { A: spirits[a.id].ko, M: moves[move].ko });
      await clock.wait(450);
      await playMove(fxName, {
        scene: this, stage: this.stage, fx: this.fx, a, d, hit: moves[move].power ? hit : undefined, giant: spirits[a.id].stage === 3,
        onImpact: () => {
          if (!moves[move].power) return;
          f.hp = Math.max(1, f.hp - Math.round(f.max * hit.frac));
          void this.hud.setHp(side, f.hp);
        },
      });
      await clock.wait(900);
      a.reset();
      d.reset();
      if (f.hp < f.max * 0.3) {
        f.hp = f.max;
        void this.hud.setHp(side, f.hp, 300);
      }
    }
  }

  update(_time: number, delta: number): void {
    clock.tick(delta);
    this.tweens.timeScale = clock.speed;
    this.time.timeScale = clock.speed;
    this.stage.update(delta);
  }
}
