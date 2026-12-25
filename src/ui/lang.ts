import type { Line } from "../rules/content";
import { fill } from "../rules/particles";

export type Vars = Record<string, string | number>;

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Korean with its English underneath; T shows or hides the English (body.show-en). */
export function bi(line: Line, ko?: Vars, en?: Vars): string {
  return `<span class="ko">${escapeHtml(fill(line.ko, ko ?? {}))}</span><span class="en">${escapeHtml(fill(line.en, en ?? ko ?? {}))}</span>`;
}

export function koText(line: Line, vars?: Vars): string {
  return fill(line.ko, vars ?? {});
}

export function enText(line: Line, vars?: Vars): string {
  return fill(line.en, vars ?? {});
}

export function showEnglish(on?: boolean): boolean {
  const next = on ?? !document.body.classList.contains("show-en");
  document.body.classList.toggle("show-en", next);
  return next;
}
