import { clock, easeOut } from "../clock";
import { script, spirits, types, type Line, type Stance } from "../rules/content";
import type { Side } from "../rules/engine";
import { bi, type Vars } from "./lang";

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, html = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  e.className = cls;
  e.innerHTML = html;
  return e;
};

/** mark: how this move does against the spirit in front (shown once you've met that spirit before). */
export type MoveSlot = {
  id: string; line: Line; state: "ok" | "off" | "empty"; hint?: string; mark?: "strong" | "even" | "weak";
  /** Plan 03: breath left and full, for a move that needs it. */
  breath?: [number, number];
};
const MARK = { strong: "▲", even: "●", weak: "▼" } as const;

type Status = { root: HTMLElement; name: HTMLElement; lvl: HTMLElement; fill: HTMLElement; hp: number; max: number; stop?: () => void };

/** The battle's DOM layer: rival plate, bottom panel, stance buttons, 정호's bubble, the log line. */
export class Hud {
  readonly root: HTMLElement;
  readonly plate: HTMLElement;
  readonly panel: HTMLElement;
  private status: Record<Side, Status>;
  private right: HTMLElement;
  private stanceRow: HTMLElement;
  private bubbleEl: HTMLElement;
  private logEl: HTMLElement;
  private typing = 0;
  private xpFill: HTMLElement;
  onMoveClick?: (index: number) => void;
  private hints: string[] = [];
  onMoveHover?: (index: number) => void;
  onStanceClick?: (stance: Stance) => void;
  onBubbleTool?: (tool: "show" | "again") => void;

  constructor(parent: HTMLElement) {
    this.root = el("div", "battle-ui");
    this.plate = el("div", "box plate hidden");
    this.panel = el("div", "box panel");
    const statusRoot = el("div", "status");
    this.panel.append(statusRoot, el("div", "divider"));
    this.right = el("div", "right");
    this.panel.append(this.right);
    this.status = { rival: this.makeStatus(this.plate), player: this.makeStatus(statusRoot) };
    this.xpFill = el("div", "xp-fill");
    const xpTrack = el("div", "xp-track");
    xpTrack.append(this.xpFill);
    statusRoot.append(xpTrack);
    this.stanceRow = el("div", "stances hidden");
    this.bubbleEl = el("div", "bubble hidden");
    this.logEl = el("div", "log");
    this.root.append(this.plate, this.panel, this.stanceRow, this.bubbleEl, this.logEl);
    parent.append(this.root);
  }

  private makeStatus(root: HTMLElement): Status {
    const name = el("div", "name");
    const lvl = el("div", "lvl");
    const label = el("div", "hp-label", bi(script.ui.health));
    const track = el("div", "hp-track");
    const fill = el("div", "hp-fill");
    track.append(fill);
    root.append(name, lvl, label, track);
    return { root, name, lvl, fill, hp: 1, max: 1 };
  }

  destroy(): void {
    this.root.remove();
  }

  setFighter(side: Side, id: string, level: number, hp: number, max: number): void {
    const s = this.status[side];
    const sp = spirits[id];
    const t = types[sp.type];
    s.name.innerHTML = `<span class="nm">${bi(sp)}</span><span class="badge" style="background:${t.color}">${bi(t)}</span>`;
    this.setLevel(side, level);
    s.hp = hp;
    s.max = max;
    this.paintHp(s, hp);
  }

  /** The thin XP bar under your health: the share of the way to the next level. */
  setXp(share: number): void {
    this.xpFill.style.width = `${Math.max(0, Math.min(1, share)) * 100}%`;
  }

  setLevel(side: Side, level: number): void {
    this.status[side].lvl.innerHTML = bi(script.ui.level, { N: level });
  }

  private paintHp(s: Status, hp: number): void {
    const f = Math.max(0, Math.min(1, hp / s.max));
    s.fill.style.width = `${f * 100}%`;
    s.fill.classList.toggle("low", f <= 0.5 && f > 0.2);
    s.fill.classList.toggle("very-low", f <= 0.2);
  }

  /** Drains (or fills) the bar to `hp` over `ms`. */
  setHp(side: Side, hp: number, ms = 350): Promise<void> {
    const s = this.status[side];
    s.stop?.();
    const from = s.hp;
    s.hp = hp;
    if (ms <= 0) {
      this.paintHp(s, hp);
      return Promise.resolve();
    }
    let stopped = false;
    s.stop = () => (stopped = true);
    return clock.animate(ms, (t) => {
      if (!stopped) this.paintHp(s, from + (hp - from) * t);
    }, easeOut);
  }

  showPanel(on: boolean): void {
    this.panel.classList.toggle("hidden", !on);
  }

  showPlate(on: boolean): void {
    this.plate.classList.toggle("hidden", !on);
  }

  /** Full-width message box (no status on the left), for the moments before your spirit is out. */
  setWide(on: boolean): void {
    this.panel.classList.toggle("wide", on);
  }

  showMoves(slots: MoveSlot[], selected: number): void {
    this.typing += 1;
    const grid = el("div", "moves");
    slots.forEach((slot, i) => {
      const mark = slot.mark && slot.state !== "empty" ? `<span class="mark ${slot.mark}">${MARK[slot.mark]}</span>` : "";
      const breath = slot.breath && slot.state !== "empty" ? `<span class="breath${slot.breath[0] <= Math.ceil(slot.breath[1] / 5) ? " low" : ""}">${slot.breath[0]}/${slot.breath[1]}</span>` : "";
      const cell = el("div", `move hit ${slot.state === "ok" ? "" : slot.state}${i === selected ? " sel" : ""}`, (slot.state === "empty" ? "<span class=\"ko\">－</span>" : bi(slot.line)) + mark + breath);
      cell.dataset.move = slot.id;
      cell.addEventListener("click", () => this.onMoveClick?.(i));
      cell.addEventListener("mouseenter", () => this.onMoveHover?.(i));
      grid.append(cell);
    });
    this.hints = slots.map((s) => (s.state === "empty" ? "" : s.hint ?? ""));
    this.right.replaceChildren(grid, el("div", "move-hint"));
    this.selectMove(selected);
  }

  selectMove(index: number): void {
    this.right.querySelectorAll(".move").forEach((m, i) => m.classList.toggle("sel", i === index));
    const hint = this.right.querySelector(".move-hint");
    if (hint) hint.textContent = this.hints[index] ?? "";
  }

  flourishMove(index: number): void {
    const m = this.right.querySelectorAll(".move")[index];
    m?.classList.remove("new");
    void (m as HTMLElement | undefined)?.offsetWidth;
    m?.classList.add("new");
  }

  /** Shows a line in the message box, typed out a letter at a time. */
  async message(line: Line, vars?: Vars, en?: Vars, { type = true }: { type?: boolean } = {}): Promise<void> {
    const token = ++this.typing;
    const box = el("div", "message");
    box.innerHTML = bi(line, vars, en);
    this.right.replaceChildren(box);
    const ko = box.querySelector(".ko") as HTMLElement;
    const full = ko.textContent ?? "";
    if (!type) return;
    const enEl = box.querySelector(".en") as HTMLElement | null;
    if (enEl) enEl.style.visibility = "hidden";
    const chars = [...full];
    for (let i = 1; i <= chars.length; i++) {
      if (token !== this.typing) return;
      ko.textContent = chars.slice(0, i).join("");
      await clock.wait(chars[i - 1] === " " ? 10 : 26);
    }
    if (enEl) enEl.style.visibility = "";
  }

  clearRight(): void {
    this.typing += 1;
    this.right.replaceChildren();
  }

  showStances(on: boolean, selected?: Stance): void {
    if (on && !this.stanceRow.childElementCount) {
      (["block", "dodge", "counter"] as Stance[]).forEach((st, i) => {
        const b = el("div", "stance hit", `<span class="key">${"QWE"[i]}</span>${bi(script.stances[st])}`);
        b.dataset.stance = st;
        b.title = script.stances[st].hint;
        b.addEventListener("click", () => this.onStanceClick?.(st));
        this.stanceRow.append(b);
      });
    }
    this.stanceRow.classList.toggle("hidden", !on);
    this.stanceRow.querySelectorAll<HTMLElement>(".stance").forEach((b) => b.classList.toggle("sel", b.dataset.stance === selected));
  }

  /** 정호's bubble. `body` is HTML; null hides it. */
  bubble(body: string | null, opts: { who?: Line; x?: number; y?: number; small?: boolean; tools?: boolean } = {}): void {
    if (body === null) {
      this.bubbleEl.classList.add("hidden");
      return;
    }
    const tools = opts.tools
      ? `<div class="tools"><span class="tool hit" data-tool="show"><span class="key">H</span><span class="tl">${bi(script.ui.showText)}</span></span><span class="tool hit" data-tool="again"><span class="key">R</span><span class="tl">${bi(script.ui.hearAgain)}</span></span></div>`
      : "";
    this.bubbleEl.innerHTML = (opts.who ? `<span class="who">${bi(opts.who)}</span>` : "") + body + tools;
    this.bubbleEl.classList.toggle("small", !!opts.small);
    this.bubbleEl.style.left = `${opts.x ?? 517}px`;
    this.bubbleEl.style.top = `${opts.y ?? 214}px`;
    this.bubbleEl.querySelectorAll<HTMLElement>(".tool").forEach((t) => t.addEventListener("click", () => this.onBubbleTool?.(t.dataset.tool as "show" | "again")));
    this.bubbleEl.classList.remove("hidden");
  }

  log(text: string | null): void {
    if (text) this.logEl.textContent = text;
    this.logEl.classList.toggle("on", !!text);
  }
}
