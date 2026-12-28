import Phaser from "phaser";
import walkersJson from "../../public/assets/walkers/walkers.json";
import { playSfx } from "../audio/sfx";
import { FORCED_MUTE, sound } from "../audio/sound";
import { stopSpeaking } from "../audio/speech";
import { clock } from "../clock";
import { moves, script, spirits, type Line, type Trouble } from "../rules/content";
import { breathMax, fullBreath } from "../rules/engine";
import { loadSlot, writeSlot, type SaveData } from "../state/save";
import { choose, SayBox, vignette } from "../ui/forestUi";
import { showEnglish } from "../ui/lang";
import { notice } from "../ui/screens";
import { ForestMap, STEP, type Dir, type Exit, type Landmark } from "../world/forest";
import { PLACES, placeMap } from "../world/maps";
import { forestScript, places } from "../world/forestContent";
import { Rustling, THEO, type Spot } from "../world/rustle";
import { addCaught, allOut, capHp, healAll, knewAt, maxHp, movesAt, xpToNext } from "../rules/wild";
import { eraseSlot } from "../state/save";
import { forestDevOn, mountForestDev, type CatchMode } from "../ui/forestDev";
import { inkCover } from "../ui/inkWipe";
import { RustleView } from "./rustleView";
import { BookUi } from "../ui/book";
import { InnYard } from "./inn";
import { bestLevel, jeonghoTeam, readyForJeongho } from "../rules/shrine";
import cluesJson from "../../content/forest/clues.json";
import { chainAfter, planHunt, type Clues, type Hunt, type HuntSpot } from "../world/hunt";
import { wakingPatch } from "../world/rustle";
import { ChainBadge, ClueBox, ClueRecap } from "../ui/huntUi";
import { clueKey, logAnswer } from "../rules/answers";
import { GoalLine } from "../ui/goalUi";
import { HelpPanel, SaidPanel, SettingsPanel } from "../ui/help";
import { bindSettings } from "../ui/settings";
import { tip, TIPS } from "../ui/tips";
import { currentGoal, GOALS, type Goal } from "../rules/goals";
import { noticeHtml } from "../ui/screens";
import { bi } from "../ui/lang";
import type { WildEnd, WildStart } from "./WildScene";
import { Road } from "./road";
import { SCENES, StoryPlayer } from "./story";
import { addRiceBalls } from "../rules/people";
import { NightLight } from "./nightFx";
import { sleep, type Time } from "../rules/night";

type Item = { s: string; x: number; y: number; f?: number; tile?: [number, number]; tag?: string };
type WalkerSheet = { frameWidth: number; frameHeight: number; feet: { x: number; y: number }; poses: Record<string, number[]> };
type Pack = { width: number; height: number; tile: number; water?: { x: number; y: number; w: number; h: number; frames: number }; items: Item[] };
/** Each map's painted pack (public/assets/<id>/scene.json): what stands where. */
const PACKS = Object.fromEntries(Object.entries(import.meta.glob("../../public/assets/*/scene.json", { eager: true, import: "default" }) as Record<string, Pack>)
  .map(([path, pack]) => [path.split("/").at(-2)!, pack])) as Record<string, Pack>;
const WALKERS = walkersJson.walkers as Record<string, WalkerSheet>;
const T = 16;
const WALK_MS = 160;
const RUN_MS = 95;
const ZOOM = 3;
/** Things short enough never to hide you, so they never fade. */
const LOW = /^(grass|fern|bush|stones|stump|rock|platform|jars|ricechest|branches|broom|wall|fence|cabbage|sheaves|peppers|haystack|bell)/;
const KEY_DIR: Record<string, Dir> = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
const LOOK: Record<string, Landmark> = { R: "rock", B: "tree", U: "stump", O: "stones", "=": "bridge", w: "water", s: "water" };

export type ForestStart = { slot: number; fresh?: boolean };

/** Someone who walks the grid: a sprite, the tile it stands on, the way it faces, and a step in progress. */
export class Walker {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly sheet: WalkerSheet;
  dir: Dir = "down";
  tx: number;
  ty: number;
  private from = { x: 0, y: 0 };
  private to = { x: 0, y: 0 };
  private t = 1;
  private ms = WALK_MS;
  private jump = false;
  private stepCount = 0;
  sitting = false;

  constructor(scene: Phaser.Scene, readonly name: string, tx: number, ty: number) {
    this.sheet = WALKERS[name];
    this.tx = tx;
    this.ty = ty;
    this.sprite = scene.add.sprite(0, 0, `w-${name}`, 0).setOrigin(this.sheet.feet.x / this.sheet.frameWidth, (this.sheet.feet.y + 1) / this.sheet.frameHeight);
    this.place();
    this.pose();
  }

  get moving(): boolean {
    return this.t < 1;
  }

  /** Feet position in art pixels. */
  get feet(): { x: number; y: number } {
    return { x: this.sprite.x, y: this.sprite.y };
  }

  place(): void {
    this.sprite.setPosition(this.tx * T + T / 2, this.ty * T + T - 1);
    this.sprite.setDepth(this.sprite.y + 0.5);
  }

  face(dir: Dir): void {
    this.dir = dir;
    this.sitting = false;
    this.pose();
  }

  start(x: number, y: number, ms: number, jump: boolean): void {
    this.from = { x: this.tx, y: this.ty };
    this.to = { x, y };
    if (x !== this.tx || y !== this.ty) {
      const dx = x - this.tx, dy = y - this.ty;
      this.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    }
    this.tx = x;
    this.ty = y;
    this.t = 0;
    this.ms = jump ? ms * 2.2 : ms;
    this.jump = jump;
    this.sitting = false;
    this.stepCount++;
  }

  /** Advances the step; true when it has just finished. */
  update(dt: number): boolean {
    if (this.t >= 1) return false;
    this.t = Math.min(1, this.t + dt / this.ms);
    const x = (this.from.x + (this.to.x - this.from.x) * this.t) * T + T / 2;
    let y = (this.from.y + (this.to.y - this.from.y) * this.t) * T + T - 1;
    const lift = this.jump ? Math.sin(Math.PI * this.t) * 9 : 0;
    this.sprite.setPosition(Math.round(x), Math.round(y - lift));
    y = Math.max(this.from.y, this.to.y) * T + T - 1;
    this.sprite.setDepth(Math.round((this.from.y + (this.to.y - this.from.y) * this.t) * T + T - 1) + 0.5);
    this.pose(this.t < 0.5 ? 1 + (this.stepCount % 2) : 0);
    return this.t >= 1;
  }

  /** 0 = standing, 1 and 2 = the two steps. */
  pose(step = 0): void {
    const p = this.sheet.poses;
    if (this.sitting && p.sit) {
      this.sprite.setFrame(p.sit[0]).setFlipX(false);
      return;
    }
    const d = this.dir === "left" || this.dir === "right" ? "side" : this.dir;
    const frames = p[d] ?? p.idle;
    this.sprite.setFrame(frames[Math.min(step, frames.length - 1)]).setFlipX(this.dir === "left");
  }
}

export class ForestScene extends Phaser.Scene {
  private map: ForestMap = placeMap("forest");
  /** Which map this is (save.place), and its pack. Only the forest has grass, the inn, the road and 정호. */
  private place = "forest";
  private pack!: Pack;
  private get forest(): boolean {
    return this.place === "forest";
  }
  private save!: SaveData;
  private slot = 0;
  private ui!: HTMLElement;
  private say!: SayBox;
  private you!: Walker;
  private kitten!: Walker;
  private jeongho?: Walker;
  private items: { it: Item; img: Phaser.GameObjects.Image }[] = [];
  private tall: { img: Phaser.GameObjects.Image; faded: boolean }[] = [];
  private swaying: { it: Item; img: Phaser.GameObjects.Image }[] = [];
  private grass = new Map<string, Phaser.GameObjects.Image[]>();
  private parted: Phaser.GameObjects.Image[] = [];
  private water?: Phaser.GameObjects.Sprite;
  private glow?: Phaser.GameObjects.Image;
  private lampAt?: { x: number; y: number };
  private night!: NightLight;
  private held: Dir[] = [];
  private buffered?: Dir;
  private run = false;
  private busy = false;
  private lastJump = false;
  private idleMs = 0;
  private sinceSave = 0;
  private moved = false;
  private swayClock = 0;
  private rustling!: Rustling;
  private rview!: RustleView;
  private openPanel?: { key(code: string): void };
  /** The panel that has the keys (team, jars, book). While one is open, the hunt's clue box steps aside. */
  private get overlay(): { key(code: string): void } | undefined {
    return this.openPanel;
  }
  private set overlay(o: { key(code: string): void } | undefined) {
    this.openPanel = o;
    this.ui?.classList.toggle("panel-open", !!o);
  }
  private inn?: InnYard;
  private road!: Road;
  private talkEnded = 0;
  private hunt?: { plan: Hunt; shown: HuntSpot[]; box: ClueBox };
  private lastClue: { who?: string; where?: string } = {};
  private chainBadge!: ChainBadge;
  private goalLine!: GoalLine;
  private goalClock = 0;
  /** A story scene's goal line, while it says one (plan 04). */
  private storyGoal?: Line;
  private story!: StoryPlayer;
  /** A story scene's fight is on: called with true if you won. */
  private sceneFight?: (won: boolean) => void;
  /** Where the kitten walks next: the tiles you left, or the way to the goal and back. */
  private catQueue: { x: number; y: number; jump: boolean; ms: number }[] = [];
  /** The tiles the kitten walked while showing you the way, starting where it stood. */
  private catTrail: { x: number; y: number }[] = [];
  /** How long you've stood still, for the kitten to show the way (six seconds), and whether it has. */
  private stillMs = 0;
  private catLed = false;
  private dev?: { panel?: HTMLElement; open: boolean; catchMode: CatchMode; overlay?: Phaser.GameObjects.Graphics; labels: Phaser.GameObjects.Text[]; shown: string };

  constructor() {
    super("forest");
  }

  preload(): void {
    for (const id of PLACES) {
      const pack = PACKS[id];
      if (!pack) continue;
      this.load.image(`${id}-ground`, `assets/${id}/ground.png`);
      if (pack.water) this.load.spritesheet(`${id}-water`, `assets/${id}/water.png`, { frameWidth: pack.water.w, frameHeight: pack.water.h });
      this.load.atlas(id, `assets/${id}/atlas.png`, `assets/${id}/atlas.json`);
    }
    for (const [name, s] of Object.entries(WALKERS)) this.load.spritesheet(`w-${name}`, `assets/walkers/${name}.png`, { frameWidth: s.frameWidth, frameHeight: s.frameHeight });
  }

  create(data: ForestStart): void {
    this.slot = data.slot;
    const saved = loadSlot(this.slot);
    if (!saved) {
      this.scene.start("title");
      return;
    }
    this.save = saved;
    // Everyone worn out away from the forest can't happen in play; if it does, you wake at the inn as ever.
    if (!PACKS[this.save.place] || !PLACES.includes(this.save.place) || (allOut(this.save.team) && this.save.place !== "forest")) {
      this.save.place = "forest";
      const p = placeMap("forest").find("P")!;
      this.save.at = { x: p.x, y: p.y + 2, dir: "up" };
    }
    this.place = this.save.place;
    this.map = placeMap(this.place);
    this.pack = PACKS[this.place];
    capHp(this.save.team);
    capHp(this.save.jars);
    bindSettings(this.save.settings);
    // The scene restarts for each map (leave()): nothing of the last map's may carry over.
    this.busy = false;
    this.buffered = undefined;
    this.hunt = undefined;
    this.catQueue = [];
    this.catTrail = [];
    this.stillMs = 0;
    this.catLed = false;
    this.sceneFight = undefined;
    this.openPanel = undefined;
    this.parted = [];
    this.glow = undefined;
    this.lampAt = undefined;
    this.lastJump = false;
    this.held = [];
    this.items = [];
    this.tall = [];
    this.swaying = [];
    this.grass = new Map();
    this.ui = document.getElementById("ui")!;
    this.ui.replaceChildren();
    vignette(this.ui);
    this.rustling = this.freshRustling();
    this.rview = new RustleView(this, (x, y) => this.grass.get(`${x},${y}`) ?? [], () => this.you.feet, ZOOM);
    this.rview.mount(this.ui);
    this.chainBadge = new ChainBadge(this.ui);
    this.chainBadge.set(this.save.chain);
    this.goalLine = new GoalLine(this.ui);
    this.goalLine.set(this.goalNow());
    this.say = new SayBox(this.ui);
    this.mountDev();

    this.add.image(0, 0, `${this.place}-ground`).setOrigin(0).setDepth(0);
    const w = this.pack.water;
    this.water = w ? this.add.sprite(w.x, w.y, `${this.place}-water`, 0).setOrigin(0).setDepth(1) : undefined;
    for (const it of this.pack.items) {
      if (it.tag === "branches" && this.save.flags.shortcut) continue;
      if (it.tag === "broom" && this.save.flags.broom) continue;
      if (it.tag === "trunk" && this.save.flags.clearing) continue;
      const img = this.add.image(it.x, it.y, this.place, `${it.s}/0`);
      const fr = img.frame;
      img.setOrigin(Math.round(fr.width / 2) / fr.width, 1).setDepth(it.y);
      const entry = { it, img };
      this.items.push(entry);
      if (it.f) this.swaying.push(entry);
      if (it.tile) {
        const key = `${it.tile[0]},${it.tile[1]}`;
        this.grass.set(key, [...(this.grass.get(key) ?? []), img]);
      } else if (!LOW.test(it.s)) this.tall.push({ img, faded: false });
      if (it.s === "inn") this.innLamp(it);
    }
    this.innCats();
    this.night = new NightLight(this, {
      water: this.water,
      lamp: this.lampAt,
      inn: this.items.find((e) => e.it.s === "inn")?.img,
      spots: this.map.patches.flatMap((p) => p.tiles.map((k) => {
        const [x, y] = k.split(",").map(Number);
        return { x, y };
      })),
    });
    this.setTime();

    const { x, y, dir } = this.save.at;
    this.you = new Walker(this, "you", x, y);
    this.you.face(dir);
    const behind = this.behind(x, y, dir);
    this.kitten = new Walker(this, this.save.kitten, behind.x, behind.y);
    this.kitten.face(dir);
    const j = this.map.find("j");
    this.jeongho = this.forest && j ? new Walker(this, "jeongho", j.x, j.y) : undefined;
    this.jeongho?.face("down");
    this.story = new StoryPlayer({
      ui: this.ui,
      save: this.save,
      map: this.map,
      walkMs: WALK_MS,
      runMs: RUN_MS,
      you: this.you,
      cat: this.kitten,
      walker: (name, x, y) => new Walker(this, name, x, y),
      sheetImage: (name) => (this.textures.exists(`w-${name}`) ? (this.textures.get(`w-${name}`).getSourceImage() as CanvasImageSource) : undefined),
      talk: (line, who, voice, vars, portrait) => this.talk(line, who, voice, vars, portrait),
      setBusy: (on) => {
        this.busy = on;
        this.held = [];
        this.buffered = undefined;
      },
      light: (mode, fadeMs) => this.night.setMode(mode, fadeMs),
      restoreLight: () => this.setTime(),
      goal: (line) => {
        this.storyGoal = line ?? undefined;
        this.goalLine.set(this.goalNow());
      },
      shake: (amp) => this.cameras.main.shake(260, amp * 0.003),
      fight: (_who, team, shouts, name, voice) => new Promise<boolean>((resolve) => {
        this.sceneFight = resolve;
        const foes = team.map(([id, level]) => ({ id, level }));
        void this.intoMatch({ who: { ...foes[0], rare: false }, jeongho: { team: foes, again: false, scene: { name, voice, shouts } } });
      }),
      store: () => this.store(),
    });
    this.road = new Road({
      ui: this.ui,
      save: this.save,
      map: this.map,
      walkMs: WALK_MS,
      walker: (name, x, y) => new Walker(this, name, x, y),
      you: () => this.you,
      talk: (line, who, voice, vars) => this.talk(line, who, voice, vars),
      setBusy: (on) => {
        this.busy = on;
        this.held = [];
        this.buffered = undefined;
      },
      store: () => this.store(),
      fight: (start) => this.intoMatch(start),
      clearTrunk: () => this.clearTrunk(),
      setRumour: (patch) => (this.rustling.rumour = patch),
    });

    const cam = this.cameras.main;
    // A room smaller than the screen sits in the middle of it, with the dark round it.
    const vw = this.scale.width / ZOOM, vh = this.scale.height / ZOOM;
    const bx = Math.min(0, (this.pack.width - vw) / 2), by = Math.min(0, (this.pack.height - vh) / 2);
    cam.setZoom(ZOOM).setBounds(bx, by, Math.max(this.pack.width, vw), Math.max(this.pack.height, vh)).setRoundPixels(true);
    cam.setBackgroundColor(bx < 0 || by < 0 ? 0x08080c : 0x000000);
    cam.startFollow(this.you.sprite, true, 1, 1, 0, 8);
    cam.fadeIn(500, 14, 17, 25);

    const down = (e: KeyboardEvent) => this.keyDown(e);
    const up = (e: KeyboardEvent) => this.keyUp(e);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", this.releaseAll);
    const wake = (_sys: unknown, d: { end: WildEnd }) => void this.back(d.end);
    this.events.on(Phaser.Scenes.Events.WAKE, wake);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.WAKE, wake);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", this.releaseAll);
      this.say.destroy();
    });
    if (data.fresh) void this.arrive().then(() => tip(this.save, "forest"));
    // Closed in the moment between a lost fight and waking up: wake up now.
    else if (allOut(this.save.team)) void this.wakeAtInn();
    else void clock.wait(1200).then(() => tip(this.save, "forest"));
    if (import.meta.env.DEV) (window as unknown as { forest: ForestScene }).forest = this;
  }

  // ── the inn ───────────────────────────────────────────────────────────────

  /** The lantern on the inn's porch, the warmest thing on the map: a paper lamp and a soft glow that breathes. */
  private innLamp(inn: Item): void {
    const lx = inn.x + 50, ly = inn.y - 40;
    if (!this.textures.exists("lamp-glow")) {
      const c = this.textures.createCanvas("lamp-glow", 96, 96)!;
      const g = c.getContext();
      const grad = g.createRadialGradient(48, 48, 2, 48, 48, 48);
      grad.addColorStop(0, "rgba(255,200,110,0.55)");
      grad.addColorStop(0.35, "rgba(255,150,60,0.22)");
      grad.addColorStop(1, "rgba(255,120,40,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 96, 96);
      c.refresh();
      const lamp = this.textures.createCanvas("lamp", 7, 10)!;
      const l = lamp.getContext();
      l.fillStyle = "#3a2418"; l.fillRect(3, 0, 1, 2);
      l.fillStyle = "#6a2414"; l.fillRect(1, 2, 5, 7);
      l.fillStyle = "#f89030"; l.fillRect(2, 2, 3, 7);
      l.fillStyle = "#ffe0a0"; l.fillRect(3, 3, 1, 5);
      l.fillStyle = "#3a2418"; l.fillRect(1, 9, 5, 1);
      lamp.refresh();
    }
    this.add.image(lx, ly, "lamp").setOrigin(0.5, 0).setDepth(inn.y + 1);
    this.glow = this.add.image(lx, ly + 5, "lamp-glow").setBlendMode(Phaser.BlendModes.ADD).setDepth(5000);
    this.lampAt = { x: lx, y: ly + 5 };
  }

  /** 에일로이 on her platform, 티오 behind the rice chest, the jars. */
  private innCats(): void {
    const plat = this.items.find((e) => e.it.s === "platform")?.it;
    const chest = this.items.find((e) => e.it.s === "ricechest")?.it;
    this.inn = new InnYard({
      scene: this,
      ui: this.ui,
      save: this.save,
      you: () => ({ tx: this.you.tx, ty: this.you.ty, dir: this.you.dir, moving: this.you.moving }),
      talk: (line, who, voice, vars) => this.talk(line, who, voice, vars),
      store: () => this.store(),
      setBusy: (on) => {
        this.busy = on;
        this.held = [];
      },
      setOverlay: (o) => (this.overlay = o),
      sleep: (until) => this.sleepAtInn(until),
    }, plat, chest);
  }

  // ── keys ─────────────────────────────────────────────────────────────────

  private releaseAll = () => {
    this.held = [];
    this.run = false;
  };

  private keyDown(e: KeyboardEvent): void {
    const target = e.target as HTMLElement | null;
    if (target && ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(target.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") this.run = true;
    if (this.overlay) {
      if (!e.repeat) this.overlay.key(e.code);
      return;
    }
    if (this.say.open) {
      if (e.repeat) return;
      if (e.code === "Escape" && this.story?.canSkip()) this.story.skip();
      if (["Enter", "Space", "KeyE", "NumpadEnter", "Escape"].includes(e.code) && (e.code !== "Escape" || this.story?.skipping)) this.say.next();
      else if (e.code === "KeyR") this.say.hearAgain();
      else if (e.code === "KeyH") this.say.reveal();
      return;
    }
    const dir = KEY_DIR[e.code];
    if (dir) {
      if (!this.held.includes(dir)) this.held.push(dir);
      if (!e.repeat) this.buffered = dir; // a tap always takes one step, even if the key is up before the next frame
      return;
    }
    if (e.repeat) return;
    if (e.code === "Backquote" && this.dev?.panel) {
      this.dev.open = !this.dev.open;
      this.dev.panel.hidden = !this.dev.open;
      return;
    }
    if (e.code !== "KeyR") this.hunt?.box.other();
    switch (e.code) {
      case "KeyT": {
        const on = showEnglish();
        notice(this.ui, on ? "English shown" : "English hidden", 1200);
        return;
      }
      case "KeyM":
        if (FORCED_MUTE) return notice(this.ui, "Muted by ?mute in the address", 1500);
        sound.setMuted(!sound.isMuted());
        if (sound.isMuted()) stopSpeaking();
        notice(this.ui, sound.isMuted() ? "Sound off" : "Sound on", 1200);
        return;
      case "KeyE":
      case "Enter":
      case "NumpadEnter":
        // A beat after a conversation ends, so the Enter that closed it doesn't start it again.
        if (!this.busy && !this.you.moving && performance.now() - this.talkEnded > 350) void this.look();
        return;
      case "Escape":
        if (!this.busy) void this.pauseMenu();
        return;
      case "KeyB":
        if (!this.busy && !this.you.moving) {
          this.busy = true;
          this.held = [];
          playSfx("pick");
          this.overlay = new BookUi(this.ui, this.save, () => {
            this.overlay = undefined;
            this.busy = false;
          });
        }
        return;
      case "KeyF":
        if (!this.busy) this.toggleHunt();
        return;
      case "KeyR":
        this.hunt?.box.again();
        return;
      case "KeyH":
        this.hunt?.box.reveal();
        return;
      case "KeyC":
        if (!this.busy && !this.you.moving) {
          this.held = [];
          playSfx("pick");
          this.inn?.openTeam();
        }
        return;
    }
  }

  private keyUp(e: KeyboardEvent): void {
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") this.run = false;
    const dir = KEY_DIR[e.code];
    if (dir) this.held = this.held.filter((d) => d !== dir);
  }

  // ── walking ──────────────────────────────────────────────────────────────

  update(_time: number, delta: number): void {
    clock.tick(delta);
    if (!this.you) return;
    const done = this.you.update(delta);
    this.kitten.update(delta);
    this.jeongho?.update(delta);
    this.road.update(delta);
    this.story.update(delta);
    this.night.update(delta, this.you.feet);
    this.devLabels();
    if (done) this.arrived();
    if (!this.you.moving && !this.busy && !this.say.open) this.tryStep();
    this.catStep();
    this.showTheWay(delta);
    this.goalClock += delta;
    if (this.goalClock > 400) {
      this.goalClock = 0;
      this.goalLine.set(this.goalNow());
    }
    if (!this.you.moving && !this.kitten.moving && !this.catQueue.length) {
      this.idleMs += delta;
      // Something rustling nearby: the kitten stands and turns its ears that way. Otherwise it sits.
      const spot = this.rview.nearest();
      const near = spot && Math.abs(spot.x - this.kitten.tx) + Math.abs(spot.y - this.kitten.ty) <= 9;
      if (near) {
        const dir = toward(this.kitten.tx, this.kitten.ty, spot.x, spot.y);
        if (this.kitten.sitting || this.kitten.dir !== dir) this.kitten.face(dir);
      } else if (this.idleMs > 450 && !this.kitten.sitting) {
        this.kitten.sitting = true;
        this.kitten.pose();
      }
    }
    this.sinceSave += delta;
    if (this.moved && this.sinceSave > 8000 && !this.you.moving) this.store();
    this.animate(delta);
    this.rview.update(delta, this.cameras.main, this.busy);
    this.inn?.update(delta);
  }

  private tryStep(): void {
    const dir = this.held[this.held.length - 1] ?? this.buffered;
    this.buffered = undefined;
    if (!dir) return;
    let next = this.map.step(this.you.tx, this.you.ty, dir, this.save.flags);
    // 정호 stands his ground, and so do the people on the road.
    if (next && this.jeongho && next.x === this.jeongho.tx && next.y === this.jeongho.ty) next = null;
    if (next && this.road.blocks(next.x, next.y)) next = null;
    if (!next) {
      if (this.you.dir !== dir) this.you.face(dir);
      return;
    }
    const ms = this.run ? RUN_MS : WALK_MS;
    const from = { x: this.you.tx, y: this.you.ty };
    this.you.start(next.x, next.y, ms, next.jump);
    // The kitten takes the tile you have just left, jumping where you jumped. If it was showing you the way, it
    // trots back along its trail first.
    if (this.catTrail.length) {
      const back = this.catTrail.slice(0, -1).reverse();
      this.catQueue = back.map((t) => ({ ...t, jump: false, ms: RUN_MS * 0.7 }));
      this.catTrail = [];
    }
    this.catQueue.push({ x: from.x, y: from.y, jump: this.lastJump, ms: ms * (next.jump ? 2.2 : 1) / (this.lastJump ? 2.2 : 1) });
    this.lastJump = next.jump;
    this.idleMs = 0;
    this.stillMs = 0;
    this.catLed = false;
    this.moved = true;
    if (next.jump) playSfx("hop");
    this.unpart();
  }

  /** The kitten's next step, if it has one waiting. */
  private catStep(): void {
    if (this.kitten.moving || !this.catQueue.length) return;
    const n = this.catQueue.shift()!;
    // Behind by more than a step: hurry.
    this.kitten.start(n.x, n.y, this.catQueue.length ? Math.min(n.ms, RUN_MS * 0.7) : n.ms, n.jump);
    if (!this.catQueue.length && this.catTrail.length) {
      // Its last step showing the way: then it looks back at you and sits.
      const k = this.kitten;
      void clock.wait(n.ms + 60).then(() => {
        if (!this.catTrail.length || k.moving) return;
        k.face(toward(k.tx, k.ty, this.you.tx, this.you.ty));
        this.idleMs = -500;
      });
    }
  }

  /** Stand still for six seconds and your cat walks two steps towards the goal, looks back at you and sits. */
  private showTheWay(dt: number): void {
    const calm = !this.you.moving && !this.kitten.moving && !this.busy && !this.say.open && !this.overlay && !this.hunt && !this.catQueue.length;
    if (!calm) {
      if (this.you.moving || this.busy) this.stillMs = 0;
      return;
    }
    this.stillMs += dt;
    if (this.catLed || this.stillMs < 6000 || !this.forest) return;
    this.catLed = true;
    const to = this.map.point(currentGoal(this.save)?.at);
    if (!to) return;
    const him = [...(this.jeongho ? [{ x: this.jeongho.tx, y: this.jeongho.ty }] : []), ...this.road.blocked];
    // Your way there; the kitten goes to the tile two steps along it, around you.
    const yours = this.map.path({ x: this.you.tx, y: this.you.ty }, to, this.save.flags, him);
    // Nowhere to go, or you're practically there already.
    if (!yours || yours.length < 4 || yours.slice(0, 2).some((s) => s.jump)) return;
    const way = this.map.path({ x: this.kitten.tx, y: this.kitten.ty }, yours[1], this.save.flags, [{ x: this.you.tx, y: this.you.ty }, ...him], 0);
    if (!way || !way.length || way.length > 5 || way.some((s) => s.jump)) return;
    this.catTrail = [{ x: this.kitten.tx, y: this.kitten.ty }, ...way.map(({ x, y }) => ({ x, y }))];
    this.catQueue = way.map((s) => ({ ...s, ms: WALK_MS * 1.4 }));
  }

  private arrived(): void {
    this.save.at = { x: this.you.tx, y: this.you.ty, dir: this.you.dir };
    if (this.lastJump) playSfx("drop");
    const exit = this.map.exitAt(this.you.tx, this.you.ty);
    if (exit) return void this.leave(exit);
    if (this.map.isGrass(this.you.tx, this.you.ty)) this.part(this.you.tx, this.you.ty);
    if (this.hunt) {
      const hs = this.hunt.shown.find((s) => s.x === this.you.tx && s.y === this.you.ty);
      if (hs) return void this.huntStep(hs);
      // Walked well away: the hunt is quietly over, nothing lost.
      if (this.hunt.shown.every((s) => Math.max(Math.abs(s.x - this.you.tx), Math.abs(s.y - this.you.ty)) > 16)) this.endHunt();
    }
    const spot = this.rustling.at(this.you.tx, this.you.ty);
    if (spot && spot.who.id === THEO) return void this.theoInGrass(spot);
    if (spot) return void this.intoFight(spot);
    const caller = this.hunt ? undefined : this.road.spotted();
    if (caller) return void this.road.callOut(caller);
    const fresh = this.rustling.step(this.you.tx, this.you.ty, this.save.chain, Math.random);
    this.rview.keep(this.rustling.spots);
    if (fresh.length && this.save.time === "night" && !this.save.flags.night) {
      // Your first rustle at night: the night goal is done, and you notice who isn't about.
      this.save.flags.night = true;
      this.store();
      void clock.wait(300).then(() => this.talk(forestScript.night.asleep));
    }
    if (fresh.length) {
      this.rview.add(fresh);
      tip(this.save, "rustle");
      // Ears up: a little hop toward the sound.
      const s = fresh[0];
      this.kitten.face(toward(this.kitten.tx, this.kitten.ty, s.x, s.y));
      this.tweens.add({ targets: this.kitten.sprite, y: this.kitten.sprite.y - 2, duration: 70, yoyo: true });
    }
  }

  // ── the sound hunt ───────────────────────────────────────────────────────

  /** F by tall grass: three spots rustle alike and a clue says where the one you want is. F again: stop. */
  private toggleHunt(): void {
    if (this.hunt) {
      playSfx("back");
      return this.endHunt();
    }
    if (!this.save.flags.hunt) return;
    const patch = wakingPatch(this.map, this.you.tx, this.you.ty);
    if (!patch) return void playSfx("back");
    const plan = planHunt(patch, [this.you.tx, this.you.ty], this.save.chain, cluesJson as unknown as Clues, Math.random, this.lastClue, this.save.time);
    if (!plan) return void playSfx("back");
    if (this.rustling.force) {
      plan.target.who = this.rustling.force;
      this.rustling.force = undefined;
    }
    this.rustling.hush(patch.id);
    const shown = plan.spots.map((s) => ({ ...s, alike: true }));
    this.rview.keep(this.rustling.spots);
    this.rview.add(shown);
    this.lastClue = { who: plan.clue.who?.ko, where: plan.clue.where.ko };
    playSfx("whistle");
    this.hunt = { plan, shown, box: new ClueBox(this.ui, plan) };
    if (plan.spots.some((s) => s.who.rare)) tip(this.save, "bell");
    // The kitten's ears go up.
    this.tweens.add({ targets: this.kitten.sprite, y: this.kitten.sprite.y - 2, duration: 70, yoyo: true });
  }

  private endHunt(): void {
    if (!this.hunt) return;
    this.hunt.box.destroy();
    this.rustling.release(this.hunt.plan.target.patch);
    this.hunt = undefined;
    this.rview.keep(this.rustling.spots);
  }

  /**
   * Stepped on one of the three: the chain moves, a word says how it went, and the clue comes back with the words that
   * decided it lit. Right: a second, then the fight. Wrong: it waits for a key, so you can see what you missed.
   */
  private async huntStep(spot: HuntSpot): Promise<void> {
    const plan = this.hunt!.plan;
    const before = this.save.chain;
    this.save.chain = chainAfter(before, spot);
    this.save.flags.hunted = true;
    // The answer log: each clue line, right or wrong, and whether English was showing.
    const en = document.body.classList.contains("show-en");
    for (const l of [plan.clue.who, plan.clue.where]) if (l) logAnswer(this.save.answers, clueKey(l.ko === "TODO" ? l.en : l.ko), spot.target ? "right" : spot.who.rare ? "heard" : "wrong", en);
    if (this.save.chain >= 2) tip(this.save, "chain2");
    this.endHunt();
    const H = forestScript.hunt as unknown as Record<string, Line>;
    if (spot.target) {
      playSfx("readRight");
      noticeHtml(this.ui, bi(this.save.chain >= 10 && before < 10 ? H.chainFull : H.found), 1600, true);
    } else if (!spot.who.rare) noticeHtml(this.ui, bi(H.notThis), 1600, true);
    this.chainBadge.set(this.save.chain);
    this.busy = true;
    this.held = [];
    const recap = new ClueRecap(this.ui, plan, spot.target || spot.who.rare);
    if (spot.target || spot.who.rare) await clock.wait(1100);
    else {
      await clock.wait(500);
      await new Promise<void>((resolve) => {
        const panel = {
          key: (code: string) => {
            if (!["Enter", "NumpadEnter", "Space", "KeyE", "Escape"].includes(code)) return;
            this.openPanel = undefined;
            resolve();
          },
        };
        // Takes the keys without hiding anything (the plain field, not the overlay setter).
        this.openPanel = panel;
      });
    }
    recap.destroy();
    void this.intoFight({ x: spot.x, y: spot.y, who: spot.who, patch: spot.patch });
  }

  // ── into a fight and back ────────────────────────────────────────────────

  /** The grass bursts open, a stroke of ink wipes the screen, and the fight begins. Under a second. */
  private async intoFight(spot: Spot): Promise<void> {
    this.busy = true;
    this.held = [];
    this.buffered = undefined;
    this.rustling.fought(spot);
    this.rview.burst(spot);
    this.rview.keep(this.rustling.spots);
    await clock.wait(140);
    playSfx("brush");
    await inkCover(260);
    this.unpart();
    const data: WildStart = { slot: this.slot, save: this.save, who: spot.who };
    this.scene.launch("wild", data);
    this.scene.sleep();
  }

  /** Back from a fight: rebuild the words on screen, and wake at the inn if everyone was worn out. */
  private async back(end: WildEnd): Promise<void> {
    this.ui.replaceChildren();
    vignette(this.ui);
    this.rview.mount(this.ui);
    this.chainBadge = new ChainBadge(this.ui);
    this.chainBadge.set(this.save.chain);
    this.goalLine = new GoalLine(this.ui);
    this.goalLine.set(this.goalNow());
    this.say = new SayBox(this.ui);
    this.mountDev();
    this.held = [];
    this.cameras.main.fadeIn(300, 14, 17, 25);
    if (end === "caught" && !this.save.flags.hunt) {
      this.save.flags.hunt = true;
      this.store();
      await clock.wait(400);
      playSfx("learn");
      await this.talk(forestScript.hunt.unlocked);
      tip(this.save, "huntUnlocked");
    }
    if (this.sceneFight) {
      // A story scene's fight: the scene goes on, on its win or lose branch. Nobody is left worn out.
      const resolve = this.sceneFight;
      this.sceneFight = undefined;
      if (end !== "beat") healAll(this.save.team);
      this.store();
      resolve(end === "beat");
      return;
    }
    if (this.road.pending) await this.road.after(end === "beat");
    else if (end === "beat" && !this.save.flags.shortcut) await this.openShortcut();
    if (end === "out" || end === "lost") await this.wakeAtInn();
    tip(this.save, "saved");
    if (this.save.team.length >= 2) tip(this.save, "team2");
    this.busy = false;
  }

  /** Everyone worn out: you wake at the inn, healed, with nothing lost. */
  private async wakeAtInn(): Promise<void> {
    this.busy = true;
    healAll(this.save.team);
    this.standAtInn();
    this.rustling = this.freshRustling();
    this.road.home();
    this.rview.keep([]);
    this.store();
    await clock.wait(400);
    for (const line of forestScript.aloy.wake as Line[]) await this.talk(line, forestScript.aloy.name as Line, "aloy");
    this.busy = false;
  }

  /** The goal line: a story scene's, while it says one; else the first goal not done. */
  private goalNow(): Goal | undefined {
    return this.storyGoal ? { id: "story", done: "story", line: this.storyGoal } : currentGoal(this.save);
  }

  /** Dev and drivers: play a story scene here. */
  playScene(id: string): Promise<void> {
    return this.story.play(id);
  }

  /** Evening or night: the light and who's about follow `save.time`. */
  private setTime(): void {
    this.night.set(this.save.time === "night");
    this.rustling.time = this.save.time;
  }

  /** Nothing rustling yet; knows the time of day and the rumour. */
  private freshRustling(): Rustling {
    const r = new Rustling(this.map);
    r.time = this.save.time;
    r.rumour = this.save.rumour.patch;
    return r;
  }

  /** Standing in front of 에일로이's platform, your cat behind you. */
  private standAtInn(): void {
    const p = this.map.find("P")!;
    this.you.tx = p.x;
    this.you.ty = p.y + 2;
    this.you.place();
    this.you.face("up");
    const k = this.behind(this.you.tx, this.you.ty, "up");
    this.kitten.tx = k.x;
    this.kitten.ty = k.y;
    this.kitten.place();
    this.catQueue = [];
    this.catTrail = [];
  }

  /** A bed at the inn: the screen goes dark, you sleep until evening or night, and wake in front of 에일로이. */
  private async sleepAtInn(until: Time): Promise<void> {
    this.busy = true;
    this.held = [];
    const cam = this.cameras.main;
    cam.fadeOut(900, 0, 0, 0);
    await clock.wait(1000);
    sleep(this.save, until);
    this.standAtInn();
    this.rustling = this.freshRustling();
    this.rview.keep([]);
    this.road.home();
    this.setTime();
    this.store();
    this.goalLine.set(this.goalNow());
    await clock.wait(600);
    cam.fadeIn(1200, 0, 0, 0);
    await clock.wait(1000);
    const aloy = forestScript.aloy.name as Line;
    if (until === "night") {
      await this.talk(forestScript.aloy.wakeNight as Line, aloy, "aloy");
      await this.talk(forestScript.night.falls);
      tip(this.save, "night");
    } else await this.talk(forestScript.night.evening);
    this.busy = false;
  }

  /** The tile behind you, for the kitten to stand on. */
  private behind(x: number, y: number, dir: Dir): { x: number; y: number } {
    const { dx, dy } = STEP[dir];
    for (const [bx, by] of [[x - dx, y - dy], [x, y + 1], [x, y - 1], [x - 1, y], [x + 1, y]]) {
      if (this.map.walkable(this.map.at(bx, by), this.save.flags)) return { x: bx, y: by };
    }
    return { x, y };
  }

  /** Tall grass leans out of your way. */
  private part(tx: number, ty: number): void {
    const px = this.you.feet.x;
    for (const img of this.grass.get(`${tx},${ty}`) ?? []) {
      const side = img.x < px ? -1 : 1;
      img.setData("home", img.getData("home") ?? img.x);
      img.x = (img.getData("home") as number) + side * 2;
      this.parted.push(img);
    }
  }

  private unpart(): void {
    for (const img of this.parted) img.x = img.getData("home") as number;
    this.parted = [];
  }

  /** Wind in the trees and grass, moving water, the lamp breathing, and trees going see-through when you're behind. */
  private animate(dt: number): void {
    this.swayClock += dt;
    const now = this.swayClock;
    if (this.water && this.pack.water) this.water.setFrame(Math.floor(now / 260) % this.pack.water.frames);
    if (this.glow) this.glow.setAlpha(0.85 + 0.15 * Math.sin(now / 420) + 0.05 * Math.sin(now / 97));
    const cam = this.cameras.main;
    const view = cam.worldView;
    if (Math.floor(now / 140) !== Math.floor((now - dt) / 140)) {
      for (const { it, img } of this.swaying) {
        if (it.x < view.x - 64 || it.x > view.right + 64 || it.y < view.y - 16 || it.y > view.bottom + 140) continue;
        const k = Math.floor(now / 700 + it.x * 0.011 + it.y * 0.004) % (it.f ?? 1);
        img.setFrame(`${it.s}/${k}`);
      }
    }
    const f = this.you.feet;
    for (const t of this.tall) {
      const b = t.img;
      if (b.x < view.x - 80 || b.x > view.right + 80) continue;
      const hide = b.depth > this.you.sprite.depth && Math.abs(b.x - f.x) < b.displayWidth * 0.42 && f.y < b.y && f.y > b.y - b.displayHeight + 6;
      if (hide !== t.faded) {
        t.faded = hide;
        this.tweens.add({ targets: b, alpha: hide ? 0.45 : 1, duration: 180 });
      }
    }
  }

  // ── looking at things ────────────────────────────────────────────────────

  private async look(): Promise<void> {
    const { dx, dy } = STEP[this.you.dir];
    const x = this.you.tx + dx, y = this.you.ty + dy;
    const c = this.map.at(x, y);
    if (this.jeongho && this.jeongho.tx === x && this.jeongho.ty === y) return this.meetJeongho();
    if (await this.road.look(x, y)) return;
    if (LOOK[c] && (this.forest || c === "R" || c === "B")) return this.talk(places[LOOK[c]].look);
    if (!this.forest) return;
    if (c === "k") return this.talk(forestScript.clearing.trunk);
    if (c === "S") {
      await this.talk(forestScript.map.shrineLocked);
      if (this.jeongho) await this.talk(forestScript.jeongho.door, script.rival.name, "jeongho");
      return;
    }
    if (c === "x") return this.talk(forestScript.map.shortcutClosed);
    if (c === "P" || c === "a") return this.inn?.talkToAloy();
    if (c === "J") return this.inn?.openJars();
    if (c === "C" || c === "t") return this.inn?.lookAtTheo();
    if (c === "b" && !this.save.flags.broom) return this.wakeBroom();
  }

  /** It is not a broom. Once only: it wakes, the broom on the tree is gone, and it's a wild fight. */
  private async wakeBroom(): Promise<void> {
    const [a, b, woke] = forestScript.map.broom as Line[];
    await this.talk(a);
    await this.talk(b);
    this.save.flags.broom = true;
    this.store();
    for (const e of this.items.filter((e) => e.it.tag === "broom")) {
      this.tweens.add({ targets: e.img, y: e.img.y - 4, yoyo: true, repeat: 2, duration: 90, onComplete: () => e.img.destroy() });
    }
    this.items = this.items.filter((e) => e.it.tag !== "broom");
    this.swaying = this.swaying.filter((e) => e.it.tag !== "broom");
    playSfx("whistle");
    await this.talk(woke);
    this.busy = true;
    this.held = [];
    this.buffered = undefined;
    playSfx("brush");
    await inkCover(260);
    this.unpart();
    const data: WildStart = { slot: this.slot, save: this.save, who: { ...this.map.broom, rare: false } };
    this.scene.launch("wild", data);
    this.scene.sleep();
  }

  /** A line in the box; spoken first when someone says it. */
  private async talk(line: Line, who?: Line, voice?: string, vars?: Record<string, string | number>, portrait?: HTMLElement | null): Promise<void> {
    this.busy = true;
    this.held = [];
    const shown = this.say.show(line, who, vars, { voice, portrait });
    if (who) tip(this.save, "talk");
    await shown;
    this.talkEnded = performance.now();
    this.busy = false;
  }

  // ── 정호 at the shrine ───────────────────────────────────────────────────

  // ── ?dev=forest ──────────────────────────────────────────────────────────

  private mountDev(): void {
    if (!forestDevOn()) return;
    this.dev ??= { open: false, catchMode: "normal", labels: [], shown: "" };
    const d = this.dev;
    d.panel = mountForestDev(this.ui, {
      patches: this.map.patches.map((p) => p.id),
      jump: (id) => {
        const p = this.map.patches.find((q) => q.id === id)!;
        const [x, y] = p.tiles.map((k) => k.split(",").map(Number)).sort((a, b) => Math.hypot(a[0] - p.at[0], a[1] - p.at[1]) - Math.hypot(b[0] - p.at[0], b[1] - p.at[1]))[0];
        this.endHunt();
        this.you.tx = x;
        this.you.ty = y;
        this.you.place();
        const k = this.behind(x, y, this.you.dir);
        this.kitten.tx = k.x;
        this.kitten.ty = k.y;
        this.kitten.place();
        this.catQueue = [];
        this.catTrail = [];
        this.store();
      },
      force: (id, level, rare) => {
        this.rustling.force = { id, level, rare };
        notice(this.ui, `Next: ${id} lv ${level}${rare ? " 별난" : ""}`, 1500);
      },
      set: (what, n) => {
        if (what === "chain") (this.save.chain = n), this.chainBadge.set(n);
        else if (what === "charms") this.save.charms = n;
        else for (const m of this.save.team) (m.level = n), (m.xp = 0), (m.hp = maxHp(m));
        this.store();
      },
      addSpirit: (id, level) => {
        const m = { id, level, xp: 0, hp: 0, rare: false, personality: "calm", breath: fullBreath(id, knewAt(id, level)), trouble: null, moves: movesAt(id, level), knew: knewAt(id, level) };
        m.hp = maxHp(m);
        const where = addCaught(this.save.team, this.save.jars, m);
        this.save.book[id] = { seen: Math.max(1, this.save.book[id]?.seen ?? 0), caught: Math.max(1, this.save.book[id]?.caught ?? 0) };
        this.store();
        notice(this.ui, `${id} → ${where}`, 1200);
      },
      catchMode: (mode) => {
        d.catchMode = mode;
        const wild = this.scene.get("wild") as unknown as { forceCatch?: boolean };
        wild.forceCatch = mode === "normal" ? undefined : mode === "always";
      },
      overlay: (on) => this.devOverlay(on),
      wipe: () => {
        eraseSlot(this.slot);
        this.scene.start("title");
      },
      time: (t) => {
        this.save.time = t;
        this.rustling.time = t;
        this.setTime();
        this.store();
        notice(this.ui, t, 900);
      },
      front: (what, value) => {
        const m = this.save.team[0];
        if (!m) return;
        if (what === "breath") for (const k of Object.keys(m.breath)) m.breath[k] = Math.min(Number(value), breathMax(moves[k]));
        else if (what === "trouble") m.trouble = value === "none" ? null : (value as Trouble);
        else m.personality = value;
        this.store();
        notice(this.ui, `${m.id}: ${what} ${value}`, 1000);
      },
      goal: (id) => {
        const g = GOALS.find((q) => q.id === id);
        const p = this.map.point(g?.at);
        if (!p) return;
        this.endHunt();
        this.you.tx = p.x;
        this.you.ty = p.y + 1;
        this.you.place();
        this.catQueue = [];
        this.catTrail = [];
        this.kitten.tx = p.x;
        this.kitten.ty = p.y + 2;
        this.kitten.place();
        this.store();
      },
      ready: () => {
        const m = this.save.team[0];
        if (!m) return;
        const sp = spirits[m.id];
        const marks = [...(sp.learns ?? []).map(([lv]) => lv), ...(sp.evolvesAt && sp.evolvesTo ? [sp.evolvesAt] : [])].filter((lv) => lv > m.level);
        const target = marks.length ? Math.min(...marks) : m.level + 1;
        m.level = target - 1;
        m.xp = xpToNext(m.level) - 1;
        m.hp = maxHp(m);
        m.stayed = undefined;
        this.store();
        notice(this.ui, `${m.id}: lv ${m.level}, one XP short of ${target}`, 1400);
      },
      scenes: Object.keys(SCENES).sort(),
      playScene: (id) => void this.story.play(id),
      resetPeople: () => {
        this.road.reset();
        this.store();
        notice(this.ui, "people reset", 900);
      },
      allTips: () => {
        this.save.tipsSeen = TIPS.map((t) => t.id);
        this.store();
        notice(this.ui, "all tips seen: Esc → Help", 1200);
      },
      state: () => ({ chain: this.save.chain, charms: this.save.charms, level: this.save.team[0]?.level ?? 6, catchMode: d.catchMode, overlay: !!d.overlay, time: this.save.time, personality: this.save.team[0]?.personality ?? "brave" }),
    }, d.open);
  }

  /** Red where you can't walk; each spot's spirit written over it. */
  private devOverlay(on: boolean): void {
    const d = this.dev!;
    d.overlay?.destroy();
    d.overlay = undefined;
    for (const t of d.labels) t.destroy();
    d.labels = [];
    d.shown = "";
    if (!on) return;
    const g = this.add.graphics().setDepth(1e6);
    g.fillStyle(0xff2040, 0.28);
    for (let y = 0; y < this.map.height; y++) {
      for (let x = 0; x < this.map.width; x++) if (!this.map.walkable(this.map.at(x, y), this.save.flags)) g.fillRect(x * T, y * T, T, T);
    }
    d.overlay = g;
  }

  private devLabels(): void {
    const d = this.dev;
    if (!d?.overlay) return;
    const spots = [...this.rustling.spots, ...(this.hunt?.shown ?? [])];
    const key = spots.map((s) => `${s.x},${s.y},${s.who.id}`).join("|");
    if (key === d.shown) return;
    d.shown = key;
    for (const t of d.labels) t.destroy();
    d.labels = spots.map((s) =>
      this.add.text(s.x * T + T / 2, s.y * T - 12, `${s.who.id} ${s.who.level}${s.who.rare ? "★" : ""}${"target" in s && s.target ? " ✓" : ""}`, { fontFamily: "Noto Sans KR", fontSize: "8px", color: "#fff", backgroundColor: "#000a", resolution: 3 }).setOrigin(0.5, 1).setDepth(1e6 + 1),
    );
  }

  /** He turns to you. Alone, he sends you off for friends; otherwise it's a match (one more, once you've beaten him). */
  private async meetJeongho(): Promise<void> {
    const j = this.jeongho!;
    const back: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
    j.face(back[this.you.dir]);
    const J = forestScript.jeongho;
    const who = script.rival.name;
    if (!readyForJeongho(this.save.team)) return this.talk(J.alone, who, "jeongho");
    const beaten = this.save.flags.jeongho;
    if (!beaten && !this.save.flags.met) {
      for (const line of J.arrive) await this.talk(line, who, "jeongho");
      this.save.flags.met = true;
    }
    await this.talk(beaten ? J.again : J.start, who, "jeongho");
    const team = jeonghoTeam(this.save.kitten, beaten, bestLevel(this.save.team, this.save.jars));
    this.busy = true;
    this.held = [];
    this.buffered = undefined;
    playSfx("whistle");
    await clock.wait(200);
    playSfx("brush");
    await inkCover(260);
    this.unpart();
    const data: WildStart = { slot: this.slot, save: this.save, who: { ...team[0], rare: false }, jeongho: { team, again: beaten } };
    this.scene.launch("wild", data);
    this.scene.sleep();
  }

  /** You beat him the first time: the branches on the way home are gone. */
  private async openShortcut(): Promise<void> {
    this.save.flags.shortcut = true;
    for (const e of this.items.filter((e) => e.it.tag === "branches")) {
      this.tweens.add({ targets: e.img, alpha: 0, y: e.img.y + 6, duration: 500, onComplete: () => e.img.destroy() });
    }
    this.items = this.items.filter((e) => e.it.tag !== "branches");
    this.store();
    await clock.wait(500);
    playSfx("learn");
    await this.talk(forestScript.map.shortcutOpen);
  }

  /** Only 티오, on his way somewhere: he freezes, drops a rice ball and runs. No fight. */
  private async theoInGrass(spot: Spot): Promise<void> {
    this.busy = true;
    this.held = [];
    this.buffered = undefined;
    this.rustling.fought(spot);
    this.rview.burst(spot);
    this.rview.keep(this.rustling.spots);
    const sheet = WALKERS.theo;
    // He pops up just ahead of you, where you were about to step.
    const { dx, dy } = STEP[this.you.dir];
    const x = (spot.x + dx) * T + T / 2, y = (spot.y + dy) * T + T - 2;
    const theo = this.add.sprite(x, y, "w-theo", sheet.poses.idle[0]).setOrigin(0.5, 1).setDepth(y + 1);
    this.tweens.add({ targets: theo, y: y - 5, duration: 90, yoyo: true });
    playSfx("whistle");
    const [huh, froze, ran] = forestScript.theoGrass;
    await this.talk(huh);
    await this.talk(froze);
    playSfx("drop");
    theo.setFlipX(dx < 0);
    this.tweens.add({ targets: theo, x: x + (dx || 1) * 90, y: y + dy * 90, alpha: 0, duration: 650, ease: "Quad.In", onComplete: () => theo.destroy() });
    await this.talk(ran);
    const got = addRiceBalls(this.save.bag, 1);
    playSfx(got ? "learn" : "back");
    await this.talk(got ? forestScript.bag.got : forestScript.bag.full, undefined, undefined, { N: got });
    if (got) tip(this.save, "riceball");
    this.store();
    this.busy = false;
  }

  /** A person on the road starts a match: the same ink wipe as 정호's. */
  private async intoMatch(start: Omit<WildStart, "slot" | "save">): Promise<void> {
    this.busy = true;
    this.held = [];
    this.buffered = undefined;
    playSfx("whistle");
    await clock.wait(200);
    playSfx("brush");
    await inkCover(260);
    this.unpart();
    const data: WildStart = { slot: this.slot, save: this.save, ...start };
    this.scene.launch("wild", data);
    this.scene.sleep();
  }

  /** The woodcutter moves the fallen trunk: the way up to the clearing is open. */
  private clearTrunk(): void {
    for (const e of this.items.filter((e) => e.it.tag === "trunk")) {
      this.tweens.add({ targets: e.img, alpha: 0, x: e.img.x + 10, duration: 600, onComplete: () => e.img.destroy() });
    }
    this.items = this.items.filter((e) => e.it.tag !== "trunk");
    this.store();
  }

  // ── arriving ─────────────────────────────────────────────────────────────

  /** 정호 says he'll wait at the shrine at the top, and runs off. */
  private async arrive(): Promise<void> {
    if (!this.jeongho) return;
    this.busy = true;
    const shrine = { x: this.jeongho.tx, y: this.jeongho.ty };
    const near = this.behind(this.you.tx, this.you.ty, "down");
    this.jeongho.tx = near.x + 1;
    this.jeongho.ty = near.y - 2;
    this.jeongho.place();
    this.jeongho.face("down");
    this.you.face("up");
    await clock.wait(600);
    for (const line of forestScript.jeongho.leave) await this.talk(line, script.rival.name, "jeongho");
    this.busy = true;
    // Off he goes, up the path and out of sight; then he is waiting at the shrine.
    for (let i = 0; i < 9; i++) {
      const n = this.map.step(this.jeongho.tx, this.jeongho.ty, i < 2 ? "left" : "up", this.save.flags) ?? this.map.step(this.jeongho.tx, this.jeongho.ty, "left", this.save.flags);
      if (!n) break;
      this.jeongho.start(n.x, n.y, RUN_MS, false);
      await clock.wait(RUN_MS);
    }
    this.jeongho.tx = shrine.x;
    this.jeongho.ty = shrine.y;
    this.jeongho.place();
    this.jeongho.face("down");
    this.busy = false;
    this.store();
  }

  // ── other maps ───────────────────────────────────────────────────────────

  /** Off the edge of the map or through a door: the screen fades, and you're on the other map with your cat behind you. */
  private async leave(exit: Exit): Promise<void> {
    this.busy = true;
    this.held = [];
    this.endHunt();
    const cam = this.cameras.main;
    cam.fadeOut(320, 14, 17, 25);
    await clock.wait(340);
    this.save.place = exit.to;
    const [x, y] = exit.arrive;
    this.save.at = { x, y, dir: exit.dir };
    writeSlot(this.slot, this.save);
    this.scene.restart({ slot: this.slot });
  }

  // ── saving and the menu ──────────────────────────────────────────────────

  private store(): void {
    this.save.place = this.place;
    this.save.at = { x: this.you.tx, y: this.you.ty, dir: this.you.dir };
    writeSlot(this.slot, this.save);
    this.sinceSave = 0;
    this.moved = false;
  }

  private async pauseMenu(): Promise<void> {
    this.busy = true;
    this.held = [];
    const m = forestScript.menu;
    this.ui.classList.add("panel-open");
    const pick = await choose(this.ui, null, [
      { id: "resume", line: m.resume }, { id: "said", line: m.said }, { id: "help", line: m.help }, { id: "settings", line: m.settings }, { id: "title", line: m.toTitle },
    ]);
    this.ui.classList.remove("panel-open");
    if (pick === "help" || pick === "settings" || pick === "said") {
      playSfx("pick");
      const done = () => {
        this.overlay = undefined;
        this.store();
        void this.pauseMenu();
      };
      this.overlay = pick === "help" ? new HelpPanel(this.ui, this.save, done) : pick === "said" ? new SaidPanel(this.ui, done) : new SettingsPanel(this.ui, done);
      return;
    }
    this.busy = false;
    if (pick === "title") {
      this.store();
      notice(this.ui, "Saved", 900);
      this.cameras.main.fadeOut(300, 14, 17, 25);
      await clock.wait(320);
      this.scene.start("title");
    }
  }
}

/** The way from one tile to another, for turning to face it. */
function toward(fx: number, fy: number, tx: number, ty: number): Dir {
  const dx = tx - fx, dy = ty - fy;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
}
