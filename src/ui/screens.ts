import { script, spirits, type Line } from "../rules/content";
import { bi, escapeHtml } from "./lang";

const el = (cls: string, html = ""): HTMLDivElement => {
  const e = document.createElement("div");
  e.className = cls;
  e.innerHTML = html;
  return e;
};

export const CONTROLS =
  "<b>← →</b> or <b>A D</b> choose · <b>Enter</b> pick · <b>1–4</b> moves · <b>Q W E</b> stance · <b>T</b> English · " +
  "<b>H</b> hide words · <b>R</b> hear again · <b>M</b> mute · <b>Esc</b> back · hold <b>Space</b> fast";

/** The pick screen's words: the title, the chosen kitten's line, the controls. */
export class PickUi {
  readonly root = el("pick-ui");
  private caption: HTMLDivElement;
  readonly hitboxes: HTMLDivElement[] = [];
  onHover?: (i: number) => void;
  onClick?: (i: number) => void;

  constructor(parent: HTMLElement, boxes: { x: number; y: number; w: number; h: number }[]) {
    this.root.append(el("title", bi(script.choose.title)));
    boxes.forEach((b, i) => {
      const h = el("hitbox hit");
      Object.assign(h.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
      h.addEventListener("mouseenter", () => this.onHover?.(i));
      h.addEventListener("click", () => this.onClick?.(i));
      this.hitboxes.push(h);
      this.root.append(h);
    });
    this.caption = el("box pick-caption");
    this.root.append(this.caption, el("controls", CONTROLS));
    parent.append(this.root);
  }

  show(id: string): void {
    const sp = spirits[id];
    this.caption.innerHTML =
      `<div class="pc-name">${bi(sp)}</div><div class="pc-line">${bi(script.choose[id])}</div>` +
      `<div class="pc-confirm hit">▶ ${bi(script.choose.confirm)}</div>`;
    this.caption.querySelector(".pc-confirm")?.addEventListener("click", () => this.onClick?.(-1));
  }

  hideCaption(): void {
    this.caption.classList.add("gone");
    this.root.querySelector(".title")?.classList.add("gone");
    this.hitboxes.forEach((h) => h.remove());
  }

  destroy(): void {
    this.root.remove();
  }
}

export type MenuItem = { id: string; line: Line; fresh?: boolean };

/** The choices after a battle: one more, another cat, all grown up. */
export class Menu {
  readonly root = el("menu");
  private items: HTMLDivElement[] = [];
  selected = 0;
  onPick?: (id: string) => void;

  constructor(parent: HTMLElement, readonly entries: MenuItem[]) {
    entries.forEach((m, i) => {
      const item = el(`item hit${i === 0 ? " sel" : ""}`, bi(m.line) + (m.fresh ? `<span class="tag">★</span>` : ""));
      item.addEventListener("mouseenter", () => this.select(i));
      item.addEventListener("click", () => this.onPick?.(m.id));
      this.items.push(item);
      this.root.append(item);
    });
    parent.append(this.root);
  }

  select(i: number): void {
    this.selected = (i + this.entries.length) % this.entries.length;
    this.items.forEach((it, k) => it.classList.toggle("sel", k === this.selected));
  }

  current(): string {
    return this.entries[this.selected].id;
  }

  destroy(): void {
    this.root.remove();
  }
}

/** A one-line notice at the top, in English (it is about the game, not Korean to learn). */
export function notice(parent: HTMLElement, text: string, ms = 3500): void {
  const n = el("notice", escapeHtml(text));
  parent.append(n);
  requestAnimationFrame(() => n.classList.add("on"));
  window.setTimeout(() => {
    n.classList.remove("on");
    window.setTimeout(() => n.remove(), 500);
  }, ms);
}

/** A notice made from markup that is already safe (bilingual lines from content). */
export function noticeHtml(parent: HTMLElement, html: string, ms = 3500, big = false): void {
  const n = el(big ? "notice big" : "notice", html);
  parent.append(n);
  requestAnimationFrame(() => n.classList.add("on"));
  window.setTimeout(() => {
    n.classList.remove("on");
    window.setTimeout(() => n.remove(), 500);
  }, ms);
}
