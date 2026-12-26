import { describe, expect, it } from "vitest";
import { clueKey, logAnswer } from "./answers";

describe("the answer log", () => {
  it("counts heard, right, wrong and with English showing", () => {
    const log = {};
    logAnswer(log, clueKey("바위 옆에 있어요."), "right", false);
    logAnswer(log, clueKey("바위 옆에 있어요."), "wrong", true);
    logAnswer(log, clueKey("바위 옆에 있어요."), "heard", false);
    expect(log).toEqual({ "clue|바위 옆에 있어요.": { heard: 3, right: 1, wrong: 1, en: 1 } });
  });
});
