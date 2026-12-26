// The goal line, top right: one short sentence saying what to do next (content/forest/goals.json). T shows the English.
import type { Goal } from "../rules/goals";
import { bi } from "./lang";

export class GoalLine {
  private root = document.createElement("div");
  private shown?: string;

  constructor(parent: HTMLElement) {
    this.root.className = "goal-line";
    parent.append(this.root);
  }

  /** Shows this goal (or nothing). A new goal slides in; the same one does nothing. */
  set(goal: Goal | undefined): void {
    const id = goal?.id ?? "";
    if (id === this.shown) return;
    const first = this.shown === undefined;
    this.shown = id;
    this.root.innerHTML = goal ? `<span class="goal-mark">◆</span><span class="goal-text">${bi(goal.line)}</span>` : "";
    this.root.classList.toggle("on", !!goal);
    if (!first && goal) {
      this.root.classList.remove("new");
      void this.root.offsetWidth;
      this.root.classList.add("new");
    }
  }
}
