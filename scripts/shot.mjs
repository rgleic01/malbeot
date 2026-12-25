// Screenshots of the running game in Chrome (playwright-core, no browser download).
//   node scripts/shot.mjs <url> <out.png> [script.json]
// script.json: a list of steps: {"wait": ms} | {"key": "Enter"} | {"down": "Space"} | {"up": "Space"}
//   | {"shot": "file.png"} | {"click": [x, y]} | {"eval": "js"}
//   | {"until": "css selector", "press": "Digit1"}: presses the key every 1.5 s until the element is visible (30 s max).
// Without a script it waits 2 s and shoots.
// --fake-voice: pretends the browser has a ko-KR voice (each line "plays" for 0.9 s), since headless Chrome has none.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";

const fakeVoice = process.argv.includes("--fake-voice");
// --sound: the one exception to silent testing (ask Rob first). Logs each spoken line and still speaks it.
const withSound = process.argv.includes("--sound");
const [url, out, steps] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--autoplay-policy=no-user-gesture-required", ...(withSound ? [] : ["--mute-audio"])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
page.on("pageerror", (e) => logs.push(`pageerror: ${e.message}`));
if (fakeVoice) {
  await page.addInitScript(() => {
    const voice = { name: "Fake Yuna", lang: "ko-KR", default: false, localService: true, voiceURI: "fake" };
    const synth = {
      getVoices: () => [voice], speaking: false, pending: false, paused: false,
      speak(u) { window.__spoken = [...(window.__spoken ?? []), u.text]; setTimeout(() => u.onend?.(), 900); },
      cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {},
    };
    Object.defineProperty(window, "speechSynthesis", { value: synth });
    const Real = window.AudioContext;
    window.AudioContext = class extends Real { constructor(...a) { super(...a); window.__contexts = (window.__contexts ?? 0) + 1; } };
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  });
}
if (withSound) {
  await page.addInitScript(() => {
    const real = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = (u) => { (window.__spoken ??= []).push(u.text); real(u); };
  });
}
// --fake-voice replaces the speech engine (it can't reach the Mac's voices) and Chrome runs with --mute-audio,
// so it skips ?mute to let the game behave as if it had a voice.
await page.goto(withSound || fakeVoice ? url : withMute(url));
const plan = steps ? JSON.parse(readFileSync(steps, "utf8")) : [{ wait: 2000 }, { shot: out }];
for (const s of plan) {
  if (s.wait) await page.waitForTimeout(s.wait);
  if (s.key) await page.keyboard.press(s.key);
  if (s.down) await page.keyboard.down(s.down);
  if (s.up) await page.keyboard.up(s.up);
  if (s.click) await page.mouse.click(s.click[0], s.click[1]);
  if (s.until) {
    const t0 = Date.now();
    while (Date.now() - t0 < 30000 && !(await page.locator(s.until).first().isVisible().catch(() => false))) {
      if (s.press) await page.keyboard.press(s.press);
      await page.waitForTimeout(s.press ? 1500 : 200);
    }
  }
  if (s.eval) console.log("eval:", JSON.stringify(await page.evaluate(s.eval)));
  if (s.shot) await page.screenshot({ path: s.shot });
}
for (const l of logs) if (!l.startsWith("debug")) console.log(l);
await browser.close();

/** Every test run is silent: ?mute stops the effects and the voice (headless Chrome can still use the Mac's voices). */
function withMute(u) {
  const x = new URL(u);
  x.searchParams.set("mute", "");
  return x.toString();
}
