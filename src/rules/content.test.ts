import { describe, expect, it } from "vitest";
import { moves } from "./content";

describe("moves.json", () => {
  it("gives every move a one-line English hint", () => {
    for (const [id, move] of Object.entries(moves)) {
      expect(move.hint, id).toBeTruthy();
      expect(move.hint!.length, id).toBeLessThanOrEqual(90);
    }
  });
});
