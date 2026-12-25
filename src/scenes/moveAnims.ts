import Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { clock } from "../clock";
import type { FighterView } from "./fighterView";
import type { Fx } from "./fx";
import { ART, art, type Stage } from "./stage";

/*
 * How each move looks and sounds. An attack reads as: wind-up, lunge, STOP, hit, settle.
 * Strong hits stop longer and shake more; weak ones get a dull thud and no shake.
 * Each `fx` from moves.json has its own small, silly effect made of pixels and tweens.
 */

export type Hit = { damage: number; frac: number; crit: boolean; eff: number };
export type Tier = "weak" | "normal" | "strong";

export type AnimCtx = {
  scene: Phaser.Scene;
  stage: Stage;
  fx: Fx;
  a: FighterView;
  d: FighterView;
  hit?: Hit;
  /** Called the moment the hit lands (after the stop), or when a status move takes effect. */
  onImpact?: () => void;
  /** True in the giants' fight: every step shakes the ground. */
  giant?: boolean;
};

export function tierOf(hit: Hit): Tier {
  if (hit.crit || hit.eff > 1 || hit.frac >= 0.3) return "strong";
  if (hit.eff < 1 || hit.frac < 0.08) return "weak";
  return "normal";
}

const wait = (ms: number) => clock.wait(ms);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const snap = (n: number) => Math.round(n / ART) * ART;

/** The x the attacker's sprite must reach for its front to sink `overlap` art pixels into the target's front. */
function contactX(a: FighterView, d: FighterView, overlap: number): number {
  const aFront = a.home.x + a.forward * art(a.sheet.feet.x);
  const dFront = d.home.x + d.forward * art(d.sheet.feet.x);
  return a.home.x + (dFront - aFront) + a.forward * art(overlap);
}

/** Near the top of the head. */
function head(v: FighterView): { x: number; y: number } {
  const c = v.centre();
  return { x: c.x + v.forward * art(v.sheet.frameWidth * 0.12), y: v.sprite.y - v.height * 0.82 };
}

/** Roughly the mouth: front of the face. */
function mouth(v: FighterView): { x: number; y: number } {
  return { x: v.sprite.x + v.forward * art(v.sheet.feet.x * 0.75), y: v.sprite.y - v.height * 0.58 };
}

/** A giant's footstep: the ground thumps. */
function footstep(ctx: AnimCtx, power = 0.6): void {
  if (!ctx.giant) return;
  ctx.stage.stomp(art(2 + power * 3));
  ctx.stage.shake(6 + power * 10, 220, 1);
  playSfx("step", power);
}

function bringToFront(v: FighterView): void {
  (v.sprite.parentContainer as Phaser.GameObjects.Container | null)?.bringToTop(v.sprite);
}

/**
 * The moment of contact: freeze, white flash, the effect's own marks, shake scaled to damage,
 * knock-back, then the health bar drains.
 */
export async function impact(ctx: AnimCtx, marks: (at: { x: number; y: number }, tier: Tier) => void, push = 1): Promise<void> {
  const { a, d, stage, fx } = ctx;
  const hit = ctx.hit ?? { damage: 1, frac: 0.1, crit: false, eff: 1 };
  const tier = tierOf(hit);
  const at = d.centre();
  const big = ctx.giant ? 1.6 : 1;
  // STOP: both freeze on contact.
  a.freeze(true);
  d.freeze(true);
  d.flash(true);
  if (tier === "weak") playSfx("thud");
  else playSfx("hit", tier === "strong" ? 1 : 0.3 + hit.frac);
  if (hit.crit) playSfx("crit");
  marks(at, tier);
  if (tier !== "weak") void fx.star(at.x, at.y, (tier === "strong" ? 54 : 36) * big);
  let dim: Phaser.GameObjects.Rectangle | undefined;
  if (tier === "strong") {
    // Impact frame: the world goes dark for the stop, the two fighters stay lit.
    dim = ctx.scene.add.rectangle(640, 360, 1500, 900, 0x140c18, 0.55).setDepth(2.5);
    void fx.ring(at.x, at.y, 20, 140 * big, 260, 0xfff4d6);
    void stage.pushTo(-a.forward * 18 * big, -4, 70);
  }
  fx.spray(at.x, at.y, tier === "weak" ? 4 : tier === "strong" ? 22 : 12, {
    colors: [0xffffff, 0xfff4d6, 0xffe08a], speed: [180, tier === "strong" ? 620 : 420], life: [180, 380], drag: 5, size: [1, 2],
  });
  await wait(33); // two frames of white
  d.flash(false);
  const stop = { weak: 40, normal: 75, strong: 130 }[tier] + (hit.crit ? 40 : 0) + (ctx.giant ? 40 : 0);
  await wait(stop - 33);
  // Release: shake, knock-back, the bar drains.
  if (dim) void fx.tween(dim, { alpha: 0 }, 140).then(() => dim!.destroy());
  if (tier !== "weak") stage.shake(Math.min(tier === "strong" ? 24 : 14, (tier === "strong" ? 9 : 4) + hit.frac * 40) * big, tier === "strong" ? 380 : 240);
  a.freeze(false);
  d.freeze(false);
  ctx.onImpact?.();
  d.blink();
  const knock = art(tier === "weak" ? 2 : tier === "strong" ? 12 : 7) * push * a.forward;
  if (tier !== "weak") fx.dust(d.home.x, d.home.y, a.forward === 1 ? -1 : 1, tier === "strong" ? 12 : 6, tier === "strong" ? 1.5 : 1);
  await fx.tween(d.sprite, { x: d.home.x + knock }, tier === "strong" ? 90 : 70, "Quad.Out");
  if (tier === "strong") void stage.pushTo(0, 0, 320, "Sine.InOut");
  void fx.tween(d.sprite, { x: d.home.x }, 280, "Sine.InOut");
}

/** Wind-up back, lunge in; returns once the attacker is in contact. */
async function windupAndLunge(ctx: AnimCtx, overlap = 8, back = 7, lift = 2): Promise<void> {
  const { a, d, fx } = ctx;
  const f = a.forward;
  bringToFront(a);
  await fx.tween(a.sprite, { x: a.home.x - f * art(back), y: a.home.y - art(lift) }, 120, "Quad.Out");
  playSfx("whoosh", 0.5);
  footstep(ctx, 0.5);
  fx.dust(a.sprite.x, a.home.y, f, 6);
  const lunge = fx.tween(a.sprite, { x: contactX(a, d, overlap), y: a.home.y }, 90, "Quad.In");
  await wait(40);
  fx.speedLines(a.sprite.x, a.home.y - art(10), art(a.sheet.frameHeight * 0.7), f);
  await lunge;
}

/** Back home with a little hop. */
async function goHome(ctx: AnimCtx, ms = 240): Promise<void> {
  const { a, fx } = ctx;
  void fx.tween(a.sprite, { y: a.home.y - art(4) }, ms / 2, "Quad.Out", { yoyo: true });
  await fx.tween(a.sprite, { x: a.home.x }, ms, "Quad.Out");
  a.sprite.y = a.home.y;
  footstep(ctx, 0.4);
}

/** A little hop in place. */
async function hop(ctx: AnimCtx, v: FighterView, h = 5, ms = 200): Promise<void> {
  await ctx.fx.tween(v.sprite, { y: v.home.y - art(h) }, ms / 2, "Quad.Out", { yoyo: true });
  v.sprite.y = v.home.y;
}

/** Steps back a touch: for moves thrown from where you stand. */
async function rearBack(ctx: AnimCtx, back = 5): Promise<void> {
  await ctx.fx.tween(ctx.a.sprite, { x: ctx.a.home.x - ctx.a.forward * art(back), y: ctx.a.home.y - art(1) }, 120, "Quad.Out");
}

// ── attacks ──────────────────────────────────────────────────────────────────

async function swat(ctx: AnimCtx): Promise<void> {
  const { a, fx } = ctx;
  a.talk(true);
  await windupAndLunge(ctx);
  playSfx("swish");
  await impact(ctx, (at, tier) => void fx.claws(at.x, at.y, a.forward, tier === "strong" ? 1.4 : tier === "weak" ? 0.7 : 1));
  a.talk(false);
  await goHome(ctx);
}

/** Two rows of teeth snapping shut. */
async function chomp(ctx: AnimCtx, at: { x: number; y: number }, size: number): Promise<void> {
  const g = ctx.scene.add.graphics();
  ctx.fx.layer.add(g);
  const teeth = 5;
  const w = Math.round(6 * size);
  const span = teeth * w;
  const draw = (gap: number, alpha: number) => {
    g.clear();
    for (let i = 0; i < teeth; i++) {
      const x0 = snap(at.x + art(-span / 2 + i * w));
      for (const dir of [-1, 1]) {
        const base = snap(at.y + dir * art(gap));
        const tip = base - dir * art(w + 1);
        g.fillStyle(0x33252b, alpha);
        g.fillTriangle(x0 - ART, base + dir * ART, x0 + art(w) + ART, base + dir * ART, x0 + art(w / 2), tip - dir * ART);
        g.fillStyle(0xffffff, alpha);
        g.fillTriangle(x0, base, x0 + art(w), base, x0 + art(w / 2), tip);
      }
    }
  };
  await clock.animate(70, (t) => draw(Math.round(14 * size * (1 - t)) + 1, 1));
  playSfx("bite");
  await wait(130);
  await clock.animate(120, (t) => draw(1, 1 - t));
  g.destroy();
}

async function bite(ctx: AnimCtx): Promise<void> {
  const { a } = ctx;
  a.talk(true);
  await windupAndLunge(ctx, 10, 6, 3);
  await impact(ctx, (at, tier) => void chomp(ctx, at, tier === "strong" ? 1.3 : 1).then(() => chomp(ctx, { x: at.x + art(4) * a.forward, y: at.y + art(3) }, 0.8)));
  a.talk(false);
  await goHome(ctx);
}

async function bump(ctx: AnimCtx): Promise<void> {
  const { a } = ctx;
  await windupAndLunge(ctx, 4, 9, 6);
  playSfx("boing");
  // Belly first: squashed flat against the target.
  a.setChunkyScale(4 / 3, 2 / 3);
  await impact(ctx, () => undefined, 1.6);
  a.setChunkyScale(1, 4 / 3);
  playSfx("spring");
  await wait(90);
  a.setChunkyScale(4 / 3, 1);
  await wait(60);
  a.setChunkyScale(1, 1);
  await goHome(ctx, 300);
}

async function ember(ctx: AnimCtx): Promise<void> {
  const { a, d, fx } = ctx;
  a.talk(true);
  await rearBack(ctx);
  playSfx("ember");
  void fx.tween(a.sprite, { x: a.home.x + a.forward * art(4) }, 80, "Quad.Out");
  await fx.projectile("fireball", mouth(a), d.centre(), ctx.giant ? 320 : 260, ctx.giant ? 60 : 30, (x, y) => {
    if (Math.random() < 0.7) fx.spray(x, y, 1, { colors: [0xff9a3a, 0xd9542a, 0xffe08a], speed: [10, 60], life: [150, 320], gravity: -200 });
  });
  playSfx("fireball");
  await impact(ctx, (at, tier) => {
    fx.spray(at.x, at.y + art(6), tier === "strong" ? 40 : 22, { colors: [0xff9a3a, 0xd9542a, 0xffe08a, 0xa8321a], speed: [60, 300], angle: [-Math.PI * 0.95, -Math.PI * 0.05], life: [250, 600], gravity: -400, drag: 3, size: [1, 2] });
    // A smoky little puff on its head: singed.
    fx.spray(head(d).x, head(d).y, 6, { colors: [0x5a5a64, 0x7a7a84], speed: [10, 40], angle: [-Math.PI, 0], life: [500, 900], gravity: -60, size: [2, 3] });
  });
  a.talk(false);
  await fx.tween(a.sprite, { x: a.home.x, y: a.home.y }, 180, "Quad.Out");
}

/** One long diagonal cut, green at the edges. */
async function slash(ctx: AnimCtx, at: { x: number; y: number }, dir: 1 | -1, size: number): Promise<void> {
  const g = ctx.scene.add.graphics();
  ctx.fx.layer.add(g);
  const len = Math.round(44 * size);
  const draw = (n: number, alpha: number) => {
    g.clear();
    for (let i = 0; i < n; i++) {
      const x = snap(at.x + art((i - len / 2) * dir));
      const y = snap(at.y + art((len / 2 - i) * 0.55));
      const th = i < 4 || i > len - 5 ? 1 : 2;
      g.fillStyle(0x4c8a3c, alpha);
      g.fillRect(x - ART, y - ART * (th + 1), ART * 2, ART * (th * 2 + 2));
      g.fillStyle(0xf4ffe0, alpha);
      g.fillRect(x - ART, y - ART * th, ART * 2, ART * th * 2);
    }
  };
  await clock.animate(60, (t) => draw(Math.round(len * t), 1));
  await wait(160);
  await clock.animate(160, (t) => draw(len, 1 - t));
  g.destroy();
}

async function leaves(ctx: AnimCtx): Promise<void> {
  const { a, d, fx } = ctx;
  const f = a.forward;
  bringToFront(a);
  // Low and coiled…
  await fx.tween(a.sprite, { x: a.home.x - f * art(5), y: a.home.y + art(2) }, 140, "Quad.Out");
  await wait(60);
  // …then straight through and out the other side.
  playSfx("leaves");
  const startX = a.sprite.x;
  const past = d.home.x + f * art(d.sheet.frameWidth * 0.55 + 10);
  footstep(ctx, 0.5);
  await clock.animate(110, (t) => {
    a.sprite.x = startX + (past - startX) * t;
    a.sprite.y = a.home.y - Math.sin(t * Math.PI) * art(6);
    if (Math.random() < 0.8) fx.scatter("leaf", a.sprite.x, a.sprite.y - a.height * 0.4, 1, { speed: [20, 90], life: [400, 800], gravity: 120, drag: 2, flutter: 140, wobble: 6 });
  });
  a.sprite.y = a.home.y;
  fx.dust(a.sprite.x, a.home.y, f, 6);
  // The beat before the cut lands.
  await wait(170);
  await impact(ctx, (at, tier) => {
    void slash(ctx, at, f, tier === "strong" ? 1.4 : 1);
    fx.scatter("leaf", at.x, at.y, tier === "strong" ? 16 : 9, { speed: [80, 300], life: [500, 1000], gravity: 160, drag: 2, flutter: 120, wobble: 8 });
  });
  // Hop back over.
  await clock.animate(320, (t) => {
    a.sprite.x = past + (a.home.x - past) * t;
    a.sprite.y = a.home.y - Math.sin(t * Math.PI) * art(18);
  });
  a.sprite.setPosition(a.home.x, a.home.y);
  footstep(ctx, 0.4);
}

async function splash(ctx: AnimCtx): Promise<void> {
  const { a, d, fx } = ctx;
  a.talk(true);
  await rearBack(ctx, 4);
  playSfx("whoosh", 0.3);
  const big = a.sheet.frameHeight > 100;
  await fx.projectile("waterball", mouth(a), { x: d.centre().x, y: head(d).y }, big ? 360 : 400, big ? 80 : 130, (x, y) => {
    if (Math.random() < 0.5) fx.scatter("drop", x, y, 1, { speed: [0, 30], life: [200, 400], gravity: 500 });
  });
  playSfx("splash");
  await impact(ctx, (at, tier) => {
    fx.scatter("drop", at.x, head(d).y, tier === "strong" ? 26 : 16, { speed: [120, 380], angle: [-Math.PI * 0.95, -Math.PI * 0.05], life: [400, 800], gravity: 1100 });
  });
  a.talk(false);
  void fx.tween(a.sprite, { x: a.home.x, y: a.home.y }, 180, "Quad.Out");
  // Drenched: a blue tint and a few drips.
  d.sprite.setTint(0xb8dcff);
  for (let i = 0; i < 5; i++) {
    await wait(110);
    fx.scatter("drop", d.centre().x + rnd(-1, 1) * art(d.sheet.frameWidth * 0.3), d.sprite.y - d.height * rnd(0.2, 0.6), 1, { speed: [0, 10], angle: [Math.PI / 2, Math.PI / 2], life: [300, 500], gravity: 900 });
  }
  if (!d.drooped) d.sprite.clearTint();
}

async function wildfire(ctx: AnimCtx): Promise<void> {
  const { a, d, fx, stage } = ctx;
  a.talk(true);
  playSfx("roar");
  await rearBack(ctx, 6);
  stage.shake(6, 900, 0.3);
  // A wall of fire runs along the ground to the target.
  const from = a.home.x + a.forward * art(20);
  const to = d.home.x;
  const ground = (x: number) => a.home.y + (d.home.y - a.home.y) * ((x - a.home.x) / (d.home.x - a.home.x));
  await clock.animate(560, (t) => {
    const x = from + (to - from) * t;
    // The front: a burst of tall tongues.
    fx.spray(x, ground(x), 6, { colors: [0xff9a3a, 0xd9542a, 0xffe08a, 0xa8321a], speed: [200, 560], angle: [-Math.PI * 0.56, -Math.PI * 0.44], life: [350, 700], gravity: -200, drag: 2, size: [2, 4], spread: 9 });
    if (Math.random() < 0.6) fx.scatter("fireball", x, ground(x) - art(4), 1, { speed: [180, 320], angle: [-Math.PI * 0.53, -Math.PI * 0.47], life: [350, 550], gravity: -150 });
    // Behind it the grass keeps burning.
    for (let k = 0; k < 6; k++) {
      const bx = from + (x - from) * Math.random();
      fx.spray(bx, ground(bx), 1, { colors: [0xff9a3a, 0xd9542a, 0xffe08a], speed: [100, 300], angle: [-Math.PI * 0.55, -Math.PI * 0.45], life: [250, 500], gravity: -250, drag: 2, size: [2, 3] });
    }
  });
  playSfx("fireball");
  await impact(ctx, (at) => {
    fx.spray(at.x, d.home.y, 70, { colors: [0xff9a3a, 0xd9542a, 0xffe08a, 0xffffff], speed: [100, 500], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [300, 800], gravity: -350, drag: 2, size: [1, 3], spread: art(d.sheet.frameWidth * 0.3) });
  });
  // It keeps burning a moment.
  for (let i = 0; i < 6; i++) {
    fx.spray(d.centre().x, d.home.y, 8, { colors: [0xff9a3a, 0xd9542a, 0xffe08a], speed: [60, 220], angle: [-Math.PI * 0.7, -Math.PI * 0.3], life: [200, 500], gravity: -300, size: [1, 2], spread: art(d.sheet.frameWidth * 0.3) });
    await wait(60);
  }
  a.talk(false);
  await fx.tween(a.sprite, { x: a.home.x, y: a.home.y }, 200, "Quad.Out");
}

async function blossoms(ctx: AnimCtx): Promise<void> {
  const { a, d, fx } = ctx;
  await hop(ctx, a, 6, 220);
  footstep(ctx, 0.4);
  playSfx("sparkle");
  // Petals pour in and swirl round the target, tighter and faster, then burst.
  const c = d.centre();
  const start = a.centre();
  const petalScale = d.sheet.frameHeight > 120 ? 2 : 1;
  const petals = Array.from({ length: 56 }, (_, i) => ({
    img: fx.image("petal", start.x, start.y, fx.layer, petalScale),
    ang: (i / 56) * Math.PI * 2 * 3,
    r0: rnd(1.2, 2) * art(d.sheet.frameWidth * 0.5),
    delay: Math.random() * 0.35,
    flip: Math.random() * 200,
  }));
  await clock.animate(760, (t) => {
    for (const p of petals) {
      const k = Math.max(0, Math.min(1, (t - p.delay) / (1 - p.delay)));
      const r = p.r0 * (1 - k * 0.65);
      const ang = p.ang + k * 7;
      const ox = c.x + Math.cos(ang) * r;
      const oy = c.y + Math.sin(ang) * r * 0.55;
      const pull = Math.min(1, k * 2.2);
      p.img.setPosition(snap(start.x + (ox - start.x) * pull), snap(start.y + (oy - start.y) * pull));
      p.img.setVisible(k > 0);
      p.img.setFlipX(Math.floor((t * 1000 + p.flip) / 120) % 2 === 0);
    }
  });
  petals.forEach((p) => p.img.destroy());
  playSfx("sparkle");
  await impact(ctx, (at) => {
    fx.scatter("petal", at.x, at.y, 40, { speed: [120, 520], life: [500, 1100], gravity: 120, drag: 2.5, flutter: 110, wobble: 6, scale: petalScale });
  });
}

async function wave(ctx: AnimCtx): Promise<void> {
  const { a, d, fx, stage } = ctx;
  a.talk(true);
  playSfx("wave");
  await rearBack(ctx, 4);
  // The wave rises behind the attacker and rolls across the whole field.
  const scale = ART * 2;
  const img = ctx.scene.add.image(0, 0, "wave").setScale(scale).setOrigin(0.5, 1).setFlipX(a.forward === 1);
  stage.layers.front.add(img);
  const w = 150 * scale;
  const startX = a.home.x - a.forward * (w * 0.55);
  const endX = d.home.x + a.forward * (w * 0.15);
  const ground = 640;
  img.setPosition(startX, ground + 300);
  stage.shake(5, 1200, 0.4);
  await clock.animate(380, (t) => img.setPosition(snap(startX + (endX - startX) * 0.35 * t), snap(ground + 300 * (1 - t))));
  await clock.animate(300, (t) => {
    img.setPosition(snap(startX + (endX - startX) * (0.35 + 0.65 * t)), ground);
    if (Math.random() < 0.8) fx.scatter("drop", img.x + a.forward * w * 0.45, ground - 96 * scale * 0.7, 2, { speed: [80, 260], angle: [-Math.PI * 0.8, -Math.PI * 0.2], life: [400, 700], gravity: 1000 });
  });
  playSfx("splash");
  await impact(ctx, (at) => {
    fx.scatter("drop", at.x, at.y, 40, { speed: [150, 520], angle: [-Math.PI * 0.95, -Math.PI * 0.05], life: [500, 900], gravity: 1100 });
  }, 1.4);
  a.talk(false);
  void fx.tween(a.sprite, { x: a.home.x, y: a.home.y }, 220, "Quad.Out");
  await fx.tween(img, { y: ground + 360, alpha: 0.2 }, 420, "Quad.In");
  img.destroy();
  d.sprite.setTint(0xb8dcff);
  await wait(300);
  if (!d.drooped) d.sprite.clearTint();
}

// ── moves that change something rather than hit ─────────────────────────────

async function puffUp(ctx: AnimCtx): Promise<void> {
  const { a, fx } = ctx;
  const max = a.sheet.frameHeight > 120 ? 4 / 3 : 5 / 3;
  playSfx("puff");
  await hop(ctx, a, 2, 120);
  a.setChunkyScale(4 / 3, 4 / 3);
  await wait(170);
  if (max > 4 / 3) {
    a.setChunkyScale(5 / 3, 5 / 3);
    await wait(120);
  }
  // Very pleased with itself.
  const top = a.sprite.y - a.height * max;
  fx.spray(a.centre().x, top, 10, { colors: [0xffffff, 0xffe08a], speed: [60, 160], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [300, 600], drag: 3, size: [1, 2] });
  ctx.onImpact?.();
  a.blink();
  await wait(520);
  // Pfft.
  playSfx("spring");
  a.setChunkyScale(4 / 3, 4 / 3);
  fx.spray(a.home.x - a.forward * art(a.sheet.frameWidth * 0.3), a.home.y - a.height * 0.5, 8, { colors: [0xffffff, 0xd8e8f0], speed: [80, 200], angle: a.forward === 1 ? [Math.PI * 0.8, Math.PI * 1.2] : [-Math.PI * 0.2, Math.PI * 0.2], life: [200, 400], drag: 4 });
  await wait(70);
  a.setChunkyScale(1, 1);
  await hop(ctx, a, 3, 140);
}

async function shout(ctx: AnimCtx): Promise<void> {
  const { a, d, fx } = ctx;
  a.talk(true);
  await rearBack(ctx, 3);
  playSfx("shout");
  const m = mouth(a);
  const g = ctx.scene.add.graphics();
  fx.layer.add(g);
  // Shout rings rolling towards the target, and little strokes round the head.
  await clock.animate(620, (t) => {
    g.clear();
    for (let k = 0; k < 3; k++) {
      const tk = t * 1.6 - k * 0.25;
      if (tk < 0 || tk > 1) continue;
      const r = art(12 + tk * 70);
      g.lineStyle(ART * 3, 0xfff4d6, 1 - tk * 0.8);
      const cx = m.x + a.forward * art(tk * 70);
      g.beginPath();
      g.arc(snap(cx), snap(m.y), snap(r), a.forward === 1 ? -0.7 : Math.PI - 0.7, a.forward === 1 ? 0.7 : Math.PI + 0.7);
      g.strokePath();
    }
    if (Math.floor(t * 12) % 2 === 0) {
      const h = head(a);
      g.lineStyle(ART, 0xfff4d6, 1);
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI / 2 + (i - 2) * 0.45;
        g.lineBetween(h.x + Math.cos(ang) * art(14), h.y + Math.sin(ang) * art(14), h.x + Math.cos(ang) * art(20), h.y + Math.sin(ang) * art(20));
      }
    }
    // The target shrinks back and trembles.
    const back = t > 0.3 ? Math.min(1, (t - 0.3) * 5) * art(5) * a.forward : 0;
    d.sprite.x = d.home.x + back + (t > 0.3 ? (Math.floor(t * 40) % 2 === 0 ? ART : -ART) : 0);
  });
  g.destroy();
  void fx.tween(d.sprite, { x: d.home.x }, 300, "Sine.InOut");
  ctx.onImpact?.();
  const h = head(d);
  fx.scatter("sweat", h.x - d.forward * art(8), h.y, 1, { speed: [30, 60], angle: [-Math.PI * 0.6, -Math.PI * 0.4], life: [500, 700], gravity: 300 });
  a.talk(false);
  await fx.tween(a.sprite, { x: a.home.x, y: a.home.y }, 160, "Quad.Out");
  await wait(250);
}

async function crouch(ctx: AnimCtx): Promise<void> {
  const { a, fx } = ctx;
  playSfx("crouch");
  await fx.tween(a.sprite, { y: a.home.y + art(3), alpha: 0.5 }, 320, "Sine.Out");
  a.hidden = true;
  ctx.onImpact?.();
  // Everything goes quiet: a couple of leaves drift down.
  const c = a.centre();
  fx.scatter("leaf", c.x, c.y - a.height * 0.7, 3, { speed: [5, 30], angle: [Math.PI * 0.3, Math.PI * 0.7], life: [900, 1300], gravity: 40, flutter: 200, wobble: 10 });
  await wait(500);
}

/** Springs out of 숨죽이기 before the ambush attack. */
export async function springOut(ctx: { fx: Fx; a: FighterView }): Promise<void> {
  const { a, fx } = ctx;
  a.hidden = false;
  playSfx("hop");
  await fx.tween(a.sprite, { y: a.home.y - art(10), alpha: 1 }, 120, "Quad.Out");
  await fx.tween(a.sprite, { y: a.home.y }, 100, "Quad.In");
}

async function glare(ctx: AnimCtx): Promise<void> {
  const { a, d, fx } = ctx;
  const dim = ctx.scene.add.rectangle(640, 360, 1500, 900, 0x140c18, 0).setDepth(2.5);
  await fx.tween(dim, { fillAlpha: 0.45 }, 200);
  playSfx("glare");
  // Two hard little beams from the eyes.
  const g = ctx.scene.add.graphics();
  fx.layer.add(g);
  const from = head(a);
  const to = head(d);
  await clock.animate(260, (t) => {
    g.clear();
    for (const dy of [-art(2), art(2)]) {
      g.lineStyle(ART, 0xffe08a, 1);
      g.lineBetween(from.x, from.y + art(6) + dy, from.x + (to.x - from.x) * t, from.y + art(6) + dy + (to.y - from.y) * t);
    }
  });
  await wait(120);
  g.destroy();
  // It can't hold the stare: it turns away.
  ctx.onImpact?.();
  d.sprite.scaleX *= -1;
  fx.scatter("sweat", to.x, to.y, 2, { speed: [40, 90], angle: [-Math.PI * 0.8, -Math.PI * 0.2], life: [500, 700], gravity: 400 });
  await wait(650);
  d.sprite.scaleX *= -1;
  await fx.tween(dim, { fillAlpha: 0 }, 200);
  dim.destroy();
}

async function sleep(ctx: AnimCtx): Promise<void> {
  const { a, fx } = ctx;
  a.pose(a.sheet.blink[0]);
  await fx.tween(a.sprite, { y: a.home.y + art(2) }, 250, "Sine.Out");
  playSfx("snore");
  for (let i = 0; i < 3; i++) {
    const h = head(a);
    fx.scatter("zee", h.x + a.forward * art(8 + i * 3), h.y - art(6), 1, { speed: [70, 90], angle: [-Math.PI * 0.62, -Math.PI * 0.55], life: [1000, 1000], wobble: 9, scale: i === 2 ? 2 : 1 + (i === 1 ? 1 : 0) });
    await wait(260);
  }
  playSfx("heal");
  ctx.onImpact?.();
  const c = a.centre();
  fx.spray(c.x, a.home.y, 24, { colors: [0x9be08a, 0xffffff, 0x5aa84a], speed: [60, 160], angle: [-Math.PI * 0.6, -Math.PI * 0.4], life: [500, 900], gravity: -80, spread: art(a.sheet.frameWidth * 0.3) });
  await wait(450);
  a.pose(undefined);
  a.sprite.y = a.home.y;
  playSfx("hop");
  await hop(ctx, a, 6, 220);
}

async function daydream(ctx: AnimCtx): Promise<void> {
  const { a, fx } = ctx;
  a.talk(true);
  playSfx("dream");
  const h = head(a);
  const side = a.forward;
  const parts: Phaser.GameObjects.Image[] = [];
  // Little bubbles rising from the head, then the cloud.
  for (let i = 0; i < 2; i++) {
    parts.push(fx.image("bubble", h.x + side * art(3 + i * 6), h.y - art(3 + i * 7)));
    await wait(130);
  }
  const cx = h.x + side * art(26);
  const cy = h.y - art(26);
  const cloud = fx.image("cloud", cx, cy);
  parts.push(cloud);
  await wait(90);
  // Lunch, at double size, bobbing in the cloud.
  const fish = ctx.scene.add.image(snap(cx), snap(cy), "fish").setScale(ART * 2).setFlipX(side === 1);
  fx.layer.add(fish);
  fx.scatter("heart", cx + side * art(16), cy - art(8), 3, { speed: [20, 50], angle: [-Math.PI * 0.8, -Math.PI * 0.2], life: [700, 1000], gravity: -20, wobble: 5 });
  await clock.animate(1000, (t) => {
    fish.y = snap(cy + Math.sin(t * Math.PI * 4) * art(1.5));
    fish.x = snap(cx + Math.sin(t * Math.PI * 2) * art(2));
    if (Math.floor(t * 10) % 5 === 0) a.blink();
  });
  ctx.onImpact?.();
  // Pop.
  playSfx("hop");
  fx.spray(cx, cy, 18, { colors: [0xffffff, 0xffb35a, 0xe8743a], speed: [60, 220], life: [200, 450], drag: 4, size: [1, 2] });
  fish.destroy();
  parts.forEach((b) => b.destroy());
  a.talk(false);
  await wait(200);
}

const MOVES: Record<string, (ctx: AnimCtx) => Promise<void>> = {
  swat, bite, bump, ember, leaves, splash, wildfire, blossoms, wave,
  "puff-up": puffUp, shout, crouch, glare, sleep, daydream,
};

export const FX_NAMES = Object.keys(MOVES);

export async function playMove(fx: string, ctx: AnimCtx): Promise<void> {
  const anim = MOVES[fx] ?? swat;
  await anim(ctx);
}

/** Worn out: sits down slowly and droops. It never dies or vanishes. */
export async function faint(fx: Fx, v: FighterView): Promise<void> {
  playSfx("faint");
  v.drooped = true;
  v.blink();
  await fx.tween(v.sprite, { y: v.home.y + art(4) }, 900, "Sine.InOut");
  v.sprite.setTint(0xa8a0b0);
  fx.spray(head(v).x, head(v).y, 4, { colors: [0xffffff, 0xd8e8f0], speed: [20, 50], angle: [-Math.PI * 0.7, -Math.PI * 0.3], life: [500, 800], gravity: -30, size: [1, 2] });
}

/** A small flicker of fire on a burned spirit. */
export function burnFlicker(fx: Fx, v: FighterView): void {
  const c = v.centre();
  fx.spray(c.x + rnd(-1, 1) * art(v.sheet.frameWidth * 0.25), v.sprite.y - v.height * rnd(0.1, 0.5), 2, { colors: [0xff9a3a, 0xd9542a, 0xffe08a], speed: [20, 60], angle: [-Math.PI * 0.6, -Math.PI * 0.4], life: [250, 450], gravity: -150 });
}
