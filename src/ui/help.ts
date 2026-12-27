// Esc → 도움말 (plan 03): the keys, the eight types as a picture, and every tip seen so far. And Esc → settings: how
// fast people talk, and when the words of a spoken line appear. Both are panels that take the keys while open.
import { recent } from "./talkLog";
import { playSfx } from "../audio/sfx";
import { types, type Line } from "../rules/content";
import { forestScript } from "../world/forestContent";
import { bi } from "./lang";
import { changeSettings, settings, TALK_SPEEDS, WORDS_WHEN, type WordsWhen } from "./settings";
import { seenTips, tipHtml } from "./tips";

const M = forestScript.menu as unknown as Record<string, Line>;

const KEYS: [string, string][] = [
  ["← → ↑ ↓ / WASD", "walk (Shift: run)"],
  ["E / Enter", "talk, look, choose"],
  ["F", "sound hunt by tall grass"],
  ["R", "hear it again (twice: slower)"],
  ["B", "the book"],
  ["C", "your team"],
  ["T", "English on or off"],
  ["H", "show a shout’s or clue’s words"],
  ["M", "sound on or off"],
  ["Esc", "this menu"],
  ["In a fight", "1 fight · 2 charm · 3 swap · 4 run"],
  ["When he shouts", "Q block · W dodge · E strike first"],
];

function badge(id: string): string {
  const t = types[id];
  return `<span class="badge" style="background:${t.color}">${bi(t)}</span>`;
}

/** Each type: the two it hits hard, and the two that hit it hard. */
function typeChart(): string {
  const ids = Object.keys(types);
  const rows = ids.map((id) => {
    const strong = types[id].strong;
    const weak = ids.filter((o) => types[o].strong.includes(id));
    return `<div class="tc-row">${badge(id)}<span class="tc-arrow good">▶</span>${strong.map(badge).join("")}<span class="tc-arrow bad">◀</span>${weak.map(badge).join("")}</div>`;
  });
  return `<div class="tc-legend"><span class="tc-arrow good">▶</span> ${bi(M.strongVs)} &nbsp; <span class="tc-arrow bad">◀</span> ${bi(M.weakVs)}</div><div class="tc-grid">${rows.join("")}</div>`;
}

export class HelpPanel {
  private root = document.createElement("div");
  private page = 0;

  constructor(ui: HTMLElement, private save: { tipsSeen: string[] }, private onClose: () => void) {
    this.root.className = "book help";
    ui.append(this.root);
    this.show();
    requestAnimationFrame(() => this.root.classList.add("open"));
  }

  private show(): void {
    const tips = seenTips(this.save);
    const pages = [
      `<div class="help-cols"><div><div class="help-title">${bi(M.helpKeys)}</div><table class="help-keys">${KEYS.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</table></div>` +
        `<div><div class="help-title">${bi(M.helpTypes)}</div>${typeChart()}</div></div>`,
      `<div class="help-title">${bi(M.helpTips)}</div>` +
        (tips.length ? `<div class="help-tips">${tips.map((t) => `<div class="help-tip">${tipHtml(t)}</div>`).join("")}</div>` : `<div class="help-empty">${bi(M.helpNoTips)}</div>`),
    ];
    this.root.innerHTML =
      `<div class="book-head">${bi(M.help)} <span class="book-count">${this.page + 1} / ${pages.length}</span></div>` +
      `<div class="help-page">${pages[this.page]}</div>` +
      `<div class="book-keys"><b>← →</b> turn the page · <b>Esc</b> close</div>`;
  }

  key(code: string): void {
    if (code === "ArrowLeft" || code === "KeyA" || code === "ArrowRight" || code === "KeyD") {
      this.page = 1 - this.page;
      playSfx("move");
      this.show();
    } else if (code === "Escape" || code === "Enter" || code === "KeyE") this.close();
  }

  private close(): void {
    playSfx("back");
    this.root.remove();
    this.onClose();
  }
}

/** The last 30 things said, to read back (plan 04): who, the Korean, and the English under it when T is on. */
export class SaidPanel {
  private root = document.createElement("div");

  constructor(ui: HTMLElement, private onClose: () => void) {
    this.root.className = "book said";
    ui.append(this.root);
    const said = recent();
    const rows = said.map((s) => `<div class="said-row">${s.who ? `<span class="said-who">${bi(s.who)}</span>` : ""}<span class="said-line">${bi(s.line, s.vars, s.vars)}</span></div>`).join("");
    this.root.innerHTML =
      `<div class="book-head">${bi(M.said)}</div>` +
      `<div class="said-list">${rows || `<div class="help-empty">${bi(M.saidNone)}</div>`}</div>` +
      `<div class="book-keys"><b>↑ ↓</b> scroll · <b>Esc</b> close</div>`;
    requestAnimationFrame(() => {
      this.root.classList.add("open");
      const list = this.root.querySelector(".said-list");
      if (list) list.scrollTop = list.scrollHeight;
    });
  }

  key(code: string): void {
    const list = this.root.querySelector(".said-list");
    if (code === "ArrowUp" || code === "KeyW") list?.scrollBy({ top: -60 });
    else if (code === "ArrowDown" || code === "KeyS") list?.scrollBy({ top: 60 });
    else if (code === "Escape" || code === "Enter" || code === "KeyE") {
      playSfx("back");
      this.root.remove();
      this.onClose();
    }
  }
}

const WORDS_LINE: Record<WordsWhen, string> = { now: "wordsNow", second: "wordsSecond", ask: "wordsAsk" };

export class SettingsPanel {
  private root = document.createElement("div");
  private row = 0;

  constructor(ui: HTMLElement, private onClose: () => void) {
    this.root.className = "box choose settings";
    ui.append(this.root);
    this.show();
  }

  private show(): void {
    const s = settings();
    const opts = (list: string[], at: number) => list.map((o, i) => `<span class="set-opt${i === at ? " on" : ""}">${o}</span>`).join("");
    const rows = [
      [bi(M.talkSpeed), opts(TALK_SPEEDS.map((v) => `${v}×`), TALK_SPEEDS.indexOf(s.speed as 1))],
      [bi(M.wordsWhen), opts(WORDS_WHEN.map((w) => bi(M[WORDS_LINE[w]])), WORDS_WHEN.indexOf(s.words))],
    ];
    this.root.innerHTML =
      `<div class="text">${bi(M.settings)}</div>` +
      rows.map(([label, o], i) => `<div class="opt set-row${i === this.row ? " sel" : ""}"><div class="set-label">${label}</div><div class="set-opts">${o}</div></div>`).join("") +
      `<div class="set-keys"><b>↑ ↓</b> choose · <b>← →</b> change · <b>Esc</b> close</div>`;
  }

  key(code: string): void {
    const s = settings();
    const step = code === "ArrowLeft" || code === "KeyA" ? -1 : code === "ArrowRight" || code === "KeyD" ? 1 : 0;
    if (code === "ArrowUp" || code === "KeyW" || code === "ArrowDown" || code === "KeyS") {
      this.row = 1 - this.row;
      playSfx("move");
    } else if (step) {
      if (this.row === 0) {
        const i = Math.max(0, Math.min(TALK_SPEEDS.length - 1, TALK_SPEEDS.indexOf(s.speed as 1) + step));
        changeSettings({ speed: TALK_SPEEDS[i] });
      } else {
        const i = Math.max(0, Math.min(WORDS_WHEN.length - 1, WORDS_WHEN.indexOf(s.words) + step));
        changeSettings({ words: WORDS_WHEN[i] });
      }
      playSfx("move");
    } else if (code === "Escape" || code === "Enter" || code === "KeyE") {
      playSfx("back");
      this.root.remove();
      this.onClose();
      return;
    }
    this.show();
  }
}
