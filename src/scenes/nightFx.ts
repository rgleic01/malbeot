// The light over a map: plan 03's night, and plan 04's late afternoon and dusk for scenes.
// The forest at night (plan 03 step 6): the same map, relit. An ink-blue wash with a soft circle of about six tiles
// around you, the inn's lamp warm on top of it, moonlight on the stream, and fireflies as points of light.
// Everything is drawn here, in code: no art file changes between evening and night.
import Phaser from "phaser";
import { NIGHT } from "../rules/night";

const T = 16;
/** The wash: big enough to cover the view (about 427×240 art pixels) wherever you stand in it. */
const W = 960, H = 560;
const DEPTH = 9000;

export type NightSetup = {
  water?: Phaser.GameObjects.Sprite;
  lamp?: { x: number; y: number };
  /** The inn: its paper windows glow warm at night. */
  inn?: Phaser.GameObjects.Image;
  /** Tiles where fireflies may hang about (the tall grass and the water's edge). */
  spots: { x: number; y: number }[];
};

export type LightMode = "off" | "afternoon" | "dusk" | "dark";

type Fly = { img: Phaser.GameObjects.Image; x: number; y: number; t: number; speed: number; blink: number };

export class NightLight {
  private wash?: Phaser.GameObjects.Image;
  private moon?: Phaser.GameObjects.Sprite;
  private lampGlow?: Phaser.GameObjects.Image;
  private windows?: Phaser.GameObjects.Image;
  private flies: Fly[] = [];
  private on = false;
  private t = 0;

  constructor(private scene: Phaser.Scene, private setup: NightSetup) {
    makeTextures(scene);
  }

  get isOn(): boolean {
    return this.on;
  }

  /** Night or not: the plan-03 switch (evening is the map as drawn). */
  set(on: boolean): void {
    this.setMode(on ? "dark" : "off");
  }

  private mode: LightMode = "off";

  /**
   * The light (plan 04's scenes): off (the evening as drawn), late afternoon, dusk or dark. `fadeMs`: crossfade from the
   * light before. The moon on the stream, the fireflies and the warm windows come with the dark; the windows glow at dusk too.
   */
  setMode(mode: LightMode, fadeMs = 0): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.on = mode === "dark";
    const s = this.scene;
    const old = this.wash;
    this.wash = undefined;
    if (old) {
      if (fadeMs) s.tweens.add({ targets: old, alpha: 0, duration: fadeMs, onComplete: () => old.destroy() });
      else old.destroy();
    }
    for (const o of [this.moon, this.lampGlow, this.windows]) o?.destroy();
    for (const f of this.flies) f.img.destroy();
    this.moon = this.lampGlow = this.windows = undefined;
    this.flies = [];
    if (mode === "off") return;
    this.wash = s.add.image(0, 0, `night-wash-${mode}`).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(DEPTH);
    if (fadeMs) {
      this.wash.setAlpha(0);
      s.tweens.add({ targets: this.wash, alpha: 1, duration: fadeMs });
    }
    const inn = this.setup.inn;
    if (mode === "afternoon") return;
    if (inn && windowTexture(s, inn)) {
      this.windows = s.add.image(inn.x, inn.y, "night-windows").setOrigin(inn.originX, inn.originY).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH + 2).setAlpha(mode === "dusk" ? 0.45 : 0.9);
    }
    if (mode === "dusk") return;
    const w = this.setup.water;
    if (w) this.moon = s.add.sprite(w.x, w.y, w.texture.key, 0).setOrigin(0).setBlendMode(Phaser.BlendModes.ADD).setTint(0xb4c2e4).setAlpha(0.2).setDepth(DEPTH + 1);
    if (this.setup.lamp) {
      this.lampGlow = s.add.image(this.setup.lamp.x, this.setup.lamp.y, "night-lamp").setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH + 2);
    }
    const rng = new Phaser.Math.RandomDataGenerator(["fireflies"]);
    const spots = this.setup.spots;
    for (let i = 0; i < 46 && spots.length; i++) {
      const at = spots[rng.between(0, spots.length - 1)];
      const x = at.x * T + rng.between(0, T), y = at.y * T + rng.between(-6, T);
      const img = s.add.image(x, y, "night-fly").setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH + 3);
      this.flies.push({ img, x, y, t: rng.frac() * 100, speed: 0.4 + rng.frac() * 0.6, blink: 1800 + rng.frac() * 2600 });
    }
  }

  /** Each frame: the circle follows you, the moonlit water follows the stream's frame, the fireflies drift and blink. */
  update(dt: number, you: { x: number; y: number }): void {
    if (!this.wash) return;
    this.t += dt;
    this.wash.setPosition(Math.round(you.x), Math.round(you.y - 8));
    if (this.moon && this.setup.water) this.moon.setFrame(this.setup.water.frame.name);
    if (this.lampGlow) this.lampGlow.setAlpha(0.85 + Math.sin(this.t / 700) * 0.1);
    if (this.windows && this.mode === "dark") this.windows.setAlpha(0.9 + Math.sin(this.t / 900) * 0.08);
    for (const f of this.flies) {
      f.t += (dt / 1000) * f.speed;
      f.img.setPosition(Math.round(f.x + Math.sin(f.t * 1.3) * 7), Math.round(f.y + Math.sin(f.t * 0.9 + 1) * 4));
      const phase = ((this.t + f.blink * 3) % f.blink) / f.blink;
      f.img.setAlpha(phase < 0.35 ? Math.sin((phase / 0.35) * Math.PI) : 0.08);
    }
  }
}

/** The inn's paper windows as warm light: its palest pixels, recoloured lamp-amber. */
function windowTexture(scene: Phaser.Scene, inn: Phaser.GameObjects.Image): boolean {
  if (scene.textures.exists("night-windows")) return true;
  const fr = inn.frame;
  const src = fr.source.image as CanvasImageSource;
  const c = scene.textures.createCanvas("night-windows", fr.cutWidth, fr.cutHeight);
  if (!c) return false;
  const g = c.getContext();
  g.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
  const img = g.getImageData(0, 0, fr.cutWidth, fr.cutHeight);
  const d = img.data;
  let lit = 0;
  for (let i = 0; i < d.length; i += 4) {
    const [r, gr, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
    // Paper: pale and warm (the roof, wood and stone are all darker).
    const paper = a > 200 && r > 190 && gr > 170 && b > 120 && r >= b;
    if (paper) {
      [d[i], d[i + 1], d[i + 2], d[i + 3]] = [255, 168, 80, 190];
      lit++;
    } else d[i + 3] = 0;
  }
  g.putImageData(img, 0, 0);
  c.refresh();
  return lit > 0;
}

function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists("night-wash-dark")) return;
  // Late afternoon: the whole map a little golden. Dusk: warm in the middle, violet at the edges of the screen.
  const wash = (key: string, stops: [number, string][], r0: number, r1: number, edge: string) => {
    const c = scene.textures.createCanvas(key, W, H)!;
    const g = c.getContext();
    g.fillStyle = edge;
    g.fillRect(0, 0, W, H);
    const grad = g.createRadialGradient(W / 2, H / 2, r0, W / 2, H / 2, r1);
    for (const [at, col] of stops) grad.addColorStop(at, col);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    c.refresh();
  };
  wash("night-wash-afternoon", [[0, "rgb(255,244,222)"], [1, "rgb(242,222,196)"]], 60, 300, "rgb(242,222,196)");
  wash("night-wash-dusk", [[0, "rgb(236,196,176)"], [0.6, "rgb(196,150,160)"], [1, "rgb(132,104,140)"]], 40, 260, "rgb(132,104,140)");
  // The dark is multiplied over the map: pale moonlight in the middle, deep ink blue beyond about six tiles.
  const c = scene.textures.createCanvas("night-wash-dark", W, H)!;
  const g = c.getContext();
  g.fillStyle = "rgb(30,40,80)";
  g.fillRect(0, 0, W, H);
  const r = NIGHT.see * T;
  // Cool moonlight, not a torch: blue-grey in the middle, fading slowly to ink over the last few tiles.
  const grad = g.createRadialGradient(W / 2, H / 2, r * 0.15, W / 2, H / 2, r * 1.2);
  grad.addColorStop(0, "rgb(150,168,226)");
  grad.addColorStop(0.45, "rgb(112,130,196)");
  grad.addColorStop(0.8, "rgb(56,70,128)");
  grad.addColorStop(1, "rgb(30,40,80)");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  c.refresh();

  const lamp = scene.textures.createCanvas("night-lamp", 160, 160)!;
  const l = lamp.getContext();
  const lg = l.createRadialGradient(80, 80, 2, 80, 80, 80);
  lg.addColorStop(0, "rgba(255,196,110,0.75)");
  lg.addColorStop(0.3, "rgba(255,150,60,0.3)");
  lg.addColorStop(1, "rgba(255,120,40,0)");
  l.fillStyle = lg;
  l.fillRect(0, 0, 160, 160);
  lamp.refresh();

  const fly = scene.textures.createCanvas("night-fly", 7, 7)!;
  const f = fly.getContext();
  const fg = f.createRadialGradient(3.5, 3.5, 0, 3.5, 3.5, 3.5);
  fg.addColorStop(0, "rgba(240,255,170,1)");
  fg.addColorStop(0.35, "rgba(200,240,110,0.55)");
  fg.addColorStop(1, "rgba(160,220,80,0)");
  f.fillStyle = fg;
  f.fillRect(0, 0, 7, 7);
  fly.refresh();
}
