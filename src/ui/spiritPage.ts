// A page for each of your spirits (plan 03): Enter on the team screen. Picture, type, health, XP to the next level, its
// moves. Enter puts it at the front; Esc or C goes back to the list.
import { playSfx } from "../audio/sfx";
import { moves, script, spirits, types, type Line } from "../rules/content";
import { maxHp, xpToNext, type Member } from "../rules/wild";
import { forestScript } from "../world/forestContent";
import { picture } from "./book";
import { bi, escapeHtml } from "./lang";

const TM = forestScript.team as Record<string, Line>;

function bar(cls: string, f: number, label: string): string {
  return `<div class="sp-bar ${cls}"><span class="hp-track"><span class="hp-fill" style="width:${Math.max(0, Math.min(1, f)) * 100}%"></span></span><span class="sp-num">${label}</span></div>`;
}

export function spiritPageHtml(m: Member, first: boolean): string {
  const sp = spirits[m.id];
  const t = types[sp.type];
  const max = maxHp(m);
  const need = xpToNext(m.level);
  const moveRows = sp.moves.map((id) => {
    const mv = moves[id];
    const badge = mv.type ? `<span class="badge" style="background:${types[mv.type].color}">${bi(types[mv.type])}</span>` : `<span class="badge plain">—</span>`;
    return `<div class="sp-move"><span class="sp-move-name">${bi(mv)}</span>${badge}<span class="sp-pow">${mv.power ?? ""}</span><span class="sp-hint">${escapeHtml(mv.hint ?? "")}</span></div>`;
  });
  return (
    `<div class="sp-top"><div class="sp-name">${bi(sp)}${m.rare ? ` <span class="tr-odd">★</span>` : ""}</div>` +
    `<span class="badge" style="background:${t.color}">${bi(t)}</span>` +
    `<span class="sp-lvl">${bi(script.ui.level, { N: m.level }, { N: m.level })}</span></div>` +
    `<div class="sp-body"><div class="sp-pic"></div><div class="sp-info">` +
    `<div class="sp-label">${bi(script.ui.health)}</div>${bar("hp", m.hp / max, `${m.hp}/${max}`)}` +
    `<div class="sp-label">${bi(TM.xp)}</div>${bar("xp", m.xp / need, `${m.xp}/${need}`)}` +
    `<div class="sp-label">${bi(TM.moves)}</div><div class="sp-moves">${moveRows.join("")}</div>` +
    (first ? `<div class="sp-first">${bi(TM.isFirst)}</div>` : "") +
    `</div></div>`
  );
}

export class SpiritPage {
  readonly root = document.createElement("div");

  constructor(parent: HTMLElement, private team: Member[], private i: number, private onBack: () => void, private onFront: (i: number) => void) {
    this.root.className = "book spirit-page open";
    parent.append(this.root);
    this.show();
  }

  private show(): void {
    const m = this.team[this.i];
    const front = this.i === 0;
    this.root.innerHTML =
      spiritPageHtml(m, front) +
      `<div class="book-keys"><b>↑ ↓</b> next friend · ${front ? "" : `<b>Enter</b> ${bi(TM.first)} · `}<b>Esc</b> back</div>`;
    const pic = picture(m.id, m.rare, 3, false);
    this.root.querySelector(".sp-pic")!.append(pic);
  }

  key(code: string): void {
    if (code === "ArrowUp" || code === "KeyW" || code === "ArrowDown" || code === "KeyS") {
      const step = code === "ArrowUp" || code === "KeyW" ? -1 : 1;
      this.i = (this.i + step + this.team.length) % this.team.length;
      playSfx("move");
      this.show();
    } else if ((code === "Enter" || code === "NumpadEnter" || code === "KeyE" || code === "Space") && this.i > 0) {
      this.onFront(this.i);
      this.i = 0;
      playSfx("hop");
      this.show();
    } else if (code === "Escape" || code === "KeyC" || code === "Backspace") {
      playSfx("back");
      this.root.remove();
      this.onBack();
    }
  }
}
