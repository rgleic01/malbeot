// A page for each of your spirits (plan 03): Enter on the team screen. Picture, type, personality, health, XP to the next
// level, its moves with breath, and the level it learns the next one. Enter puts it at the front; Esc or C goes back.
// Opened from the inn's "change moves", M swaps in any move it once knew.
import { playSfx } from "../audio/sfx";
import { moves, personalities, script, spirits, types, type Line } from "../rules/content";
import { breathMax } from "../rules/engine";
import { maxHp, plainHit, swapMove, xpToNext, type Member } from "../rules/wild";
import { forestScript } from "../world/forestContent";
import { feed } from "../rules/bag";
import { picture } from "./book";
import { bi, escapeHtml } from "./lang";
import { choose } from "./learnPanel";

const TM = forestScript.team as Record<string, Line>;
const LN = forestScript.learn;
const B = forestScript.bag;
const STAT_EN = { attack: "attack", defence: "defence", speed: "speed" } as const;

/** The next move it learns, and when. */
function nextLearn(m: Member): [number, string] | undefined {
  return (spirits[m.id].learns ?? []).find(([lv]) => lv > m.level);
}

function bar(cls: string, f: number, label: string): string {
  return `<div class="sp-bar ${cls}"><span class="hp-track"><span class="hp-fill" style="width:${Math.max(0, Math.min(1, f)) * 100}%"></span></span><span class="sp-num">${label}</span></div>`;
}

export function spiritPageHtml(m: Member, first: boolean): string {
  const sp = spirits[m.id];
  const t = types[sp.type];
  const max = maxHp(m);
  const need = xpToNext(m.level);
  const moveRows = (m.moves ?? sp.moves).map((id) => {
    const mv = moves[id];
    const badge = mv.type ? `<span class="badge" style="background:${types[mv.type].color}">${bi(types[mv.type])}</span>` : `<span class="badge plain">—</span>`;
    const full = breathMax(mv);
    const left = m.breath?.[id] ?? full;
    const breath = full ? `<span class="sp-breath${left <= Math.ceil(full / 5) ? " low" : ""}">${left}/${full}</span>` : `<span class="sp-breath"></span>`;
    return `<div class="sp-move"><span class="sp-move-name">${bi(mv)}</span>${badge}<span class="sp-pow">${mv.power ?? ""}</span>${breath}<span class="sp-hint">${escapeHtml(mv.hint ?? "")}</span></div>`;
  });
  const p = m.personality ? personalities[m.personality] : undefined;
  const pers = p ? `<span class="sp-pers">${bi(p)} <span class="up">▲ ${STAT_EN[p.up]}</span> <span class="down">▼ ${STAT_EN[p.down]}</span></span>` : "";
  const nl = nextLearn(m);
  const next = nl ? `<div class="sp-next">${bi(LN.next, { M: moves[nl[1]].ko, N: nl[0] }, { M: moves[nl[1]].en, N: nl[0] })}</div>` : "";
  return (
    `<div class="sp-top"><div class="sp-name">${bi(sp)}${m.rare ? ` <span class="tr-odd">★</span>` : ""}</div>` +
    `<span class="badge" style="background:${t.color}">${bi(t)}</span>` +
    `<span class="sp-lvl">${bi(script.ui.level, { N: m.level }, { N: m.level })}</span>${pers}</div>` +
    `<div class="sp-body"><div class="sp-pic"></div><div class="sp-info">` +
    `<div class="sp-label">${bi(script.ui.health)}</div>${bar("hp", m.hp / max, `${m.hp}/${max}`)}` +
    `<div class="sp-label">${bi(TM.xp)}</div>${bar("xp", m.xp / need, `${m.xp}/${need}`)}` +
    `<div class="sp-label">${bi(TM.moves)}</div><div class="sp-moves">${moveRows.join("")}</div>${next}` +
    (first ? `<div class="sp-first">${bi(TM.isFirst)}</div>` : "") +
    `</div></div>`
  );
}

export class SpiritPage {
  readonly root = document.createElement("div");

  /** While a list is open on the page (the inn's swap), keys go to it. */
  private sub?: (k: { code: string }) => void;

  /** A line under the page after F (gave one, isn't hungry, none left). */
  private note = "";
  /** Outside fights: the bag, so F gives the friend on the page a rice ball (plan 03). */
  bag?: { riceBalls: number };
  onFed?: () => void;

  constructor(parent: HTMLElement, private team: Member[], private i: number, private onBack: () => void, private onFront: (i: number) => void, private onSwap?: () => void) {
    this.root.className = "book spirit-page open";
    parent.append(this.root);
    this.show();
  }

  private show(): void {
    const m = this.team[this.i];
    const front = this.i === 0;
    this.root.innerHTML =
      spiritPageHtml(m, front) +
      (this.note ? `<div class="sp-note">${this.note}</div>` : "") +
      `<div class="book-keys"><b>↑ ↓</b> next friend · ${front ? "" : `<b>Enter</b> ${bi(TM.first)} · `}${this.onSwap && this.canSwap(m) ? "<b>M</b> change moves · " : ""}${this.bag ? `<b>F</b> ${bi(B.give)} (${this.bag.riceBalls}) · ` : ""}<b>Esc</b> back</div>`;
    const pic = picture(m.id, m.rare, 3, false);
    this.root.querySelector(".sp-pic")!.append(pic);
  }

  /** Something it once knew that it doesn't know now. */
  private canSwap(m: Member): boolean {
    return (m.knew ?? []).some((k) => !(m.moves ?? []).includes(k));
  }

  /** The inn's swap: which move goes, then which old one comes in. */
  private async swap(): Promise<void> {
    const m = this.team[this.i];
    const known = m.moves ?? [...spirits[m.id].moves];
    const setKeys = (h?: (k: { code: string }) => void) => (this.sub = h);
    const title = (l: Line) => bi(l, { A: spirits[m.id].ko }, { A: spirits[m.id].en });
    const out = await choose(this.root, title(TM.moves), "", known.map((k) => ({ move: k, locked: k === plainHit(m.id) })), setKeys, false);
    if (out < 0) return this.show();
    const pool = (m.knew ?? []).filter((k) => !known.includes(k));
    const inn = await choose(this.root, title(LN.swapTitle), "", pool.map((k) => ({ move: k })), setKeys, false);
    if (inn >= 0 && swapMove(m, known[out], pool[inn])) {
      playSfx("learn");
      this.onSwap?.();
    }
    this.show();
  }

  key(code: string): void {
    if (this.sub) return this.sub({ code });
    if (code === "KeyF" && this.bag) {
      const m = this.team[this.i];
      const fed = feed(m, this.bag);
      playSfx(fed === "gave" ? "heal" : "back");
      if (fed === "gave") this.onFed?.();
      this.note = bi(B[fed], { A: spirits[m.id].ko }, { A: spirits[m.id].en });
      this.show();
      return;
    }
    if (code === "KeyM" && this.onSwap && this.canSwap(this.team[this.i])) {
      playSfx("pick");
      void this.swap();
      return;
    }
    if (code === "ArrowUp" || code === "KeyW" || code === "ArrowDown" || code === "KeyS") {
      const step = code === "ArrowUp" || code === "KeyW" ? -1 : 1;
      this.i = (this.i + step + this.team.length) % this.team.length;
      this.note = "";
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
