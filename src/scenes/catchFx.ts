/*
 * The catch: the best moment in plan 02. The paper slides out along the ground, the world goes quiet, you hear the
 * name and pick it from three spellings. Then the name writes itself on the paper, one syllable, one drum beat, one
 * breath at a time, and the spirit leans closer each time. On the last, it steps onto the paper and becomes a drawing
 * of itself. If it breaks free, the ink runs. Nothing is thrown, and nothing wobbles three times.
 */
import Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { clock } from "../clock";
import { spirits, type Line } from "../rules/content";
import type { Rng } from "../rules/engine";
import type { Hud, MoveSlot } from "../ui/hud";
import { bi } from "../ui/lang";
import { forestScript } from "../world/forestContent";
import type { Director, Key } from "./director";
import type { FighterView } from "./fighterView";
import type { Fx } from "./fx";
import { art, ART, type Stage } from "./stage";
import { textureKey } from "./fighterView";

export type CatchHost = {
  scene: Phaser.Scene;
  stage: Stage;
  fx: Fx;
  hud: Hud;
  director: Director;
  ui: HTMLElement;
  pv: FighterView;
  rv: FighterView;
  id: string;
  rare: boolean;
  rng: Rng;
  setKeys(h: ((k: Key) => void) | undefined): void;
  /** Decides the catch once the name is picked: true if it holds. */
  decide(rightName: boolean): boolean;
};

const C = forestScript.catch as Record<"lay" | "which" | "right" | "wrong" | "caught", Line> & { free: Line[] };
/** The paper on the ground, in art pixels: between the two spirits, a little in front. */
const PAPER = { x: 224, y: 178, w: 66, h: 15 };
const INK = 0x241c30;

/** Plays the whole catch. Resolves true if the spirit is now yours. */
export async function playCatch(h: CatchHost): Promise<boolean> {
  const { scene, hud, rv, pv } = h;
  const name = spirits[h.id].ko;
  const B = { B: name };

  // 1. The paper slides out from your side along the ground.
  await h.director.message(C.lay, B, 200);
  const paper = paperTexture(scene);
  const sheet = scene.add.image(art(pv.home.x / ART + 20), art(PAPER.y), paper).setScale(ART).setOrigin(0.5, 0.5).setAlpha(0);
  h.stage.layers.actors.addAt(sheet, 1);
  playSfx("paper");
  scene.tweens.add({ targets: sheet, alpha: 1, duration: 120 });
  await h.fx.tween(sheet, { x: art(PAPER.x) }, 520, "Cubic.Out");

  // 2. The world goes quiet: everything but the paper and the spirit dims, the name plate goes.
  const quiet = quietDown(h);
  hud.showPlate(false);
  await clock.wait(450);

  // 3. You hear its name, and pick it from three spellings.
  const right = await pickName(h);
  if (right) {
    playSfx("readRight");
    void h.fx.tween(rv.sprite, { y: rv.home.y - art(4) }, 110, "Quad.Out", { yoyo: true });
    await h.director.message(C.right, B, 500);
  } else {
    // Never punished: a head tilt, nothing more.
    playSfx("blip");
    await h.director.message(C.wrong, B, 500);
  }
  hud.clearRight();
  // Only the paper and the spirit now.
  hud.showPanel(false);
  const holds = h.decide(right);

  // 4. The name, written one syllable at a time.
  const syllables = [...name];
  const n = syllables.length;
  // If it will break free, it does so late more often than early: "so close!" should happen.
  const breakAt = holds ? -1 : n - 1 - Math.floor(h.rng() ** 2 * n);
  const words = writingOverlay(h.ui, sheet);
  const leanTo = (i: number) => rv.home.x + (art(PAPER.x + 14) - rv.home.x) * ((i + 1) / (n + 1));
  for (let i = 0; i < n; i++) {
    // A held breath before the last one.
    if (i === n - 1) await clock.wait(380);
    playSfx("drum", Math.min(1, 0.3 + i * 0.18));
    h.stage.stomp(art(i === n - 1 ? 1 : 0.5));
    words.write(syllables[i]);
    if (i === breakAt) {
      await clock.wait(260);
      await breakFree(h, words, sheet, quiet, i === n - 1);
      return false;
    }
    await clock.wait(120);
    // It leans closer: a step toward the paper, head dipping.
    await h.fx.tween(rv.sprite, { x: leanTo(i), y: rv.home.y + art(1) }, 260, "Sine.InOut");
    rv.sprite.y = rv.home.y;
    await clock.wait(90);
    playSfx("breath");
    await clock.wait(480);
  }

  // 5. It steps onto the paper and becomes a drawing of itself.
  await becomeDrawing(h, sheet, words);
  quiet.lift();
  hud.showPanel(true);
  playSfx("drawn");
  await h.director.message(C.caught, B, 700);
  words.remove();
  return true;
}

// ── pieces ─────────────────────────────────────────────────────────────────

/** The charm, lying on the ground: yellow paper, a cinnabar border, a little shade underneath. */
function paperTexture(scene: Phaser.Scene): string {
  const key = "charm-paper";
  if (scene.textures.exists(key)) return key;
  const { w, h } = PAPER;
  const c = scene.textures.createCanvas(key, w, h + 1)!;
  const g = c.getContext();
  g.fillStyle = "rgba(20,14,30,0.35)";
  g.fillRect(1, h - 1, w - 1, 2);
  // Seen from above at an angle: the far edge is a little narrower.
  for (let y = 0; y < h; y++) {
    const inset = Math.round((1 - y / (h - 1)) * 2);
    g.fillStyle = y === 0 ? "#f6dc8a" : y > h - 3 ? "#cfa648" : "#e8c35e";
    g.fillRect(inset, y, w - inset * 2, 1);
  }
  g.fillStyle = "#a8281c";
  for (let y = 1; y < h - 1; y++) {
    const inset = Math.round((1 - y / (h - 1)) * 2);
    g.fillRect(inset + 2, y, 1, 1);
    g.fillRect(w - inset - 3, y, 1, 1);
  }
  g.fillRect(4, 1, w - 8, 1);
  g.fillRect(3, h - 3, w - 6, 1);
  // Fibres in the paper.
  g.fillStyle = "rgba(160,110,40,0.35)";
  for (let i = 0; i < 26; i++) g.fillRect(4 + Math.floor(Math.random() * (w - 8)), 3 + Math.floor(Math.random() * (h - 7)), 1 + Math.floor(Math.random() * 2), 1);
  c.refresh();
  return key;
}

type Quiet = { lift(): void };

/** Dims the world: a dark veil behind the actors, the front grass and your spirit darker. */
function quietDown(h: CatchHost): Quiet {
  const { scene, stage, pv } = h;
  const veil = scene.add.rectangle(-200, -200, 1280 + 400, 720 + 400, 0x0e0c18, 0).setOrigin(0);
  stage.layers.actors.addAt(veil, 0);
  scene.tweens.add({ targets: veil, fillAlpha: 0.5, duration: 500 });
  scene.tweens.add({ targets: stage.layers.front, alpha: 0.35, duration: 500 });
  pv.sprite.setTint(0x6c6878);
  return {
    lift() {
      scene.tweens.add({ targets: veil, fillAlpha: 0, duration: 500, onComplete: () => veil.destroy() });
      scene.tweens.add({ targets: stage.layers.front, alpha: 1, duration: 500 });
      pv.sprite.clearTint();
    },
  };
}

/** Says the name and offers three spellings (keys 1–3, R hears it again). True if the right one was picked. Growing up uses it too. */
export function pickName(h: Pick<CatchHost, "id" | "rng" | "director" | "hud" | "setKeys">, question: Line = C.which): Promise<boolean> {
  const name = spirits[h.id].ko;
  const options = shuffle([...(spirits[h.id].spellings ?? [name])], h.rng);
  if (!options.includes(name)) options[0] = name;
  void h.director.say(name, "clue");
  const slots: MoveSlot[] = options.map((o) => ({ id: o, line: { ko: o, en: "" }, state: "ok", hint: "Which name did you hear? R hears it again." }));
  while (slots.length < 4) slots.push({ id: "", line: { ko: "", en: "" }, state: "empty" });
  return new Promise((resolve) => {
    h.hud.bubble(bi(question), { x: 470, y: 120 });
    {
      let cursor = 0;
      h.hud.showMoves(slots, cursor);
      const pick = (i: number) => {
        if (i >= options.length) return;
        playSfx("pick");
        h.setKeys(undefined);
        h.hud.onMoveClick = h.hud.onMoveHover = undefined;
        h.hud.bubble(null);
        resolve(options[i] === name);
      };
      h.hud.onMoveClick = pick;
      h.hud.onMoveHover = (i) => {
        if (i < options.length && i !== cursor) (cursor = i), h.hud.selectMove(i);
      };
      h.setKeys((k) => {
        const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[k.code];
        if (n !== undefined) return pick(n);
        const move = (dx: number, dy: number) => {
          let next = (Math.floor(cursor / 2) + dy + 2) % 2 * 2 + ((cursor % 2) + dx + 2) % 2;
          if (next >= options.length) next = cursor;
          if (next !== cursor) playSfx("move");
          cursor = next;
          h.hud.selectMove(cursor);
        };
        if (k.code === "ArrowLeft" || k.code === "KeyA") move(-1, 0);
        else if (k.code === "ArrowRight" || k.code === "KeyD") move(1, 0);
        else if (k.code === "ArrowUp" || k.code === "KeyW") move(0, -1);
        else if (k.code === "ArrowDown" || k.code === "KeyS") move(0, 1);
        else if (k.code === "Enter" || k.code === "NumpadEnter" || k.code === "Space") pick(cursor);
      });
    }
  });
}

type Writing = { write(s: string): void; run(): void; root: HTMLElement; remove(): void };

/** The syllables on the paper: brush ink in Noto Sans KR, upright so they can be read, over the paper's middle. */
function writingOverlay(ui: HTMLElement, sheet: Phaser.GameObjects.Image): Writing {
  const root = document.createElement("div");
  root.className = "charm-words";
  root.style.left = `${Math.round(sheet.x)}px`;
  root.style.top = `${Math.round(sheet.y)}px`;
  ui.append(root);
  return {
    root,
    write(s: string) {
      const span = document.createElement("span");
      span.className = "syl";
      span.textContent = s;
      root.append(span);
    },
    run() {
      root.classList.add("run");
    },
    remove() {
      root.classList.add("gone");
      window.setTimeout(() => root.remove(), 600);
    },
  };
}

/** It breaks free: it springs back to its place, the ink runs, the paper is spent. */
async function breakFree(h: CatchHost, words: Writing, sheet: Phaser.GameObjects.Image, quiet: Quiet, nearly: boolean): Promise<void> {
  const { rv } = h;
  playSfx("inkRun");
  words.run();
  void h.fx.tween(rv.sprite, { x: rv.home.x, y: rv.home.y - art(6) }, 180, "Quad.Out").then(() => h.fx.tween(rv.sprite, { y: rv.home.y }, 140, "Quad.In"));
  h.fx.dust(rv.home.x, rv.home.y, 1, 6);
  await clock.wait(500);
  quiet.lift();
  h.hud.showPanel(true);
  h.hud.showPlate(true);
  const free = C.free as Line[];
  await h.director.message(nearly ? free[1] : free[0], { B: spirits[h.id].ko }, 700);
  h.scene.tweens.add({ targets: sheet, alpha: 0, duration: 500, onComplete: () => sheet.destroy() });
  words.remove();
}

/** Steps onto the paper, flashes, turns to ink lines, and settles into the paper as a small drawing. */
async function becomeDrawing(h: CatchHost, sheet: Phaser.GameObjects.Image, words: Writing): Promise<void> {
  const { scene, rv, fx } = h;
  await clock.wait(250);
  // One step up onto the paper.
  await fx.tween(rv.sprite, { x: art(PAPER.x + 6), y: rv.home.y - art(5) }, 200, "Quad.Out");
  await fx.tween(rv.sprite, { y: art(PAPER.y + 3) }, 140, "Quad.In");
  playSfx("drum", 1);
  h.stage.stomp(art(1));
  await clock.wait(200);
  rv.sprite.setTintFill(0xfff6dc);
  await clock.wait(90);
  // The drawing takes its place; the colours fade out underneath it.
  const key = inkTexture(scene, textureKey(h.id, h.rare), Number(rv.sprite.frame.name));
  const drawing = scene.add.image(rv.sprite.x, rv.sprite.y, key).setOrigin(rv.sprite.originX, rv.sprite.originY).setScale(rv.sprite.scaleX, rv.sprite.scaleY);
  h.stage.layers.actors.add(drawing);
  rv.sprite.clearTint();
  scene.tweens.add({ targets: rv.sprite, alpha: 0, duration: 260 });
  // Hold it: a drawing of itself, standing on the paper.
  await clock.wait(1000);
  // It settles into the paper: 2×, then 1×, whole art pixels only, and sinks in.
  drawing.setOrigin(0.5, 1);
  for (const s of [2, 1]) {
    drawing.setScale(s, s);
    drawing.setPosition(sheet.x, sheet.y + art(2));
    playSfx("blip");
    await clock.wait(170);
  }
  await fx.tween(drawing, { alpha: 0, y: sheet.y + art(4) }, 260, "Quad.In");
  fx.spray(sheet.x, sheet.y, 16, { colors: [0xffe08a, 0xfff6dc], speed: [60, 180], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [300, 700], drag: 2.5, size: [1, 2] });
  words.root.classList.add("done");
  await clock.wait(700);
  // The paper, with its drawing, slides back to you.
  playSfx("paper");
  const back = art(h.pv.home.x / ART + 26);
  words.root.style.transition = "left 0.6s cubic-bezier(0.55, 0, 1, 0.45), opacity 0.6s ease-in";
  words.root.style.left = `${Math.round(back)}px`;
  words.root.style.opacity = "0";
  await fx.tween(sheet, { x: back, alpha: 0 }, 600, "Cubic.In");
  sheet.destroy();
  drawing.destroy();
}

/** A frame of a spirit as ink lines: its outline, and the edges between colours inside it. Cached per frame. */
function inkTexture(scene: Phaser.Scene, key: string, frameIndex: number): string {
  const out = `${key}-ink-${frameIndex}`;
  if (scene.textures.exists(out)) return out;
  const frame = scene.textures.getFrame(key, frameIndex);
  const w = frame.cutWidth, hh = frame.cutHeight;
  const src = document.createElement("canvas");
  src.width = w;
  src.height = hh;
  const sg = src.getContext("2d")!;
  sg.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, w, hh, 0, 0, w, hh);
  const d = sg.getImageData(0, 0, w, hh).data;
  const c = scene.textures.createCanvas(out, w, hh)!;
  const g = c.getContext();
  const img = g.createImageData(w, hh);
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= hh ? 0 : d[(y * w + x) * 4 + 3]);
  const lum = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  };
  const ink = [(INK >> 16) & 255, (INK >> 8) & 255, INK & 255];
  for (let y = 0; y < hh; y++) {
    for (let x = 0; x < w; x++) {
      if (a(x, y) < 128) continue;
      const edge = a(x - 1, y) < 128 || a(x + 1, y) < 128 || a(x, y - 1) < 128 || a(x, y + 1) < 128;
      const inner = !edge && ((x + 1 < w && a(x + 1, y) >= 128 && Math.abs(lum(x, y) - lum(x + 1, y)) > 48) || (y + 1 < hh && a(x, y + 1) >= 128 && Math.abs(lum(x, y) - lum(x, y + 1)) > 48));
      const i = (y * w + x) * 4;
      if (edge || inner) {
        img.data.set([...ink, edge ? 255 : 200], i);
      } else {
        // Paper, where the ink didn't go: it is a drawing on a cut-out of paper now.
        img.data.set([240, 222, 172, 235], i);
      }
    }
  }
  g.putImageData(img, 0, 0);
  c.refresh();
  return out;
}

function shuffle<T>(list: T[], rng: Rng): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

