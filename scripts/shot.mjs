// Screenshots of the running game in Chrome (playwright-core, no browser download).
//   node scripts/shot.mjs <url> <out.png> [script.json]
// script.json: a list of steps: {"wait": ms} | {"key": "Enter"} | {"down": "Space"} | {"up": "Space"}
//   | {"shot": "file.png"} | {"click": [x, y]} | {"eval": "js"}. Without a script it waits 2 s and shoots.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";

const [url, out, steps] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
page.on("pageerror", (e) => logs.push(`pageerror: ${e.message}`));
await page.goto(url);
const plan = steps ? JSON.parse(readFileSync(steps, "utf8")) : [{ wait: 2000 }, { shot: out }];
for (const s of plan) {
  if (s.wait) await page.waitForTimeout(s.wait);
  if (s.key) await page.keyboard.press(s.key);
  if (s.down) await page.keyboard.down(s.down);
  if (s.up) await page.keyboard.up(s.up);
  if (s.click) await page.mouse.click(s.click[0], s.click[1]);
  if (s.eval) console.log("eval:", JSON.stringify(await page.evaluate(s.eval)));
  if (s.shot) await page.screenshot({ path: s.shot });
}
for (const l of logs) if (!l.startsWith("debug")) console.log(l);
await browser.close();
