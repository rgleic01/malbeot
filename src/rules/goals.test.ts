import { describe, expect, it } from "vitest";
import { newSave } from "../state/save";
import { bookPages, currentGoal, GOALS } from "./goals";

const fresh = () => newSave("Test", "norangi", { x: 1, y: 1 });

describe("the goal line", () => {
  it("goes in order: 에일로이, a catch, a hunt, 정호, a bed, the night, growing up, then the book", () => {
    const s = fresh();
    const seen: string[] = [];
    seen.push(currentGoal(s)!.id);
    s.flags.aloy = true;
    seen.push(currentGoal(s)!.id);
    s.book.solbangul = { seen: 1, caught: 1 };
    seen.push(currentGoal(s)!.id);
    s.flags.hunted = true;
    seen.push(currentGoal(s)!.id);
    s.flags.jeongho = true;
    seen.push(currentGoal(s)!.id);
    s.flags.slept = true;
    seen.push(currentGoal(s)!.id);
    s.flags.night = true;
    seen.push(currentGoal(s)!.id);
    s.team[0].id = "gaehoju";
    seen.push(currentGoal(s)!.id);
    for (const id of bookPages(s)) s.book[id] = { seen: 1, caught: 1 };
    expect(currentGoal(s)).toBeUndefined();
    expect(seen).toEqual(["aloy", "catch", "hunt", "jeongho", "sleep", "night", "grow", "book"]);
  });

  it("doesn't count your kitten as a catch", () => {
    const s = fresh();
    s.flags.aloy = true;
    expect(currentGoal(s)!.id).toBe("catch");
  });

  it("skips a goal the game has no check for yet", () => {
    const s = fresh();
    expect(currentGoal(s, [{ id: "x", done: "nothing", line: { ko: "TODO", en: "x" } }, GOALS[0]])!.id).toBe("aloy");
  });

  it("has ten pages: your kitten and the nine wild spirits", () => {
    expect(bookPages(fresh())).toHaveLength(10);
  });
});
