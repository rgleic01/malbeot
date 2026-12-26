/*
 * Growing up (자라다), plan 03 step 4: this plan's `swat`. docs/reference/clip-evolution.mp4 has the feel.
 * "어? …이상하다…". The world goes quiet, the spirit turns to light, rays turn slowly behind it, and the outline
 * changes shape in steps, slow then quick. A held breath. Then a flash, the new form lands and the ground jumps.
 * Esc while it is changing: "그대로 있어!", and it settles back as it was.
 */
import Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { clock } from "../clock";
import { spirits } from "../rules/content";
import { bi } from "../ui/lang";
import { forestScript } from "../world/forestContent";
import type { Director, Key } from "./director";
import { FighterView } from "./fighterView";
import type { Fx } from "./fx";
import { art, ART, type Stage } from "./stage";

export type GrowHost = {
  scene: Phaser.Scene;
  stage: Stage;
  fx: Fx;
  director: Director;
  ui: HTMLElement;
  pv: FighterView;
  feet: { x: number; y: number };
  rare: boolean;
  /** Everything else goes quiet: the rival fades, the plates and tips go. on=false brings back what should come back. */
  quiet(on: boolean): void;
  setKeys(h: ((k: Key) => void) | undefined): void;
};

const G = forestScript.grow;
const LIGHT = 0xfff4d6;
/** Gaps between the shape changes, in ms: slow at first, then quicker and quicker. */
const STEPS = [520, 440, 380, 320, 270, 230, 195, 165, 140, 120, 104, 90, 78, 68, 60, 54, 48, 44, 40, 38, 36, 34];

/** Rays drawn in art pixels (so they stay chunky), cached. */
function raysTexture(scene: Phaser.Scene): string {
  const key = "grow-rays";
  if (scene.textures.exists(key)) return key;
  const R = 90;
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff, 1);
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = 0.11;
    g.fillTriangle(R, R, R + Math.cos(a - w) * R, R + Math.sin(a - w) * R, R + Math.cos(a + w) * R, R + Math.sin(a + w) * R);
  }
  g.generateTexture(key, R * 2, R * 2);
  g.destroy();
  return key;
}

/**
 * Plays the change from the spirit shown in `pv` to `to`. Resolves with the new view (pv is destroyed), or null if the
 * player said "그대로 있어!" (pv is back as it was).
 */
export async function playGrow(h: GrowHost, to: string): Promise<FighterView | null> {
  const { scene, stage, fx, pv } = h;
  const layer = stage.layers.actors;
  const A = { A: spirits[pv.id].ko };

  await h.director.message(G.odd, A, 500);

  // The world goes quiet.
  const veil = scene.add.rectangle(-200, -200, 1680, 1120, 0x0e0c18, 0).setOrigin(0);
  layer.addAt(veil, 0);
  scene.tweens.add({ targets: veil, fillAlpha: 0.62, duration: 700 });
  scene.tweens.add({ targets: stage.layers.front, alpha: 0.3, duration: 700 });
  h.quiet(true);
  document.body.classList.add("growing");
  pv.freeze(true);
  pv.reset();
  pv.freeze(true);

  // It turns to light, from the feet up: a quick fill, then the rays.
  await clock.wait(500);
  pv.sprite.setTintFill(LIGHT);
  playSfx("heal", 0.6);
  const c = pv.centre();
  const rays = scene.add.image(c.x, c.y, raysTexture(scene)).setScale(ART).setAlpha(0).setTint(LIGHT);
  layer.addAt(rays, 1);
  scene.tweens.add({ targets: rays, alpha: 0.32, duration: 900 });
  const spin = scene.tweens.add({ targets: rays, angle: 360, duration: 9000, repeat: -1 });

  // The new shape waits, hidden, on the same feet.
  const nv = new FighterView(scene, layer, to, h.rare, true, h.feet);
  nv.freeze(true);
  nv.sprite.setTintFill(LIGHT).setVisible(false);

  // "그대로 있어!" while it changes.
  const hint = document.createElement("div");
  hint.className = "grow-stay";
  hint.innerHTML = `<b>Esc</b> ${bi(G.stayHint)}`;
  h.ui.append(hint);
  let stop = false;
  h.setKeys((k) => {
    if (k.code === "Escape" || k.code === "Backspace") stop = true;
  });

  // The outline changes shape in steps.
  let showingNew = false;
  for (let i = 0; i < STEPS.length && !stop; i++) {
    showingNew = !showingNew;
    pv.sprite.setVisible(!showingNew);
    nv.sprite.setVisible(showingNew);
    if (i % 3 === 0) playSfx("sparkle", 0.5);
    const at = showingNew ? nv.centre() : pv.centre();
    fx.spray(at.x, at.y, 3 + Math.floor(i / 4), { colors: [LIGHT, 0xffe08a, 0xffffff], speed: [30, 140], life: [300, 700], spread: art(14), size: [1, 2], drag: 2, gravity: -40 });
    rays.setScale(ART * (1 + i * 0.03));
    await clock.wait(STEPS[i]);
  }
  h.setKeys(undefined);
  hint.remove();

  const lift = () => {
    spin.stop();
    scene.tweens.add({ targets: rays, alpha: 0, duration: 400, onComplete: () => rays.destroy() });
    scene.tweens.add({ targets: veil, fillAlpha: 0, duration: 600, onComplete: () => veil.destroy() });
    scene.tweens.add({ targets: stage.layers.front, alpha: 1, duration: 600 });
    document.body.classList.remove("growing");
    h.quiet(false);
  };

  if (stop) {
    // It settles back as it was.
    nv.destroy();
    pv.sprite.setVisible(true);
    await h.director.message(G.stayHint, undefined, 300);
    pv.sprite.clearTint();
    pv.freeze(false);
    lift();
    playSfx("back");
    await h.director.message(G.stayed, A, 700);
    return null;
  }

  // A held breath: the new outline, still.
  pv.sprite.setVisible(false);
  nv.sprite.setVisible(true);
  spin.pause();
  await clock.wait(650);

  // Flash, and it lands.
  pv.destroy();
  void fx.screenFlash(90, 0.85, LIGHT);
  nv.sprite.clearTint();
  nv.sprite.y = nv.home.y - art(10);
  lift();
  await fx.tween(nv.sprite, { y: nv.home.y }, 170, "Quad.In");
  playSfx("step");
  stage.shake(art(3), 260, 1);
  fx.spray(nv.home.x, nv.home.y - ART, 18, { colors: [0xc8a878, 0xb39062, 0xe0c79a], speed: [60, 220], angle: [Math.PI, Math.PI * 2], life: [250, 520], drag: 4, gravity: 160, size: [1, 2], spread: art(16) });
  nv.freeze(false);
  playSfx("levelUp");
  await clock.wait(250);
  return nv;
}
