import { afterEach, describe, expect, it, vi } from "vitest";

async function withManifest(files: Record<string, string> | undefined) {
  vi.resetModules();
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined });
  vi.stubGlobal("fetch", async () =>
    files ? new Response(JSON.stringify({ format: 1, files }), { status: 200 }) : new Response("", { status: 404 }));
  return import("./speech");
}

afterEach(() => vi.unstubAllGlobals());

describe("recordingFor", () => {
  it("finds the line in its own voice, else the same text in another voice", async () => {
    const { recordingFor } = await withManifest({ "jeongho|자, 한판 붙자!": "j-1.mp3", "kitten|밥.": "k-1.mp3" });
    expect(await recordingFor("자, 한판 붙자!", "jeongho")).toBe("audio/j-1.mp3");
    expect(await recordingFor("밥.", "jeongho")).toBe("audio/k-1.mp3");
    expect(await recordingFor("없는 줄")).toBeUndefined();
  });

  it("has no recordings without a manifest", async () => {
    const { recordingFor } = await withManifest(undefined);
    expect(await recordingFor("밥.", "kitten")).toBeUndefined();
  });
});

describe("findKoreanVoice", () => {
  it("prefers a natural Korean voice and ignores other languages", async () => {
    const { findKoreanVoice } = await withManifest(undefined);
    const v = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;
    expect(findKoreanVoice([v("Samantha", "en-US"), v("Yuna", "ko-KR"), v("Microsoft SunHi Online (Natural)", "ko-KR")])?.name).toBe("Microsoft SunHi Online (Natural)");
    expect(findKoreanVoice([v("Yuna", "ko_KR")])?.name).toBe("Yuna");
    expect(findKoreanVoice([v("Samantha", "en-US")])).toBeUndefined();
  });
});
