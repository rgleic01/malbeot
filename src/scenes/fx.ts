import Phaser from "phaser";
import { clock } from "../clock";
import { ART, art } from "./stage";

/*
 * Small effects made from pixel squares and tweens: no image files. Everything snaps to the art
 * grid (3 screen pixels) so effects look drawn, not smeared, and everything runs on the shared
 * clock so holding Space speeds it up.
 */

const snap = (n: number) => Math.round(n / ART) * ART;

type Particle = {
  obj: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image;
  flutter?: number;
  x: number; y: number; vx: number; vy: number; ay: number; drag: number;
  life: number; age: number; fade: boolean; spin?: number; shrink?: boolean; size: number;
  wobble?: number; seed: number;
};

export class Fx {
  private particles: Particle[] = [];
  private last = clock.now;

  constructor(readonly scene: Phaser.Scene, readonly layer: Phaser.GameObjects.Container) {
    clock.onFrame((now) => {
      this.step(now - this.last);
      this.last = now;
    });
  }

  tween(targets: object | object[], props: Record<string, unknown>, ms: number, ease = "Quad.Out", extra: Partial<Phaser.Types.Tweens.TweenBuilderConfig> = {}): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({ targets, ...props, duration: ms, ease, onComplete: () => resolve(), ...extra } as Phaser.Types.Tweens.TweenBuilderConfig);
    });
  }

  /** One square of `size` art pixels. */
  pixel(x: number, y: number, size: number, color: number, layer = this.layer): Phaser.GameObjects.Rectangle {
    const r = this.scene.add.rectangle(snap(x), snap(y), size * ART, size * ART, color).setOrigin(0.5);
    layer.add(r);
    return r;
  }

  /** Throws pixel particles. Speeds in screen pixels per second. */
  spray(x: number, y: number, n: number, o: {
    colors: number[]; speed: [number, number]; angle?: [number, number]; life: [number, number]; size?: [number, number];
    gravity?: number; drag?: number; fade?: boolean; spread?: number; shrink?: boolean; wobble?: number; layer?: Phaser.GameObjects.Container;
  }): void {
    const [a0, a1] = o.angle ?? [0, Math.PI * 2];
    for (let i = 0; i < n; i++) {
      const ang = a0 + Math.random() * (a1 - a0);
      const sp = o.speed[0] + Math.random() * (o.speed[1] - o.speed[0]);
      const size = o.size ? Math.round(o.size[0] + Math.random() * (o.size[1] - o.size[0])) : 1;
      const sx = x + (Math.random() * 2 - 1) * (o.spread ?? 0);
      const sy = y + (Math.random() * 2 - 1) * (o.spread ?? 0);
      const obj = this.pixel(sx, sy, size, o.colors[Math.floor(Math.random() * o.colors.length)], o.layer);
      this.particles.push({
        obj, x: sx, y: sy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, ay: o.gravity ?? 0, drag: o.drag ?? 0,
        life: o.life[0] + Math.random() * (o.life[1] - o.life[0]), age: 0, fade: o.fade ?? true, size, shrink: o.shrink, wobble: o.wobble, seed: Math.random() * 10,
      });
    }
  }

  private step(dt: number): void {
    if (dt <= 0) return;
    const s = dt / 1000;
    this.particles = this.particles.filter((p) => {
      p.age += dt;
      if (p.age >= p.life || !p.obj.active) {
        p.obj.destroy();
        return false;
      }
      p.vx *= Math.max(0, 1 - p.drag * s);
      p.vy *= Math.max(0, 1 - p.drag * s);
      p.vy += p.ay * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      const wob = p.wobble ? Math.sin(p.age / 120 + p.seed) * p.wobble : 0;
      p.obj.setPosition(snap(p.x + wob), snap(p.y));
      const k = p.age / p.life;
      if (p.fade && k > 0.6) p.obj.setAlpha(1 - (k - 0.6) / 0.4);
      if (p.flutter && p.obj instanceof Phaser.GameObjects.Image) p.obj.setFlipX(Math.floor((p.age + p.seed * 100) / p.flutter) % 2 === 0);
      if (p.shrink && p.size > 1 && p.obj instanceof Phaser.GameObjects.Rectangle) {
        const size = Math.max(1, Math.round(p.size * (1 - k)));
        p.obj.setSize(size * ART, size * ART);
      }
      return true;
    });
  }

  /** An art-pixel image (a texture from textures.ts) at 3×. */
  image(key: string, x: number, y: number, layer = this.layer, scale = 1): Phaser.GameObjects.Image {
    const img = this.scene.add.image(snap(x), snap(y), key).setScale(ART * scale);
    layer.add(img);
    return img;
  }

  /** Throws image particles (leaves, petals, drops). */
  scatter(key: string, x: number, y: number, n: number, o: {
    speed: [number, number]; angle?: [number, number]; life: [number, number]; gravity?: number; drag?: number;
    spread?: number; wobble?: number; flutter?: number; fade?: boolean; layer?: Phaser.GameObjects.Container; scale?: number;
  }): void {
    const [a0, a1] = o.angle ?? [0, Math.PI * 2];
    for (let i = 0; i < n; i++) {
      const ang = a0 + Math.random() * (a1 - a0);
      const sp = o.speed[0] + Math.random() * (o.speed[1] - o.speed[0]);
      const sx = x + (Math.random() * 2 - 1) * (o.spread ?? 0);
      const sy = y + (Math.random() * 2 - 1) * (o.spread ?? 0);
      const obj = this.image(key, sx, sy, o.layer, o.scale ?? 1);
      this.particles.push({
        obj, x: sx, y: sy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, ay: o.gravity ?? 0, drag: o.drag ?? 0,
        life: o.life[0] + Math.random() * (o.life[1] - o.life[0]), age: 0, fade: o.fade ?? true, size: 1, wobble: o.wobble,
        flutter: o.flutter, seed: Math.random() * 10,
      });
    }
  }

  /** Flies an image from one point to another along an arc; resolves on arrival. Trail: a spray each frame. */
  async projectile(key: string, from: { x: number; y: number }, to: { x: number; y: number }, ms: number, arc: number, trail?: (x: number, y: number) => void): Promise<void> {
    const img = this.image(key, from.x, from.y);
    let flick = 0;
    await clock.animate(ms, (t) => {
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * arc;
      img.setPosition(snap(x), snap(y));
      if (++flick % 2 === 0) img.setFlipY(!img.flipY);
      trail?.(x, y);
    });
    img.destroy();
  }

  /** An impact star drawn in three steps (big, bigger, gone), no scaling. */
  async star(x: number, y: number, size: number, colors = [0xffffff, 0xffe08a]): Promise<void> {
    const g = this.scene.add.graphics();
    this.layer.add(g);
    const draw = (r: number, color: number, points = 8) => {
      g.clear();
      g.fillStyle(color, 1);
      const pts: Phaser.Geom.Point[] = [];
      for (let i = 0; i < points * 2; i++) {
        const rr = i % 2 === 0 ? r : r * 0.38;
        const ang = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        pts.push(new Phaser.Geom.Point(snap(x + Math.cos(ang) * rr), snap(y + Math.sin(ang) * rr)));
      }
      g.fillPoints(pts, true);
    };
    draw(size * 0.6, colors[0]);
    await clock.wait(33);
    draw(size, colors[1] ?? colors[0]);
    await clock.wait(50);
    draw(size * 1.15, colors[0], 8);
    g.setAlpha(0.5);
    await clock.wait(33);
    g.destroy();
  }

  /** A ring that grows in pixel steps and fades. */
  async ring(x: number, y: number, from: number, to: number, ms: number, color = 0xffffff, thick = 2): Promise<void> {
    const g = this.scene.add.graphics();
    this.layer.add(g);
    await clock.animate(ms, (t) => {
      const r = snap(from + (to - from) * t);
      g.clear();
      g.lineStyle(thick * ART, color, 1 - t);
      g.strokeCircle(snap(x), snap(y), r);
    });
    g.destroy();
  }

  /**
   * Claw marks: three diagonal streaks drawn stroke by stroke, then gone.
   * `dir` is the swat's direction (+1 to the right).
   */
  async claws(x: number, y: number, dir: 1 | -1, size = 1): Promise<void> {
    const g = this.scene.add.graphics();
    this.layer.add(g);
    const len = Math.round(22 * size);
    const marks = [-8, 0, 8].map((o) => Math.round(o * size));
    const paint = (progress: number, alpha: number) => {
      g.clear();
      for (const [m, off] of marks.entries()) {
        const n = Math.round(len * Math.min(1, progress * 1.6 - m * 0.25));
        for (let i = 0; i < n; i++) {
          // From top-back to bottom-front, slightly curved.
          const ax = (-len / 2 + i) * dir;
          const ay = -len / 2 + i + Math.round(Math.sin((i / len) * Math.PI) * 2 * size);
          const px = snap(x + (ax + off * dir * 0.5) * ART);
          const py = snap(y + (ay + off) * ART);
          const thick = i < 2 || i > len - 3 ? 1 : i < 5 || i > len - 6 ? 2 : 3;
          g.fillStyle(0x7a2a1a, alpha * 0.8);
          g.fillRect(px - ART, py, ART * (thick + 1), ART * thick);
          g.fillStyle(0xfff4d6, alpha);
          g.fillRect(px - ART, py - ART, ART * thick, ART * thick);
        }
      }
    };
    await clock.animate(70, (t) => paint(t, 1));
    await clock.wait(120);
    await clock.animate(140, (t) => paint(1, 1 - t));
    g.destroy();
  }

  /** Horizontal speed lines trailing behind something moving fast. */
  speedLines(x: number, y: number, h: number, dir: 1 | -1, n = 6): void {
    for (let i = 0; i < n; i++) {
      const len = 8 + Math.floor(Math.random() * 14);
      const r = this.scene.add.rectangle(snap(x - dir * (10 + Math.random() * 40)), snap(y - Math.random() * h), len * ART, ART, 0xfff4d6, 0.85).setOrigin(dir === 1 ? 1 : 0, 0.5);
      this.layer.add(r);
      void this.tween(r, { x: r.x - dir * art(10), alpha: 0 }, 160 + Math.random() * 80, "Quad.Out").then(() => r.destroy());
    }
  }

  /** A puff of dust at someone's feet. */
  dust(x: number, y: number, dir: 1 | -1, n = 8, strength = 1): void {
    this.spray(x, y - ART, n, { colors: [0xc8a878, 0xb39062, 0xe0c79a], speed: [60 * strength, 220 * strength], angle: dir === 1 ? [Math.PI * 0.9, Math.PI * 1.25] : [-Math.PI * 0.25, Math.PI * 0.1], life: [250, 500], drag: 4, gravity: 120, size: [1, 2] });
  }

  /** A full-screen white flash for really big hits. */
  async screenFlash(ms = 60, alpha = 0.5, color = 0xffffff): Promise<void> {
    const r = this.scene.add.rectangle(640, 360, 1400, 800, color, alpha).setDepth(50);
    await clock.wait(ms);
    await this.tween(r, { alpha: 0 }, 120);
    r.destroy();
  }
}
