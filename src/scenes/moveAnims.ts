import Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { clock } from "../clock";
import type { FighterView } from "./fighterView";
import type { Fx } from "./fx";
import { art, type Stage } from "./stage";

/*
 * How each move looks and sounds. An attack reads as: wind-up, lunge, STOP, hit, settle.
 * Strong hits stop longer and shake more; weak ones get a dull thud and no shake.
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
  /** Called the moment the hit lands, after the stop: drains the bar. */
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

/** The x the attacker's sprite must reach for its front to sink `overlap` art pixels into the target's front. */
function contactX(a: FighterView, d: FighterView, overlap: number): number {
  const aFront = a.home.x + a.forward * art(a.sheet.feet.x);
  const dFront = d.home.x + d.forward * art(d.sheet.feet.x);
  return a.home.x + (dFront - aFront) + a.forward * art(overlap);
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
  const stop = { weak: 40, normal: 75, strong: 130 }[tier] + (hit.crit ? 40 : 0);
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
  await fx.tween(a.sprite, { x: a.home.x - f * art(back), y: a.home.y - art(lift) }, 120, "Quad.Out");
  playSfx("whoosh", 0.5);
  fx.dust(a.sprite.x, a.home.y, f, 6);
  const lunge = fx.tween(a.sprite, { x: contactX(a, d, overlap), y: a.home.y }, 90, "Quad.In");
  await clock.wait(40);
  fx.speedLines(a.sprite.x, a.home.y - art(10), art(a.sheet.frameHeight * 0.7), f);
  await lunge;
}

/** Back home with a little hop. */
async function goHome(ctx: AnimCtx, ms = 240): Promise<void> {
  const { a, fx } = ctx;
  void fx.tween(a.sprite, { y: a.home.y - art(4) }, ms / 2, "Quad.Out", { yoyo: true });
  await fx.tween(a.sprite, { x: a.home.x }, ms, "Quad.Out");
  a.sprite.y = a.home.y;
}

// ── the moves ────────────────────────────────────────────────────────────────

async function swat(ctx: AnimCtx): Promise<void> {
  const { a, fx } = ctx;
  a.talk(true);
  await windupAndLunge(ctx);
  playSfx("swish");
  await impact(ctx, (at, tier) => void fx.claws(at.x, at.y, a.forward, tier === "strong" ? 1.4 : tier === "weak" ? 0.7 : 1));
  a.talk(false);
  await goHome(ctx);
}

const MOVES: Record<string, (ctx: AnimCtx) => Promise<void>> = {
  swat,
};

export async function playMove(fx: string, ctx: AnimCtx): Promise<void> {
  const anim = MOVES[fx] ?? swat;
  await anim(ctx);
}
