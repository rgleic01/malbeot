// Records the running game as numbered JPEG frames via Chrome's screencast (playwright-core + Chrome).
//   node scripts/record.mjs <url> <out-dir> <seconds> [script.json]   (same steps as shot.mjs, run while recording)
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
const [url, dir, seconds, steps] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--mute-audio"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.goto(withMute(url));
const cdp = await page.context().newCDPSession(page);
let n = 0;
cdp.on("Page.screencastFrame", async (f) => {
  writeFileSync(`${dir}/f${String(n++).padStart(5, "0")}.jpg`, Buffer.from(f.data, "base64"));
  await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 80, everyNthFrame: 1 });
const t0 = Date.now();
for (const s of steps ? JSON.parse(readFileSync(steps, "utf8")) : []) {
  if (s.wait) await page.waitForTimeout(s.wait);
  if (s.key) await page.keyboard.press(s.key);
  if (s.down) await page.keyboard.down(s.down);
  if (s.up) await page.keyboard.up(s.up);
  if (s.click) await page.mouse.click(s.click[0], s.click[1]);
}
await page.waitForTimeout(Math.max(0, Number(seconds) * 1000 - (Date.now() - t0)));
await cdp.send("Page.stopScreencast");
await browser.close();
console.log(`${n} frames in ${seconds}s`);

/** Every test run is silent: ?mute stops the effects and the voice (headless Chrome can still use the Mac's voices). */
function withMute(u) {
  const x = new URL(u);
  x.searchParams.set("mute", "");
  return x.toString();
}
