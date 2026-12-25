// A scripted playthrough: presses keys on a rhythm and takes a screenshot every few seconds.
//   node scripts/play.mjs <url> <out-dir> <seconds> [keys]
// keys: a comma list cycled every 900 ms (default "Enter"). Use e.g. "Digit2,Enter" to vary moves.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const [url, dir, seconds, keys = "Enter", every = "2500"] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--mute-audio"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("pageerror:", e.message));
page.on("console", (m) => ((m.type() === "error" && !m.text().includes("404")) || m.text().startsWith("turn")) && console.log(m.text()));
await page.goto(withMute(url));
await page.waitForTimeout(1200);
const list = keys.split(",");
const t0 = Date.now();
let n = 0, k = 0, lastShot = 0;
while (Date.now() - t0 < Number(seconds) * 1000) {
  const key = list[k++ % list.length];
  if (key === "HoldSpace") { await page.keyboard.down("Space"); await page.waitForTimeout(800); await page.keyboard.up("Space"); }
  else await page.keyboard.press(key);
  await page.waitForTimeout(900);
  if (Date.now() - lastShot > Number(every)) {
    lastShot = Date.now();
    await page.screenshot({ path: `${dir}/s${String(n++).padStart(3, "0")}.png` });
  }
}
await browser.close();
console.log(`${n} shots`);

/** Every test run is silent: ?mute stops the effects and the voice (headless Chrome can still use the Mac's voices). */
function withMute(u) {
  const x = new URL(u);
  x.searchParams.set("mute", "");
  return x.toString();
}
