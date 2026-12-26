// What a rustling spot looks and sounds like: the grass shakes, a few leaves jump, the rustle comes from the right side
// and grows louder as you get closer, and the spirit's sound word is heard and then written over the grass. The spirit
// itself is never shown: at most a glint. Everything carries the same news with the sound off.
import Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { sound } from "../audio/sound";
import { speak } from "../audio/speech";
import { clock } from "../clock";
import { spirits } from "../rules/content";
import { bi } from "../ui/lang";
import type { Spot } from "../world/rustle";

const T = 16;
const LEAF = [0x9a8a3a, 0xc8a048, 0x6e7a34, 0xd8b868];

/** A hunt spot rustles in step with the other two and keeps its word to itself unless `showWord`. */
type Shown = Spot & { showWord?: boolean; alike?: boolean };
type Live = { spot: Shown; label: HTMLElement; next: number; heard: boolean };
const ALIKE_MS = 1700;

export class RustleView {
  private live: Live[] = [];
  private layer!: HTMLElement;
  private now = 0;

  constructor(
    private scene: Phaser.Scene,
    private grassAt: (x: number, y: number) => Phaser.GameObjects.Image[],
    private you: () => { x: number; y: number },
    private zoom: number,
  ) {}

  /** (Re)builds the word labels in the DOM layer, e.g. after coming back from a fight. */
  mount(ui: HTMLElement): void {
    this.layer = document.createElement("div");
    this.layer.className = "spot-words";
    ui.append(this.layer);
    for (const l of this.live) this.layer.append(l.label);
  }

  /** New spots: the first rustle comes almost at once. */
  add(spots: Shown[]): void {
    spots.forEach((spot, i) => {
      const label = document.createElement("div");
      label.className = "spot-word";
      label.innerHTML = bi(spirits[spot.who.id]?.sound ?? { ko: "…", en: "…" });
      this.layer.append(label);
      // Spots that rustle alike start together; ordinary ones a little apart.
      this.live.push({ spot, label, next: this.now + (spot.alike ? 300 : 250 + i * 700), heard: false });
    });
  }

  /** Keeps only the spots still waiting (the rules decide which). */
  keep(spots: Shown[]): void {
    for (const l of this.live) if (!spots.includes(l.spot)) l.label.remove();
    this.live = this.live.filter((l) => spots.includes(l.spot));
  }

  get count(): number {
    return this.live.length;
  }

  /** The nearest waiting spot, for the kitten's ears. */
  nearest(): Spot | undefined {
    const y = this.you();
    let best: Spot | undefined, bd = Infinity;
    for (const { spot } of this.live) {
      const d = Math.hypot(spot.x * T + 8 - y.x, spot.y * T + 8 - y.y);
      if (d < bd) [best, bd] = [spot, d];
    }
    return best;
  }

  update(dt: number, cam: Phaser.Cameras.Scene2D.Camera, quiet: boolean): void {
    this.now += dt;
    const view = cam.worldView;
    const me = this.you();
    for (const l of this.live) {
      const wx = l.spot.x * T + T / 2, wy = l.spot.y * T;
      l.label.style.left = `${Math.round((wx - view.x) * this.zoom)}px`;
      l.label.style.top = `${Math.round((wy - view.y) * this.zoom)}px`;
      if (quiet || this.now < l.next) continue;
      // Wait a little longer between rustles when the spot is far away.
      const tiles = Math.hypot(wx - me.x, wy + 8 - me.y) / T;
      l.next = l.spot.alike ? l.next + ALIKE_MS : this.now + 1500 + Math.random() * 900 + tiles * 40;
      this.rustle(l, wx - me.x, tiles);
    }
  }

  private rustle(l: Live, dx: number, tiles: number): void {
    const { spot } = l;
    const pan = Math.max(-1, Math.min(1, dx / (T * 9)));
    const gain = Math.max(0.15, 1 - tiles / 12);
    playSfx("rustle", 0.5, { pan, gain });
    if (spot.who.rare) void clock.wait(180).then(() => playSfx("bell", 0.5, { pan, gain: gain * 0.6 }));
    // The grass on the spot (and its neighbours, a little) shakes.
    for (const [ox, oy, amp] of [[0, 0, 2], [-1, 0, 1], [1, 0, 1], [0, -1, 1]] as const) {
      for (const img of this.grassAt(spot.x + ox, spot.y + oy)) this.shake(img, amp);
    }
    this.leaves(spot.x * T + T / 2, spot.y * T + T - 4);
    if (spot.who.rare || Math.random() < 0.3) this.glint(spot.x * T + 3 + Math.random() * 10, spot.y * T + 4 + Math.random() * 6, spot.who.rare);
    // The word: heard first, then written a second later. With the sound off, written straight away.
    l.label.classList.add("pulse");
    void clock.wait(500).then(() => l.label.classList.remove("pulse"));
    if (l.spot.alike && !l.spot.showWord) return;
    if (!l.heard) {
      l.heard = true;
      const word = spirits[spot.who.id]?.sound?.ko;
      if (word && !sound.isMuted() && tiles < 10) {
        void speak(word, { voice: "clue", rate: 0.9 }).catch(() => undefined);
        void clock.wait(1000).then(() => l.label.classList.add("shown"));
      } else l.label.classList.add("shown");
    }
  }

  private shake(img: Phaser.GameObjects.Image, amp: number): void {
    const home = (img.getData("home") as number | undefined) ?? img.x;
    img.setData("home", home);
    this.scene.tweens.killTweensOf(img);
    img.x = home;
    const steps = [amp, -amp, amp, -amp * 0.5, 0];
    let i = 0;
    const next = () => {
      if (i >= steps.length) return;
      this.scene.tweens.add({ targets: img, x: home + Math.round(steps[i++]), duration: 55, onComplete: next });
    };
    next();
  }

  /** Three or four leaves hop out of the grass and drift down. */
  private leaves(x: number, y: number): void {
    const n = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const leaf = this.scene.add.rectangle(x + (Math.random() - 0.5) * 10, y, 1, 1, LEAF[i % LEAF.length]).setDepth(y + 40);
      const up = 6 + Math.random() * 8, side = (Math.random() - 0.5) * 14;
      this.scene.tweens.add({ targets: leaf, y: y - up, x: leaf.x + side * 0.6, duration: 220, ease: "Quad.Out", onComplete: () => {
        this.scene.tweens.add({ targets: leaf, y: y - up + 9, x: leaf.x + side * 0.4, alpha: 0, duration: 600, ease: "Sine.In", onComplete: () => leaf.destroy() });
      } });
    }
  }

  /** An eye or a scale catching the lamplight, for a moment. Golden for 별난. */
  private glint(x: number, y: number, rare: boolean): void {
    const c = rare ? 0xffe08a : 0xf4f0d8;
    const g = this.scene.add.container(Math.round(x), Math.round(y)).setDepth(y + 41);
    g.add([this.scene.add.rectangle(0, 0, 1, 1, c), this.scene.add.rectangle(-1, 0, 1, 1, c, 0.5), this.scene.add.rectangle(1, 0, 1, 1, c, 0.5), this.scene.add.rectangle(0, -1, 1, 1, c, 0.5), this.scene.add.rectangle(0, 1, 1, 1, c, 0.5)]);
    g.setAlpha(0);
    this.scene.tweens.add({ targets: g, alpha: 1, duration: 90, yoyo: true, hold: 160, onComplete: () => g.destroy() });
  }

  /** The grass bursts open as you step in. */
  burst(spot: Spot): void {
    playSfx("burst");
    const x = spot.x * T + T / 2, y = spot.y * T + T - 3;
    for (let i = 0; i < 18; i++) {
      const a = -Math.PI * (0.1 + 0.8 * Math.random());
      const v = 12 + Math.random() * 22;
      const bit = this.scene.add.rectangle(x, y, Math.random() < 0.3 ? 2 : 1, 1, LEAF[i % LEAF.length]).setDepth(y + 60);
      this.scene.tweens.add({ targets: bit, x: x + Math.cos(a) * v, y: y + Math.sin(a) * v, alpha: 0, duration: 380, ease: "Quad.Out", onComplete: () => bit.destroy() });
    }
    for (const img of this.grassAt(spot.x, spot.y)) this.shake(img, 3);
  }
}
