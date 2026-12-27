// The forest's words on screen: the speech box, the title screen's two slots, the name prompt and the Esc menu.
import type { Line } from "../rules/content";
import { forestScript } from "../world/forestContent";
import { bi, escapeHtml, isTodo, koText, type Vars } from "./lang";
import { sound } from "../audio/sound";
import { speak, stopSpeaking } from "../audio/speech";
import { wordsDelay } from "./settings";
import { remember } from "./talkLog";

const el = <K extends keyof HTMLElementTagNameMap = "div">(cls: string, html = "", tag = "div" as K): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  e.className = cls;
  e.innerHTML = html;
  return e;
};

/** How a line is said: in whose voice, with whose portrait (plan 04). */
export type SayOptions = { voice?: string; portrait?: HTMLElement | null };

/**
 * The talk box: a name, a portrait when there is one, a line. With a voice, the voice starts and the words follow by
 * the player's setting (at once, a second later, or only when H is pressed). R hears it again, slower the second time
 * in a row. Enter, E, Space or a click goes on. Everything said is kept for reading back (talkLog).
 */
export class SayBox {
  private root = el("box say hidden");
  private resolve?: () => void;
  private words = "";
  private veiled = false;
  private spoken?: { text: string; voice: string };
  private again = 0;
  private timer?: number;

  constructor(parent: HTMLElement) {
    parent.append(this.root);
    this.root.addEventListener("click", () => this.next());
  }

  get open(): boolean {
    return !!this.resolve;
  }

  show(line: Line, who?: Line, vars?: Vars, opts: SayOptions = {}): Promise<void> {
    remember({ who, line, vars });
    this.words = bi(line, vars, vars);
    this.again = 0;
    this.spoken = undefined;
    window.clearTimeout(this.timer);
    const text = koText(line, vars);
    const voiced = !!opts.voice && !sound.isMuted() && !isTodo(line);
    const delay = wordsDelay();
    this.veiled = voiced && delay !== 0;
    this.root.innerHTML =
      (who ? `<div class="who">${bi(who)}</div>` : "") +
      `<div class="text">${this.veiled ? `<span class="veiled">· · ·</span>` : this.words}</div><div class="more">▼</div>`;
    this.root.classList.toggle("has-portrait", !!opts.portrait);
    if (opts.portrait) {
      opts.portrait.classList.add("portrait");
      this.root.prepend(opts.portrait);
    }
    this.root.classList.remove("hidden");
    if (voiced) {
      this.spoken = { text, voice: opts.voice! };
      void speak(text, { voice: opts.voice }).catch(() => this.reveal());
      if (delay !== undefined && delay > 0) this.timer = window.setTimeout(() => this.reveal(), delay);
    }
    return new Promise((r) => (this.resolve = r));
  }

  /** H: the words now, if they're still hidden. */
  reveal(): void {
    if (!this.veiled || !this.open) return;
    this.veiled = false;
    const t = this.root.querySelector(".text");
    if (t) t.innerHTML = this.words;
  }

  /** R: hear it again; the second time in a row, slower. */
  hearAgain(): void {
    if (!this.spoken || !this.open) return;
    this.again += 1;
    stopSpeaking();
    void speak(this.spoken.text, { voice: this.spoken.voice, rate: this.again >= 2 ? 0.7 : 0.95 }).catch(() => undefined);
  }

  /** Enter, E, Space or a click. */
  next(): void {
    const r = this.resolve;
    this.resolve = undefined;
    window.clearTimeout(this.timer);
    if (this.spoken) stopSpeaking();
    this.root.classList.add("hidden");
    r?.();
  }

  destroy(): void {
    window.clearTimeout(this.timer);
    this.root.remove();
  }
}

export type SlotView = { name: string; level: number; pages: number } | null;

/** The title screen: the game's name and two slots, one per player. */
export class TitleUi {
  readonly root = el("title-ui");
  private items: HTMLElement[] = [];
  selected = 0;
  onPick?: (slot: number) => void;
  onErase?: (slot: number) => void;

  constructor(parent: HTMLElement, slots: SlotView[]) {
    this.root.append(el("title game-title", bi(forestScript.menu.gameTitle)));
    const list = el("menu slots");
    slots.forEach((s, i) => {
      const body = s
        ? `<span class="slot-name">${escapeHtml(s.name)}</span>${bi(forestScript.menu.slot, { N: s.level, P: s.pages }, { N: s.level, P: s.pages })}`
        : bi(forestScript.menu.emptySlot);
      const item = el(`item hit${i === 0 ? " sel" : ""}`, `<span class="slot-no">${i + 1}</span>${body}`);
      if (s) {
        const erase = el("erase hit", bi(forestScript.menu.erase), "span");
        erase.addEventListener("click", (e) => {
          e.stopPropagation();
          this.onErase?.(i);
        });
        item.append(erase);
      }
      item.addEventListener("mouseenter", () => this.select(i));
      item.addEventListener("click", () => this.onPick?.(i));
      this.items.push(item);
      list.append(item);
    });
    this.root.append(list, el("controls", "<b>↑ ↓</b> choose · <b>Enter</b> play · <b>Delete</b> erase · <b>T</b> English · <b>M</b> mute"));
    parent.append(this.root);
  }

  select(i: number): void {
    this.selected = (i + this.items.length) % this.items.length;
    this.items.forEach((it, k) => it.classList.toggle("sel", k === this.selected));
  }

  destroy(): void {
    this.root.remove();
  }
}

/** "What's your name?" with a text field. Resolves with the name, or null on Esc. */
export function askName(parent: HTMLElement): Promise<string | null> {
  const box = el("box ask", `<div class="text">${bi(forestScript.menu.askName)}</div>`);
  const input = el("name-input", "", "input");
  input.maxLength = 12;
  input.autocomplete = "off";
  box.append(input);
  parent.append(box);
  input.focus();
  return new Promise((resolve) => {
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter" && input.value.trim()) {
        box.remove();
        resolve(input.value.trim());
      } else if (e.key === "Escape") {
        box.remove();
        resolve(null);
      }
    });
  });
}

/** A yes / no question ("Really erase it?"). */
export function askYesNo(parent: HTMLElement, question: Line): Promise<boolean> {
  return choose(parent, question, [{ id: "yes", line: forestScript.menu.yes }, { id: "no", line: forestScript.menu.no }], 1).then((id) => id === "yes");
}

/** A small menu in a box; arrows and Enter or the mouse. Resolves with the chosen id, or null on Esc. */
export function choose(parent: HTMLElement, title: Line | null, entries: { id: string; line: Line }[], start = 0): Promise<string | null> {
  const box = el("box choose", title ? `<div class="text">${bi(title)}</div>` : "");
  const items = entries.map((e, i) => {
    const it = el(`opt hit${i === start ? " sel" : ""}`, bi(e.line));
    box.append(it);
    return it;
  });
  parent.append(box);
  let sel = start;
  const show = () => items.forEach((it, k) => it.classList.toggle("sel", k === sel));
  return new Promise((resolve) => {
    const done = (id: string | null) => {
      window.removeEventListener("keydown", onKey, true);
      box.remove();
      resolve(id);
    };
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (e.code === "ArrowUp" || e.code === "KeyW") (sel = (sel + entries.length - 1) % entries.length), show();
      else if (e.code === "ArrowDown" || e.code === "KeyS") (sel = (sel + 1) % entries.length), show();
      else if (e.code === "Enter" || e.code === "Space" || e.code === "KeyE") done(entries[sel].id);
      else if (e.code === "Escape") done(null);
    };
    items.forEach((it, i) => {
      it.addEventListener("mouseenter", () => ((sel = i), show()));
      it.addEventListener("click", () => done(entries[i].id));
    });
    window.addEventListener("keydown", onKey, true);
  });
}

/** A dithered dusk vignette over the map, in art pixels like everything else. */
export function vignette(parent: HTMLElement): HTMLCanvasElement {
  const w = 427, h = 240;
  const c = el("vignette", "", "canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const img = g.createImageData(w, h);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const vx = x / w - 0.5, vy = y / h - 0.48;
      const v = Math.max(0, Math.min(0.42, (vx * vx + vy * vy) * 1.7 - 0.1));
      const step = Math.round(v * 8 + (bayer[(y % 4) * 4 + (x % 4)] / 16 - 0.47) * 0.9) / 8;
      const i = (y * w + x) * 4;
      img.data.set([22, 26, 48, Math.round(Math.max(0, step) * 255)], i);
    }
  }
  g.putImageData(img, 0, 0);
  parent.append(c);
  return c;
}
