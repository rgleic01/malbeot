import Phaser from "phaser";

/*
 * Tiny pixel bitmaps for effects, drawn into textures at art resolution (shown at 3×).
 * No image files. Each row is a string; each character a palette key, "." transparent.
 */

const BITMAPS: Record<string, { palette: Record<string, string>; rows: string[] }> = {
  leaf: {
    palette: { a: "#2f6b2a", b: "#4c8a3c", c: "#7fc35a" },
    rows: [
      "...aa",
      "..abc",
      ".abca",
      "abba.",
      "aa...",
    ],
  },
  petal: {
    palette: { a: "#c4607e", b: "#f39ab4", c: "#ffd6e2" },
    rows: [
      ".ab.",
      "abcb",
      "abba",
      ".aa.",
    ],
  },
  fish: {
    palette: { o: "#2b3a5a", a: "#e8743a", b: "#ffb35a", w: "#ffffff", e: "#1b1b2b" },
    rows: [
      "....oooo.....",
      "..oobbbboo..o",
      ".obbbbbbbbooo",
      "obwebbbbbbbao",
      "obbbbbbbaaao.",
      ".oaaaaaaaaooo",
      "..ooaaaaoo..o",
      "....oooo.....",
    ],
  },
  drop: {
    palette: { a: "#2a6aa0", b: "#5ab0e8", c: "#d8f2ff" },
    rows: [
      ".a.",
      "aba",
      "bcb",
      ".b.",
    ],
  },
  sweat: {
    palette: { a: "#3a7fb0", b: "#a8dcf5", c: "#ffffff" },
    rows: [
      "..a..",
      ".aba.",
      "abcba",
      "abbba",
      ".aaa.",
    ],
  },
  zee: {
    palette: { a: "#33252b", b: "#f5ecd6" },
    rows: [
      "aaaaaa",
      "abbbba",
      "aaabba",
      ".abba.",
      "abbaaa",
      "abbbba",
      "aaaaaa",
    ],
  },
  heart: {
    palette: { a: "#8a2a3a", b: "#e85a6a", c: "#ffb0b8" },
    rows: [
      ".aa.aa.",
      "abcabba",
      "abbbbba",
      ".abbba.",
      "..aba..",
      "...a...",
    ],
  },
  bubble: {
    palette: { a: "#33252b", b: "#ffffff" },
    rows: [
      ".aaa.",
      "abbba",
      "abbba",
      "abbba",
      ".aaa.",
    ],
  },
  fireball: {
    palette: { a: "#a8321a", b: "#d9542a", c: "#ff9a3a", d: "#ffe08a", e: "#ffffff" },
    rows: [
      "....aa...",
      "..aabba..",
      ".abccbba.",
      "abcddcba.",
      "abcdedcba",
      "abcddcba.",
      ".abccbba.",
      "..aabba..",
      "....aa...",
    ],
  },
  waterball: {
    palette: { a: "#1e4f7a", b: "#3a7fb0", c: "#6ab8e8", d: "#d8f2ff" },
    rows: [
      "..aaaa..",
      ".abbbba.",
      "abbcddba",
      "abccddba",
      "abcccbba",
      "abbcbbba",
      ".abbbba.",
      "..aaaa..",
    ],
  },
};

function drawBitmap(scene: Phaser.Scene, key: string, palette: Record<string, string>, rows: string[]): void {
  if (scene.textures.exists(key)) return;
  const w = Math.max(...rows.map((r) => r.length));
  const tex = scene.textures.createCanvas(key, w, rows.length)!;
  const ctx = tex.getContext();
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === ".") return;
    ctx.fillStyle = palette[ch];
    ctx.fillRect(x, y, 1, 1);
  }));
  tex.refresh();
}

/** A big wave, 150×96 art pixels, rolling to the left: a sloped back, a hollow face and a curling lip. */
function drawWave(scene: Phaser.Scene): void {
  if (scene.textures.exists("wave")) return;
  const W = 150;
  const H = 96;
  const tex = scene.textures.createCanvas("wave", W, H)!;
  const ctx = tex.getContext();
  const LIP = 30; // where the crest is highest
  const crest = Math.round(H * 0.16);
  const back = (x: number) => Math.round(crest + (H * 0.78) * ((x - LIP) / (W - LIP)) ** 1.6 + Math.sin(x / 6) * 1.5);
  // The hollow under the lip: the face curves in from the crest down to the ground in front.
  const face = (x: number) => Math.round(crest + 6 + (H - crest - 6) * (1 - (x / LIP) ** 0.7));
  const px = (x: number, y: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  };
  const shade = (x: number, y: number, depth: number) => (depth < 2 ? "#ffffff" : depth < 5 ? "#bfe8f8" : depth < 12 ? "#5ab0e8" : (x * 3 + y) % 11 === 0 ? "#5ab0e8" : depth < 34 ? "#3a7fb0" : "#245f8f");
  for (let x = LIP; x < W; x++) {
    const y0 = back(x);
    for (let y = y0; y < H; y++) px(x, y, shade(x, y, y - y0));
  }
  for (let x = 0; x < LIP; x++) {
    const y0 = face(x);
    for (let y = y0; y < H; y++) px(x, y, y - y0 < 2 ? "#bfe8f8" : shade(x, y, 10 + (y - y0)));
  }
  // The lip curls forward over the hollow.
  for (let a = 0; a <= Math.PI * 1.15; a += 0.015) {
    const r = 15 - a * 4;
    const x = Math.round(LIP - Math.sin(a) * r * 1.4);
    const y = Math.round(crest + 15 - Math.cos(a) * r);
    for (let k = -2; k <= 2; k++) px(x, y + k, k === -2 ? "#ffffff" : k === -1 ? "#ffffff" : k === 0 ? "#bfe8f8" : "#5ab0e8");
  }
  // Foam flecks on the back.
  for (let i = 0; i < 70; i++) {
    const x = LIP + Math.floor(Math.random() * (W - LIP));
    const y = back(x) + 5 + Math.floor(Math.random() * 30);
    if (y < H) px(x, y, "#d8f2ff");
  }
  tex.refresh();
}

/** A thought cloud, 40×28 art pixels: white with an ink outline and bumpy edges. */
function drawCloud(scene: Phaser.Scene): void {
  if (scene.textures.exists("cloud")) return;
  const W = 40;
  const H = 28;
  const tex = scene.textures.createCanvas("cloud", W, H)!;
  const ctx = tex.getContext();
  const puffs = [[12, 12, 9], [22, 9, 9], [30, 13, 8], [20, 18, 9], [10, 17, 7], [30, 19, 6]];
  const inside = (x: number, y: number, grow = 0) => puffs.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= (r + grow) ** 2);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (inside(x + 0.5, y + 0.5)) ctx.fillStyle = "#ffffff";
      else if (inside(x + 0.5, y + 0.5, 1.2)) ctx.fillStyle = "#33252b";
      else continue;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  tex.refresh();
}

export function makeTextures(scene: Phaser.Scene): void {
  for (const [key, b] of Object.entries(BITMAPS)) drawBitmap(scene, key, b.palette, b.rows);
  drawWave(scene);
  drawCloud(scene);
}
