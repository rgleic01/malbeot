/*
 * Learning a move with four already (plan 03): the new move beside the old ones, each with its line; choose what makes
 * room, or "not now". The plain hit can't be chosen. Also the inn's swap: pick a move it once knew to come in.
 * Keys: ↑/↓ (or W/S) choose, Enter takes it, Esc is "not now".
 */
import { moves, types, type Line } from "../rules/content";
import { forestScript } from "../world/forestContent";
import { bi } from "./lang";

const L = forestScript.learn;

export type Choice = { move: string; locked?: boolean };

function row(c: Choice, extra = ""): string {
  const m = moves[c.move];
  const badge = m.type ? `<span class="badge" style="background:${types[m.type].color}">${bi(types[m.type])}</span>` : `<span class="badge plain">—</span>`;
  const power = m.power ? `<span class="lp-power">${m.power}</span>` : `<span class="lp-power"></span>`;
  return `<span class="lp-name">${bi(m)}</span>${badge}${power}<span class="lp-hint">${c.locked ? `<i>${bi(L.keep)}</i>` : m.hint ?? ""}</span>${extra}`;
}

/** A list to choose from; resolves with the chosen index, or -1 for not now. */
export function choose(parent: HTMLElement, title: string, top: string, choices: Choice[], setKeys: (h?: (k: { code: string }) => void) => void, withNotNow = true): Promise<number> {
  const root = document.createElement("div");
  root.className = "learn-ui";
  const items = [...choices.map((c) => row(c)), ...(withNotNow ? [`<span class="lp-name">${bi(L.notNow)}</span>`] : [])];
  root.innerHTML = `<div class="lp-title">${title}</div>${top}<div class="lp-list">${items.map((h, i) => `<div class="lp-row hit${choices[i]?.locked ? " locked" : ""}${i === choices.length ? " notnow" : ""}" data-i="${i}">${h}</div>`).join("")}</div>` +
    `<div class="lp-foot">↑↓ choose · Enter · Esc ${withNotNow ? "not now" : "back"}</div>`;
  parent.append(root);
  const rows = [...root.querySelectorAll<HTMLElement>(".lp-row")];
  let sel = choices.findIndex((c) => !c.locked);
  const show = () => rows.forEach((r, i) => r.classList.toggle("sel", i === sel));
  show();
  return new Promise((resolve) => {
    const done = (i: number) => {
      if (i >= 0 && i < choices.length && choices[i].locked) return;
      setKeys(undefined);
      root.remove();
      resolve(i >= choices.length ? -1 : i);
    };
    const step = (d: number) => {
      for (let n = 0; n < rows.length; n++) {
        sel = (sel + d + rows.length) % rows.length;
        if (!choices[sel]?.locked) break;
      }
      show();
    };
    rows.forEach((r, i) => {
      r.addEventListener("mouseenter", () => !choices[i]?.locked && ((sel = i), show()));
      r.addEventListener("click", () => done(i));
    });
    setKeys((k) => {
      if (k.code === "ArrowUp" || k.code === "KeyW") step(-1);
      else if (k.code === "ArrowDown" || k.code === "KeyS") step(1);
      else if (k.code === "Enter" || k.code === "NumpadEnter" || k.code === "Space" || k.code === "KeyE") done(sel);
      else if (k.code === "Escape" || k.code === "Backspace") done(-1);
    });
  });
}

/** With four moves already: which one makes room for `move`? Resolves with the move to forget, or null. */
export async function makeRoom(parent: HTMLElement, name: string, nameEn: string, known: string[], plain: string, move: string, setKeys: (h?: (k: { code: string }) => void) => void): Promise<string | null> {
  const title = bi(L.wants, { A: name, M: moves[move].ko }, { A: nameEn, M: moves[move].en });
  const top = `<div class="lp-new">${row({ move })}</div>`;
  const i = await choose(parent, title, top, known.map((m) => ({ move: m, locked: m === plain })), setKeys);
  return i < 0 ? null : known[i];
}

export const learnLine = (k: string): Line => L[k];
