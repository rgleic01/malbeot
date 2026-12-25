import Phaser from "phaser";
import sheetsJson from "../../public/assets/spirits/sheets.json";
import { ART, art } from "./stage";

export type Sheet = {
  frameWidth: number;
  frameHeight: number;
  feet: { x: number; y: number };
  idle: number[];
  blink: number[];
  idleMs: number;
  talk?: number;
};
export const sheets = sheetsJson.sheets as Record<string, Sheet>;

export const textureKey = (id: string, rare = false) => `${id}-${rare ? "rare" : "normal"}`;

/** The reference screens put a soft, stepped oval of shade under every fighter's feet. */
const SHADOW_COLOUR = 0x382a30; // with half alpha, the sand turns exactly the reference shade
const SHADOW_ALPHA = 0.5;

/** A stepped oval drawn in art pixels; shown at 3× like everything else. Cached by size. */
function shadowTexture(scene: Phaser.Scene, halfWidth: number): string {
  const hw = Math.max(3, Math.round(halfWidth));
  const hh = Math.max(2, Math.round(2.6 + hw / 25));
  const key = `shadow-${hw}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({}, false);
  g.fillStyle(SHADOW_COLOUR, 1);
  for (let dy = -hh; dy <= hh; dy++) {
    const w = Math.round(hw * Math.sqrt(Math.max(0, 1 - (dy / (hh + 0.5)) ** 2)));
    if (w > 0) g.fillRect(hw - w, dy + hh, w * 2 + 1, 1);
  }
  g.generateTexture(key, hw * 2 + 1, hh * 2 + 1);
  g.destroy();
  return key;
}

export function loadSpirit(scene: Phaser.Scene, id: string): void {
  const s = sheets[id];
  for (const rare of [false, true]) {
    const key = textureKey(id, rare);
    if (!scene.textures.exists(key)) scene.load.spritesheet(key, `assets/spirits/${id}/${rare ? "rare" : "normal"}.png`, { frameWidth: s.frameWidth, frameHeight: s.frameHeight });
  }
}

/**
 * A spirit on screen. Every sheet faces left; the player's is mirrored (a negative scale mirrors
 * around the feet, so the feet stay put). Scales are always whole multiples of an art pixel.
 */
export class FighterView {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  readonly sheet: Sheet;
  readonly home: { x: number; y: number };
  /** +1 if it faces right (towards the rival), −1 if it faces left. */
  readonly forward: 1 | -1;
  private step = 0;
  private blinking = 0;
  private hold?: number;
  private paused = false;
  private timer: Phaser.Time.TimerEvent;
  private kx = 1;
  private ky = 1;
  drooped = false;
  /** Crouched in 숨죽이기. */
  hidden = false;

  constructor(private scene: Phaser.Scene, layer: Phaser.GameObjects.Container, readonly id: string, rare: boolean, mirrored: boolean, feet: { x: number; y: number }) {
    this.sheet = sheets[id];
    this.forward = mirrored ? 1 : -1;
    this.home = { x: art(feet.x), y: art(feet.y) };
    this.sprite = scene.add.sprite(this.home.x, this.home.y, textureKey(id, rare), this.sheet.idle[0]);
    this.sprite.setOrigin(this.sheet.feet.x / this.sheet.frameWidth, this.sheet.feet.y / this.sheet.frameHeight);
    this.applyScale();
    // Shadows go to the back of the actors layer, so neither fighter's shade covers the other.
    this.shadow = scene.add.image(this.home.x, this.home.y, shadowTexture(scene, this.shadowHalfWidth())).setScale(ART).setAlpha(SHADOW_ALPHA);
    layer.addAt(this.shadow, 0);
    layer.add(this.sprite);
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.followShadow, this);
    this.step = Math.floor(Math.random() * this.sheet.idle.length);
    this.timer = scene.time.addEvent({ delay: this.sheet.idleMs, loop: true, startAt: Math.random() * this.sheet.idleMs, callback: () => this.tick() });
    this.render();
  }

  /** About 0.41 of the frame's width, measured from the reference screens (0.39–0.43 for all five shown). */
  private shadowHalfWidth(lift = 0): number {
    const shrink = Math.max(0.45, 1 - lift / art(45));
    return this.sheet.frameWidth * 0.41 * this.kx * shrink;
  }

  /** The shade stays on the ground: it follows the feet sideways and shrinks when they leave it. */
  private followShadow(): void {
    const sp = this.sprite;
    const lift = Math.max(0, this.home.y - sp.y);
    const key = shadowTexture(this.scene, this.shadowHalfWidth(lift));
    if (this.shadow.texture.key !== key) this.shadow.setTexture(key);
    this.shadow.setPosition(Math.round(sp.x / ART) * ART, this.home.y);
    this.shadow.setVisible(sp.visible && sp.alpha > 0.05);
    this.shadow.setAlpha(SHADOW_ALPHA * Math.min(1, sp.alpha));
  }

  get x(): number {
    return this.sprite.x;
  }

  /** Screen point at the middle of the body. */
  centre(): { x: number; y: number } {
    // Unmirrored, the frame's middle is (frameWidth/2 − feet.x) art pixels right of the feet.
    const dx = art(this.sheet.frameWidth / 2 - this.sheet.feet.x) * (this.forward === 1 ? -1 : 1);
    return { x: this.sprite.x + dx, y: this.sprite.y - art(this.sheet.frameHeight) * 0.45 * this.ky };
  }

  /** Height on screen in pixels. */
  get height(): number {
    return art(this.sheet.frameHeight);
  }

  /** Chunky scale, in whole art pixels: kx = 4/3 means 4× instead of 3×. */
  setChunkyScale(kx: number, ky: number): void {
    this.kx = kx;
    this.ky = ky;
    this.applyScale();
  }

  private applyScale(): void {
    const sx = Math.max(1, Math.round(ART * this.kx));
    const sy = Math.max(1, Math.round(ART * this.ky));
    this.sprite.setScale(this.forward === 1 ? -sx : sx, sy);
  }

  private tick(): void {
    if (this.paused) return;
    this.step = (this.step + 1) % this.sheet.idle.length;
    if (this.blinking > 0) this.blinking -= 1;
    else if (Math.random() < 0.06) this.blinking = 1 + (Math.random() < 0.3 ? 1 : 0);
    this.render();
  }

  private render(): void {
    if (this.hold !== undefined) this.sprite.setFrame(this.hold);
    else if (this.drooped) this.sprite.setFrame(this.sheet.blink[0]);
    else this.sprite.setFrame((this.blinking > 0 ? this.sheet.blink : this.sheet.idle)[this.step]);
  }

  /** Holds one frame (talk, blink…) until released with undefined. */
  pose(frame: number | undefined): void {
    this.hold = frame;
    this.render();
  }

  talk(on: boolean): void {
    this.pose(on && this.sheet.talk !== undefined ? this.sheet.talk : undefined);
  }

  /** Eyes shut for a moment. */
  blink(): void {
    this.blinking = 2;
    this.render();
  }

  /** Freezes the idle cycle (hit-stop). */
  freeze(on: boolean): void {
    this.paused = on;
  }

  flash(on: boolean): void {
    if (on) this.sprite.setTintFill(0xffffff);
    else this.sprite.clearTint();
  }

  /** Puts it back where it stands, at its normal size. */
  reset(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setPosition(this.home.x, this.home.y).setAngle(0).setAlpha(1).clearTint();
    this.setChunkyScale(1, 1);
    this.hold = undefined;
    this.drooped = false;
    this.hidden = false;
    this.paused = false;
    this.render();
  }

  destroy(): void {
    this.timer.remove();
    this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.followShadow, this);
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.destroy();
    this.shadow.destroy();
  }
}
