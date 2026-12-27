// Plays story scenes (plan 04) on a map: the SceneHost for src/rules/scene.ts. Figures walk on the map's tiles, people
// talk through the talk box with a portrait, answers go through the choose box, the light changes over the map.
// Esc skips a scene you've seen before: the rest runs fast, so everything it changes still changes.
import castJson from "../../content/story/cast.json";
import walkersJson from "../../public/assets/walkers/walkers.json";
import { playSfx } from "../audio/sfx";
import type { Sfx } from "../audio/sfxNames";
import { clock } from "../clock";
import { spirits, type Line, type Shout } from "../rules/content";
import { addRiceBalls } from "../rules/people";
import { playScene, type At, type Dir, type Give, type Light, type Scene, type SceneHost } from "../rules/scene";
import type { SaveData } from "../state/save";
import { choose } from "../ui/forestUi";
import { escapeHtml } from "../ui/lang";
import { STEP, type ForestMap } from "../world/forest";
import type { RoadWalker } from "./road";
import type { LightMode } from "./nightFx";

type CastEntry = { name: Line | "player" | "kitten"; voice?: string; walker?: string };
const CAST = castJson.cast as Record<string, CastEntry>;
const SHEETS = walkersJson.walkers as Record<string, { frameWidth: number; frameHeight: number; poses: Record<string, number[]> }>;
const scenes = import.meta.glob("../../content/story/s*.json", { eager: true }) as Record<string, { default: Scene }>;
export const SCENES: Record<string, Scene> = Object.fromEntries(Object.values(scenes).map((m) => [m.default.id, m.default]));

/** What the story needs of the map scene. */
export type StoryHost = {
  ui: HTMLElement;
  save: SaveData;
  map: ForestMap;
  walkMs: number;
  runMs: number;
  you: RoadWalker;
  cat: RoadWalker;
  walker(name: string, x: number, y: number): RoadWalker;
  /** The walker sheet's image, for a portrait close-up. */
  sheetImage(name: string): CanvasImageSource | undefined;
  talk(line: Line, who?: Line, voice?: string, vars?: Record<string, string | number>, portrait?: HTMLElement | null): Promise<void>;
  setBusy(on: boolean): void;
  light(mode: LightMode, fadeMs: number): void;
  /** The light that belongs to the time of day, after a scene. */
  restoreLight(): void;
  goal(line: Line | null): void;
  shake(amp: number): void;
  /** A match; true if you won. */
  fight(who: string, team: [string, number][], shouts: Shout[] | undefined, name: Line, voice: string | undefined): Promise<boolean>;
  store(): void;
};

const LIGHT: Record<Light, LightMode> = { afternoon: "afternoon", dusk: "dusk", dark: "dark", night: "dark", evening: "off" };

export class StoryPlayer implements SceneHost {
  private actors = new Map<string, RoadWalker>();
  private scene?: Scene;
  skipping = false;

  constructor(private h: StoryHost) {}

  get playing(): boolean {
    return !!this.scene;
  }

  /** Seen before: Esc may skip it. */
  canSkip(): boolean {
    return !!this.scene && this.h.save.scenesSeen.includes(this.scene.id) && !this.skipping;
  }

  skip(): void {
    this.skipping = true;
  }

  async play(id: string): Promise<void> {
    const scene = SCENES[id];
    if (!scene || this.scene) return;
    this.scene = scene;
    this.skipping = false;
    this.h.setBusy(true);
    try {
      await playScene(scene, this, () => this.skipping);
    } finally {
      for (const [who, w] of this.actors) if (who !== "you" && who !== "cat") w.sprite.destroy();
      this.actors.clear();
      this.h.you.sprite.setVisible(true);
      this.h.cat.sprite.setVisible(true);
      this.h.restoreLight();
      if (!this.h.save.scenesSeen.includes(scene.id)) this.h.save.scenesSeen.push(scene.id);
      this.scene = undefined;
      this.skipping = false;
      // Saved at the end of a scene: closing the browser in the middle loses only that scene.
      this.h.store();
      this.h.setBusy(false);
    }
  }

  update(dt: number): void {
    for (const [who, w] of this.actors) if (who !== "you" && who !== "cat") w.update(dt);
  }

  /** Tiles the scene's people stand on. */
  get blocked(): { x: number; y: number }[] {
    return [...this.actors].filter(([w]) => w !== "you" && w !== "cat").map(([, a]) => ({ x: a.tx, y: a.ty }));
  }

  // ── the steps ─────────────────────────────────────────────────────────────

  async say(who: string, line: Line, _face?: string): Promise<void> {
    await this.h.talk(line, this.nameOf(who), this.voiceOf(who), undefined, this.portrait(who));
    this.h.setBusy(true);
  }

  async ask(_who: string | null, options: Line[]): Promise<number> {
    const pick = await choose(this.h.ui, null, options.map((line, i) => ({ id: String(i), line })));
    this.h.setBusy(true);
    return pick === null ? 0 : Number(pick);
  }

  async walk(who: string, to: At, run: boolean, fast: boolean): Promise<void> {
    const w = this.actor(who);
    if (!w) return;
    const goal = this.tile(to);
    if (fast) return this.place(w, goal.x, goal.y);
    const others = [...this.actors.values()].filter((a) => a !== w).map((a) => ({ x: a.tx, y: a.ty }));
    const path = this.h.map.path({ x: w.tx, y: w.ty }, goal, this.h.save.flags, others, 0) ?? this.h.map.path({ x: w.tx, y: w.ty }, goal, this.h.save.flags, [], 0);
    if (!path) return this.place(w, goal.x, goal.y);
    const ms = run ? this.h.runMs : this.h.walkMs * 1.2;
    for (const st of path) {
      w.start(st.x, st.y, ms, st.jump);
      await clock.wait(ms * (st.jump ? 2.2 : 1) + 16);
      if (this.skipping) return this.place(w, goal.x, goal.y);
    }
  }

  face(who: string, dir: Dir | string): void {
    const w = this.actor(who);
    if (!w) return;
    if (dir in STEP) return w.face(dir as Dir);
    const o = this.actor(dir);
    if (!o) return;
    const dx = o.tx - w.tx, dy = o.ty - w.ty;
    w.face(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  }

  show(who: string, at: At, dir?: Dir): void {
    const t = this.tile(at);
    let w = this.actor(who);
    if (!w) {
      const name = this.walkerOf(who);
      if (!name || !SHEETS[name]) return;
      w = this.h.walker(name, t.x, t.y);
      this.actors.set(who, w);
    }
    w.sprite.setVisible(true);
    this.place(w, t.x, t.y);
    if (dir) w.face(dir);
  }

  hide(who: string): void {
    const w = this.actors.get(who) ?? this.actor(who);
    if (!w) return;
    if (who === "you" || who === "cat") return void w.sprite.setVisible(false);
    w.sprite.destroy();
    this.actors.delete(who);
  }

  give(what: Give, n: number): void {
    const s = this.h.save;
    if (what === "riceBalls") addRiceBalls(s.bag, n);
    else if (what === "charms") s.charms += n;
    else s.money = Math.max(0, s.money + n);
  }

  flag(name: string, value: boolean): void {
    this.h.save.story[name] = value;
  }

  getFlag(name: string): boolean {
    return !!this.h.save.story[name];
  }

  goal(line: Line | null): void {
    this.h.goal(line);
  }

  sound(name: string): void {
    playSfx(name as Sfx);
  }

  async light(light: Light, fast: boolean): Promise<void> {
    this.h.light(LIGHT[light], fast ? 0 : 1400);
    if (!fast) await clock.wait(700);
  }

  async wait(ms: number): Promise<void> {
    await clock.wait(ms);
  }

  shake(amp: number): void {
    this.h.shake(amp);
  }

  async fight(who: string, team: [string, number][], shouts: Shout[] | undefined): Promise<boolean> {
    const won = await this.h.fight(who, team, shouts, this.nameOf(who) ?? { ko: who, en: who }, this.voiceOf(who));
    this.h.setBusy(true);
    return won;
  }

  async map(place: string, at: At, dir: Dir | undefined, _fast: boolean): Promise<void> {
    // Only the forest exists yet (plan 04 step 1): the village, the station and the rooms come with step 4.
    if (place !== "forest") return;
    const t = this.tile(at);
    this.place(this.h.you, t.x, t.y);
    if (dir) this.h.you.face(dir);
    const behind = { x: t.x - (dir ? STEP[dir].dx : 0), y: t.y - (dir ? STEP[dir].dy : 1) };
    this.place(this.h.cat, behind.x, behind.y);
  }

  // ── who's who ─────────────────────────────────────────────────────────────

  private actor(who: string): RoadWalker | undefined {
    if (who === "you") return this.h.you;
    if (who === "cat") return this.h.cat;
    return this.actors.get(who);
  }

  private nameOf(who: string): Line | undefined {
    const c = CAST[who];
    if (!c) return undefined;
    if (c.name === "player") return { ko: escapeHtml(this.h.save.name), en: escapeHtml(this.h.save.name) };
    if (c.name === "kitten") return { ko: spirits[this.h.save.kitten].ko, en: spirits[this.h.save.kitten].en };
    return c.name;
  }

  private voiceOf(who: string): string | undefined {
    const v = CAST[who]?.voice;
    return v === "kitten" ? this.h.save.kitten : v;
  }

  private walkerOf(who: string): string | undefined {
    const w = CAST[who]?.walker;
    return w === "kitten" ? this.h.save.kitten : w;
  }

  /** A close-up of their figure, until the portraits arrive: the head and shoulders of the standing frame. */
  private portrait(who: string): HTMLElement | null {
    const name = this.walkerOf(who);
    const sheet = name ? SHEETS[name] : undefined;
    const img = name ? this.h.sheetImage(name) : undefined;
    if (!sheet || !img) return null;
    const frame = (sheet.poses.down ?? sheet.poses.idle)[0];
    const cols = Math.max(1, Math.floor(((img as HTMLImageElement).width || sheet.frameWidth) / sheet.frameWidth));
    const sx = (frame % cols) * sheet.frameWidth, sy = Math.floor(frame / cols) * sheet.frameHeight;
    const h = Math.ceil(sheet.frameHeight * 0.62);
    // Whole-number scaling only, about 96 pixels tall.
    const k = Math.max(3, Math.floor(96 / h));
    const c = document.createElement("canvas");
    c.width = sheet.frameWidth * k;
    c.height = h * k;
    const g = c.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    g.drawImage(img, sx, sy, sheet.frameWidth, h, 0, 0, c.width, c.height);
    return c;
  }

  private tile(at: At): { x: number; y: number } {
    if (Array.isArray(at)) return { x: at[0], y: at[1] };
    return this.h.map.find(at) ?? { x: this.h.you.tx, y: this.h.you.ty };
  }

  private place(w: RoadWalker, x: number, y: number): void {
    w.tx = x;
    w.ty = y;
    w.place();
  }
}
