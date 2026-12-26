// Tips (plan 03): one line for each rule, the first time it matters (content/tips.json). Always with English, even
// with T off. Never two at once: they wait their turn. The box lives outside #ui, so a scene change doesn't lose it.
import tipsJson from "../../content/tips.json";
import type { Line } from "../rules/content";
import { escapeHtml, isTodo } from "./lang";

export type Tip = { id: string; trigger: string; topic: string; line: Line };
export const TIPS = tipsJson.tips as Tip[];

type Seen = { tipsSeen: string[] };
const queue: Tip[] = [];
let showing: HTMLElement | undefined;

/** The moment `trigger` has come: shows its tips that haven't been seen yet, one at a time. */
export function tip(save: Seen, trigger: string): void {
  for (const t of TIPS) {
    if (t.trigger !== trigger || save.tipsSeen.includes(t.id)) continue;
    save.tipsSeen.push(t.id);
    queue.push(t);
  }
  pump();
}

/** The tips seen so far, in the order of tips.json, for the help page. */
export const seenTips = (save: Seen): Tip[] => TIPS.filter((t) => save.tipsSeen.includes(t.id));

export function tipHtml(t: Tip): string {
  return isTodo(t.line)
    ? `<div class="tip-ko">${escapeHtml(t.line.en)}</div>`
    : `<div class="tip-ko">${escapeHtml(t.line.ko)}</div><div class="tip-en">${escapeHtml(t.line.en)}</div>`;
}

function pump(): void {
  if (showing || !queue.length) return;
  const t = queue.shift()!;
  const box = document.createElement("div");
  box.className = "tip-box";
  box.innerHTML = `<div class="tip-mark">!</div><div class="tip-body">${tipHtml(t)}</div>`;
  (document.getElementById("stage") ?? document.body).append(box);
  showing = box;
  const ms = Math.min(11000, 4000 + t.line.en.length * 55);
  let gone = false;
  const hide = () => {
    if (gone) return;
    gone = true;
    box.classList.add("going");
    window.setTimeout(() => {
      box.remove();
      showing = undefined;
      window.setTimeout(pump, 500);
    }, 300);
  };
  box.addEventListener("click", hide);
  window.setTimeout(hide, ms);
}

/** Test scripts: the tip on screen, if any. */
export const tipShowing = (): string | undefined => showing?.innerText;
