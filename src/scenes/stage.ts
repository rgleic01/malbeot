import Phaser from "phaser";

/** Art pixels are drawn at 3×. */
export const ART = 3;
export const art = (n: number) => n * ART;

export type LayerName = "back" | "middle" | "ground" | "actors" | "fx" | "front";
const ORDER: LayerName[] = ["back", "middle", "ground", "actors", "fx", "front"];
/** How far each layer moves with the camera: the back barely, the front grass most. */
const PARALLAX: Record<LayerName, number> = { back: 0.3, middle: 0.6, ground: 1, actors: 1, fx: 1, front: 1.45 };
const BACKDROPS: LayerName[] = ["back", "middle", "ground", "front"];

/**
 * The battle backdrop and the camera rig. The rig never zooms (no fractional scaling of pixel art):
 * shakes and push-ins move the layers by different amounts, which gives the depth.
 */
export class Stage {
  readonly layers = {} as Record<LayerName, Phaser.GameObjects.Container>;
  private shakeAmp = 0;
  private shakeDecay = 0;
  private shakeVertical = 0.6;
  private push = { x: 0, y: 0 };
  private pushTween?: Phaser.Tweens.Tween;
  private bump = { y: 0 };

  constructor(private scene: Phaser.Scene, backdrop: string) {
    ORDER.forEach((name, depth) => {
      this.layers[name] = scene.add.container(0, 0).setDepth(depth);
    });
    for (const name of BACKDROPS) {
      // 428 art pixels = 1284 screen pixels, from x = 0 as in the reference screens.
      const img = scene.add.image(0, 0, `${backdrop}-${name}`).setOrigin(0, 0).setScale(ART);
      this.layers[name].add(img);
      if (name !== "front") {
        // Fill the sides with a mirrored copy so shakes and push-ins never show the canvas edge.
        this.layers[name].add(scene.add.image(-1284, 0, `${backdrop}-${name}`).setOrigin(0, 0).setScale(ART).setFlipX(true));
        this.layers[name].add(scene.add.image(1284, 0, `${backdrop}-${name}`).setOrigin(0, 0).setScale(ART).setFlipX(true));
      }
    }
  }

  /** Night (plan 03): the backdrop goes moonlit blue, far layers darker; the fighters keep their own colours. */
  setNight(): void {
    const tint: Partial<Record<LayerName, number>> = { back: 0x5c6aa4, middle: 0x6878b0, ground: 0x7a88bc, front: 0x6070a8 };
    for (const name of BACKDROPS) {
      for (const o of this.layers[name].list) (o as Phaser.GameObjects.Image).setTint(tint[name]!);
    }
  }

  /** A shake of `amp` screen pixels that dies away over `ms`. Stronger shakes override weaker ones. */
  shake(amp: number, ms: number, vertical = 0.6): void {
    if (amp < this.shakeAmp) return;
    this.shakeAmp = amp;
    this.shakeDecay = amp / Math.max(ms, 1);
    this.shakeVertical = vertical;
  }

  /** A single downward thump (a giant's footstep): everything drops and springs back. */
  stomp(amp: number): void {
    this.scene.tweens.killTweensOf(this.bump);
    this.bump.y = amp;
    this.scene.tweens.add({ targets: this.bump, y: 0, duration: 260, ease: "Bounce.Out" });
  }

  /** Leans the camera towards a point: x and y in screen pixels, applied with parallax. */
  pushTo(x: number, y: number, ms: number, ease = "Cubic.Out"): Promise<void> {
    this.pushTween?.stop();
    return new Promise((resolve) => {
      this.pushTween = this.scene.tweens.add({ targets: this.push, x, y, duration: ms, ease, onComplete: () => resolve(), onStop: () => resolve() });
    });
  }

  update(delta: number): void {
    let sx = 0;
    let sy = 0;
    if (this.shakeAmp > 0.2) {
      sx = (Math.random() * 2 - 1) * this.shakeAmp;
      sy = (Math.random() * 2 - 1) * this.shakeAmp * this.shakeVertical;
      this.shakeAmp = Math.max(0, this.shakeAmp - this.shakeDecay * delta);
    } else this.shakeAmp = 0;
    for (const name of ORDER) {
      const f = PARALLAX[name];
      this.layers[name].x = Math.round((this.push.x + sx) * f);
      this.layers[name].y = Math.round((this.push.y + sy + this.bump.y) * f);
    }
  }
}

export function loadBackdrop(scene: Phaser.Scene, backdrop: string): void {
  for (const name of BACKDROPS) scene.load.image(`${backdrop}-${name}`, `assets/battle/${backdrop}/${name}.png`);
}
