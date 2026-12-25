// The team list: who travels with you (up to six), and, at the inn yard, who rests in the jars. Used by the team screen
// (C), the jars, and "who's going out?" in a fight. Arrows and Enter, or the mouse; Esc backs out when allowed.
import { playSfx } from "../audio/sfx";
import { script, spirits, types, type Line } from "../rules/content";
import { maxHp, type Member } from "../rules/wild";
import { bi } from "./lang";

export type Pick = { list: "team" | "jars"; i: number };

export class TeamList {
  readonly root = document.createElement("div");
  private rows: { list: "team" | "jars"; i: number; el: HTMLElement }[] = [];
  private sel = 0;
  onPick?: (p: Pick) => void;
  onBack?: () => void;

  constructor(parent: HTMLElement, private opts: { title: Line; team: Member[]; jars?: Member[]; jarsTitle?: Line; emptyJars?: Line; foot?: string; note?: string; active?: number }) {
    this.root.className = "team-ui";
    parent.append(this.root);
    this.render();
  }

  private row(m: Member, list: "team" | "jars", i: number): HTMLElement {
    const sp = spirits[m.id];
    const max = maxHp(m);
    const f = Math.max(0, Math.min(1, m.hp / max));
    const el = document.createElement("div");
    el.className = `team-row hit${m.hp <= 0 ? " out" : ""}${list === "team" && i === this.opts.active ? " active" : ""}`;
    el.innerHTML =
      `<span class="tr-name">${bi(sp)}${m.rare ? ` <span class="tr-odd">★</span>` : ""}</span>` +
      `<span class="badge" style="background:${types[sp.type].color}">${bi(types[sp.type])}</span>` +
      `<span class="tr-lvl">${bi(script.ui.level, { N: m.level }, { N: m.level })}</span>` +
      `<span class="tr-hp"><span class="hp-track"><span class="hp-fill${f <= 0.2 ? " very-low" : f <= 0.5 ? " low" : ""}" style="width:${f * 100}%"></span></span><span class="tr-num">${m.hp}/${max}</span></span>`;
    const index = this.rows.length;
    el.addEventListener("mouseenter", () => this.select(index));
    el.addEventListener("click", () => this.pick(index));
    this.rows.push({ list, i, el });
    return el;
  }

  render(keep = true): void {
    const at = keep ? this.sel : 0;
    this.rows = [];
    const o = this.opts;
    const col = (title: Line, list: Member[], kind: "team" | "jars", empty?: Line) => {
      const c = document.createElement("div");
      c.className = "team-col";
      c.innerHTML = `<div class="team-title">${bi(title)}</div>`;
      list.forEach((m, i) => c.append(this.row(m, kind, i)));
      if (!list.length && empty) c.insertAdjacentHTML("beforeend", `<div class="team-empty">${bi(empty)}</div>`);
      return c;
    };
    const cols = document.createElement("div");
    cols.className = "team-cols";
    cols.append(col(o.title, o.team, "team"));
    if (o.jars) cols.append(col(o.jarsTitle!, o.jars, "jars", o.emptyJars));
    this.root.replaceChildren(cols);
    if (o.note) this.root.insertAdjacentHTML("beforeend", `<div class="team-note">${o.note}</div>`);
    if (o.foot) this.root.insertAdjacentHTML("beforeend", `<div class="team-foot">${o.foot}</div>`);
    this.select(Math.min(at, this.rows.length - 1));
  }

  setNote(html: string | undefined): void {
    this.opts.note = html;
    this.render();
  }

  private select(i: number): void {
    if (!this.rows.length) return;
    this.sel = (i + this.rows.length) % this.rows.length;
    this.rows.forEach((r, k) => r.el.classList.toggle("sel", k === this.sel));
  }

  private pick(i: number): void {
    const r = this.rows[i];
    if (r) this.onPick?.({ list: r.list, i: r.i });
  }

  key(code: string): void {
    const teamRows = this.rows.filter((r) => r.list === "team").length;
    if (code === "ArrowUp" || code === "KeyW") (this.select(this.sel - 1), playSfx("move"));
    else if (code === "ArrowDown" || code === "KeyS") (this.select(this.sel + 1), playSfx("move"));
    else if ((code === "ArrowRight" || code === "KeyD") && this.opts.jars && this.sel < teamRows && this.rows.length > teamRows) (this.select(teamRows), playSfx("move"));
    else if ((code === "ArrowLeft" || code === "KeyA") && this.sel >= teamRows) (this.select(0), playSfx("move"));
    else if (code === "Enter" || code === "NumpadEnter" || code === "Space" || code === "KeyE") this.pick(this.sel);
    else if (code === "Escape" || code === "Backspace" || code === "KeyC") this.onBack?.();
  }

  destroy(): void {
    this.root.remove();
  }
}
