// The sound hunt on screen: the clue (spoken first, written a second later, like a shout), R to hear it again (twice
// in a row: slower), F to stop. And a small counter for the chain. Nothing here is ever timed.
import { sound } from "../audio/sound";
import { speak, stopSpeaking } from "../audio/speech";
import { clock } from "../clock";
import type { Line } from "../rules/content";
import { decidingWords, type Hunt } from "../world/hunt";
import { forestScript } from "../world/forestContent";
import { bi, escapeHtml, isTodo } from "./lang";
import { places } from "../world/forestContent";
import { wordsDelay } from "./settings";

const H = forestScript.hunt as unknown as Record<string, Line>;

export class ClueBox {
  private root = document.createElement("div");
  private lines: Line[];
  private againCount = 0;
  private token = 0;

  constructor(parent: HTMLElement, hunt: Hunt) {
    this.lines = [hunt.clue.who, hunt.clue.where].filter((l): l is Line & { from: number } => !!l);
    this.root.className = "clue-box";
    const bell = hunt.spots.some((s) => s.who.rare);
    this.root.innerHTML =
      `<div class="clue-title">${bi(H.name)}</div>` +
      `<div class="clue-text"><span class="veiled">· · ·</span></div>` +
      (bell ? `<div class="clue-bell">${bi(H.bell)}</div>` : "") +
      `<div class="clue-keys"><b>R</b> hear again, twice: ${bi(H.slower)}${wordsDelay() === undefined ? " · <b>H</b> show the words" : ""} · <b>F</b> ${bi(H.stop)}</div>`;
    parent.append(this.root);
    void this.play(1);
  }

  /** Speaks the clue (a "who" line, a short pause, the "where" line); the words follow a second later. */
  private async play(rate: number): Promise<void> {
    const token = ++this.token;
    const text = this.root.querySelector(".clue-text")!;
    const show = () => {
      if (token === this.token || text.querySelector(".veiled")) this.reveal();
    };
    if (sound.isMuted()) return show();
    // The words follow when the settings say: at once, a second later, or only when asked (H).
    const delay = wordsDelay();
    if (delay !== undefined) void clock.wait(delay).then(show);
    for (let i = 0; i < this.lines.length; i++) {
      if (token !== this.token) return;
      await speak(this.lines[i].ko, { voice: "clue", rate: 0.95 * rate }).catch(() => undefined);
      if (i < this.lines.length - 1) await clock.wait(350);
    }
  }

  /** The clue's words on screen (H, or when the settings say). */
  reveal(): void {
    const text = this.root.querySelector(".clue-text");
    if (text) text.innerHTML = this.lines.map((l) => `<div>${bi(l)}</div>`).join("");
  }

  /** R: again; R twice in a row: slower. */
  again(): void {
    this.againCount += 1;
    stopSpeaking();
    void this.play(this.againCount >= 2 ? 0.7 : 1);
  }

  /** Any other key resets the "twice in a row". */
  other(): void {
    this.againCount = 0;
  }

  destroy(): void {
    this.token++;
    stopSpeaking();
    this.root.remove();
  }
}

/** "3 in a row", top left, while there is a chain. */
export class ChainBadge {
  private root = document.createElement("div");

  constructor(parent: HTMLElement) {
    this.root.className = "chain-badge";
    parent.append(this.root);
  }

  set(chain: number): void {
    this.root.innerHTML = chain > 0 ? bi(H.chain, { N: chain }, { N: chain }) : "";
    this.root.classList.toggle("on", chain > 0);
    this.root.classList.toggle("full", chain >= 10);
  }
}

/** A clue line with its deciding words lit, and its English always under it. */
function litLine(line: Line & { from: number; key?: string[] }, placeName?: string): string {
  if (isTodo(line)) return `<div class="recap-line"><div class="recap-ko">${escapeHtml(line.en)}</div></div>`;
  let html = escapeHtml(line.ko);
  for (const w of decidingWords(line, placeName)) html = html.split(escapeHtml(w)).join(`<mark>${escapeHtml(w)}</mark>`);
  return `<div class="recap-line"><div class="recap-ko">${html}</div><div class="recap-en">${escapeHtml(line.en)}</div></div>`;
}

/**
 * After a pick: the clue again, with the words that decided it lit and the English under it, so you know what you
 * heard right, or what you missed. Right: it goes with the fight. Wrong: it waits for a key.
 */
export class ClueRecap {
  private root = document.createElement("div");

  constructor(parent: HTMLElement, hunt: Hunt, right: boolean) {
    this.root.className = `clue-box clue-recap ${right ? "right" : "wrong"}`;
    const where = places[hunt.target.landmark]?.name.ko;
    const lines = [hunt.clue.who ? litLine(hunt.clue.who) : "", litLine(hunt.clue.where, where)].join("");
    this.root.innerHTML = `<div class="clue-title">${bi(H.name)}</div>${lines}` + (right ? "" : `<div class="clue-keys"><b>Enter</b> on to the fight</div>`);
    parent.append(this.root);
  }

  destroy(): void {
    this.root.remove();
  }
}
