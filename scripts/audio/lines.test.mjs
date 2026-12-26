import { join } from "node:path";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { audioFileName, castFor, collectLines, lineKey } from "./lines.mjs";

const root = join(import.meta.dirname, "..", "..");
const lines = collectLines(join(root, "content"));
const config = JSON.parse(readFileSync(join(root, "content", "voices.json"), "utf8"));
const spirits = JSON.parse(readFileSync(join(root, "content", "battle", "spirits.json"), "utf8")).spirits;
const script = JSON.parse(readFileSync(join(root, "content", "battle", "script.json"), "utf8"));

describe("collectLines", () => {
  it("finds 정호's lines and shouts, every move name and each first word, once each", () => {
    expect(lines.filter((l) => l.kind === "shout" && l.voice === "jeongho")).toHaveLength(script.shouts.length + script.longShouts.length);
    // The people on the road shout in their own voices, and never say your answers.
    expect(lines.filter((l) => l.kind === "shout" && l.voice === "bamjumneun").length).toBeGreaterThan(0);
    expect(lines.some((l) => l.source.endsWith(".now") || l.source.endsWith(".later"))).toBe(false);
    expect(lines.some((l) => l.voice === "jeongho" && l.text === script.rival.start.ko)).toBe(true);
    expect(lines.some((l) => l.text === script.rival.name.ko)).toBe(false);
    for (const [id, s] of Object.entries(spirits)) {
      if (s.firstWord) expect(lines.some((l) => l.voice === id && l.kind === "firstWord")).toBe(true);
    }
    expect(new Set(lines.map((l) => l.key)).size).toBe(lines.length);
  });

  it("keys lines the way the game looks them up", () => {
    expect(lineKey("move", "x")).toBe("move|x");
    for (const l of lines) expect(l.key).toBe(`${l.voice}|${l.text}`);
  });

  it("has a cast for every voice, with notes kept out of the text", () => {
    for (const l of lines) {
      const cast = castFor(l, config);
      expect(cast, l.voice).toBeDefined();
      // null until it is cast; then a Gemini voice name.
      if (cast.voice !== null) expect(cast.voice).toMatch(/^[A-Z][a-z]+$/);
      expect(cast.style.length).toBeGreaterThan(10);
    }
  });

  it("names files by everything that shapes the sound", () => {
    const l = lines[0];
    const cast = castFor(l, config);
    expect(audioFileName(l, cast, "m")).toBe(audioFileName(l, cast, "m"));
    expect(audioFileName(l, cast, "m")).not.toBe(audioFileName(l, { ...cast, style: "other" }, "m"));
    expect(audioFileName(l, cast, "m")).toMatch(new RegExp(`^${l.voice}-[0-9a-f]{16}\\.mp3$`));
  });
});
