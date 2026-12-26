// The book (사전): one page per spirit. Picture, name, sound word, one line about it, how often it's seen. The page is
// read aloud. Ten pages here: your kitten first, then the forest's spirits in the order of content/battle/spirits.json.
import sheetsJson from "../../public/assets/spirits/sheets.json";
import { playSfx } from "../audio/sfx";
import { sound } from "../audio/sound";
import { speak, stopSpeaking } from "../audio/speech";
import { spirits, type Line } from "../rules/content";
import { rarityOf } from "../rules/wild";
import { bookPages } from "../rules/goals";
import type { SaveData } from "../state/save";
import { forestScript } from "../world/forestContent";
import { bi } from "./lang";

type Keys = (h: ((k: { key: string; code: string }) => void) | undefined) => void;
const BK = forestScript.book;
const sheets = sheetsJson.sheets as Record<string, { frameWidth: number; frameHeight: number; idle: number[] }>;

/** Which spirits have a page, in order. */
export function bookOrder(save: SaveData): string[] {
  return bookPages(save);
}

/** A spirit's picture at a whole multiple of its art pixels, drawn on a canvas. */
export function picture(id: string, rare: boolean, scale: number, ink: boolean): HTMLCanvasElement {
  const s = sheets[id];
  const c = document.createElement("canvas");
  c.width = s.frameWidth * scale;
  c.height = s.frameHeight * scale;
  c.className = "page-pic";
  const img = new Image();
  img.onload = () => {
    const g = c.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    const cols = Math.max(1, Math.floor(img.width / s.frameWidth));
    const f = s.idle[0];
    g.drawImage(img, (f % cols) * s.frameWidth, Math.floor(f / cols) * s.frameHeight, s.frameWidth, s.frameHeight, 0, 0, c.width, c.height);
    if (ink) {
      // Seen but not caught: only a faint shape, as if pressed through from the other side of the paper.
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "rgba(120,90,60,0.22)";
      g.fillRect(0, 0, c.width, c.height);
    }
  };
  img.src = `assets/spirits/${id}/${rare ? "rare" : "normal"}.png`;
  return c;
}

function pageHtml(save: SaveData, id: string, n: number): HTMLElement {
  const page = document.createElement("div");
  page.className = "page";
  const entry = save.book[id];
  const caught = !!entry?.caught;
  const sp = spirits[id];
  // A grown form has no number: the book counts the spirits you can meet.
  page.append(Object.assign(document.createElement("div"), { className: "page-no", innerHTML: n > 0 ? bi(BK.page, { N: n }, { N: n }) : "" }));
  const pic = document.createElement("div");
  pic.className = "page-frame";
  if (entry?.seen || caught) pic.append(picture(id, caught && !!entry?.rare, 2, !caught));
  page.append(pic);
  const text = document.createElement("div");
  text.className = "page-text";
  if (caught) {
    const rarity = rarityOf(id);
    const often = (rarity ? BK[rarity] : sp.rarity === "grown" ? BK.grown : BK.only) as Line;
    text.innerHTML =
      `<div class="page-name">${bi(sp)}</div>` +
      (sp.sound ? `<div class="page-sound">${bi(sp.sound)}</div>` : "") +
      (sp.page ? `<div class="page-line">${bi(sp.page)}</div>` : "") +
      `<div class="page-often">${bi(often)}</div>` +
      (entry.rare && sp.odd ? `<div class="page-odd"><b>${bi(BK.odd)}</b> ${bi(sp.odd)}</div>` : "");
  } else {
    text.innerHTML = `<div class="page-blank">${bi(BK.blank)}</div>`;
  }
  page.append(text);
  return page;
}

/** Reads a page aloud in the book's voice (left to the browser until it is cast). */
function readAloud(id: string): void {
  const line = spirits[id].page;
  if (!line || sound.isMuted()) return;
  stopSpeaking();
  void speak(`${spirits[id].ko}. ${line.ko}`, { voice: "book", rate: 0.9 }).catch(() => undefined);
}

/** A new page, straight after a catch: shown, read aloud, closed with Enter. */
export function showPage(ui: HTMLElement, save: SaveData, id: string, setKeys: Keys): Promise<void> {
  const root = document.createElement("div");
  root.className = "book one";
  const order = bookOrder(save);
  root.append(pageHtml(save, id, order.indexOf(id) + 1), Object.assign(document.createElement("div"), { className: "book-keys", innerHTML: "<b>R</b> read again · <b>Enter</b> close" }));
  ui.append(root);
  requestAnimationFrame(() => root.classList.add("open"));
  readAloud(id);
  return new Promise((resolve) => {
    const close = () => {
      setKeys(undefined);
      stopSpeaking();
      playSfx("back");
      root.classList.remove("open");
      window.setTimeout(() => root.remove(), 250);
      resolve();
    };
    root.addEventListener("click", close);
    window.setTimeout(() => setKeys((k) => {
      if (k.code === "Enter" || k.code === "NumpadEnter" || k.code === "Space" || k.code === "Escape" || k.code === "KeyE") close();
      else if (k.code === "KeyR") readAloud(id);
    }), 300);
  });
}

/** The whole book (B in the forest): ← → turn pages, R reads, B or Esc closes. */
export class BookUi {
  private root = document.createElement("div");
  private at = 0;
  private order: string[];

  constructor(ui: HTMLElement, private save: SaveData, private onClose: () => void) {
    this.order = bookOrder(save);
    this.root.className = "book";
    ui.append(this.root);
    this.show();
    requestAnimationFrame(() => this.root.classList.add("open"));
  }

  private show(): void {
    const count = this.order.filter((id) => this.save.book[id]?.caught).length;
    const head = document.createElement("div");
    head.className = "book-head";
    head.innerHTML = `${bi(BK.title)} <span class="book-count">${count} / ${this.order.length}</span>`;
    const keys = document.createElement("div");
    keys.className = "book-keys";
    keys.innerHTML = "<b>← →</b> turn the page · <b>R</b> read aloud · <b>B</b> close";
    this.root.replaceChildren(head, pageHtml(this.save, this.order[this.at], this.at + 1), keys);
  }

  key(code: string): void {
    if (code === "ArrowLeft" || code === "KeyA") this.turn(-1);
    else if (code === "ArrowRight" || code === "KeyD") this.turn(1);
    else if (code === "KeyR") this.save.book[this.order[this.at]]?.caught && readAloud(this.order[this.at]);
    else if (code === "KeyB" || code === "Escape") this.close();
  }

  private turn(d: number): void {
    this.at = (this.at + d + this.order.length) % this.order.length;
    stopSpeaking();
    playSfx("move");
    this.show();
  }

  close(): void {
    stopSpeaking();
    playSfx("back");
    this.root.classList.remove("open");
    window.setTimeout(() => this.root.remove(), 250);
    this.onClose();
  }
}
