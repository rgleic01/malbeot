// A scripted playthrough: presses keys on a rhythm and takes a screenshot every few seconds.
//   node scripts/play.mjs <url> <out-dir> <seconds> [keys]
// keys: a comma list cycled every 900 ms (default "Enter"). Use e.g. "Digit2,Enter" to vary moves.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const [url, dir, seconds, keys = "Enter", every = "2500"] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("pageerror:", e.message));
page.on("console", (m) => ((m.type() === "error" && !m.text().includes("404")) || m.text().startsWith("turn")) && console.log(m.text()));
await page.goto(url);
await page.waitForTimeout(1200);
const list = keys.split(",");
const t0 = Date.now();
let n = 0, k = 0, lastShot = 0;
while (Date.now() - t0 < Number(seconds) * 1000) {
  await page.keyboard.press(list[k++ % list.length]);
  await page.waitForTimeout(900);
  if (Date.now() - lastShot > Number(every)) {
    lastShot = Date.now();
    await page.screenshot({ path: `${dir}/s${String(n++).padStart(3, "0")}.png` });
  }
}
await browser.close();
console.log(`${n} shots`);
