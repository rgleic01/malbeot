import type { Line } from "../rules/content";
import { fill } from "../rules/particles";

export type Vars = Record<string, string | number>;

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Korean with its English underneath; T shows or hides the English (body.show-en). */
export function bi(line: Line, ko?: Vars, en?: Vars): string {
  if (isTodo(line)) return `<span class="ko todo">${escapeHtml(fill(line.en, en ?? ko ?? {}))}</span>`;
  return `<span class="ko">${escapeHtml(fill(line.ko, ko ?? {}))}</span><span class="en">${escapeHtml(fill(line.en, en ?? ko ?? {}))}</span>`;
}

/** Not written yet: the content session will replace "TODO" with the Korean. */
export function isTodo(line: Pick<Line, "ko">): boolean {
  return line.ko.trim() === "TODO";
}

export function koText(line: Line, vars?: Vars): string {
  if (isTodo(line)) return fill(line.en, vars ?? {});
  return fill(line.ko, vars ?? {});
}

export function enText(line: Line, vars?: Vars): string {
  return fill(line.en, vars ?? {});
}

const EN_KEY = "malbeot-english";

/** T: English under every Korean line on screen. Remembered between visits. */
export function showEnglish(on?: boolean): boolean {
  const next = on ?? !document.body.classList.contains("show-en");
  document.body.classList.toggle("show-en", next);
  localStorage.setItem(EN_KEY, next ? "1" : "0");
  return next;
}

export function restoreEnglish(): void {
  document.body.classList.toggle("show-en", localStorage.getItem(EN_KEY) === "1");
}
