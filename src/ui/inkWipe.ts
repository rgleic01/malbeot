// A stroke of ink across the screen, between the forest and a fight. Drawn in art pixels (427 × 240, shown at 3×) with
// a ragged, dry-brush edge. It lives on #stage, above #ui, so it survives the change of scene underneath it.
const W = 427, H = 240;
const INK = [24, 20, 34];

let canvas: HTMLCanvasElement | undefined;
let edge: number[] = [];

function surface(): CanvasRenderingContext2D {
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.className = "ink-wipe";
    canvas.width = W;
    canvas.height = H;
    document.getElementById("stage")!.append(canvas);
  }
  return canvas.getContext("2d")!;
}

/** A ragged edge: each row ends a little ahead of or behind the stroke, in bristle-like bands, with a slight slant. */
function newEdge(): void {
  edge = [];
  let wander = 0;
  for (let y = 0; y < H; y++) {
    if (y % 3 === 0) wander += (Math.random() - 0.5) * 10;
    wander *= 0.9;
    const bristle = Math.random() < 0.12 ? -18 - Math.random() * 30 : 0;
    edge.push(wander + bristle + (y - H / 2) * 0.18 + Math.sin(y * 0.11) * 4);
  }
}

/** Fills each row from `from(y)` to `to(y)`, with dry specks just past the wet edge. */
function paint(g: CanvasRenderingContext2D, from: (y: number) => number, to: (y: number) => number): void {
  const img = g.createImageData(W, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    const a = Math.max(0, Math.round(from(y))), b = Math.min(W, Math.round(to(y)));
    for (let x = a; x < b; x++) {
      const i = (y * W + x) * 4;
      d[i] = INK[0]; d[i + 1] = INK[1]; d[i + 2] = INK[2]; d[i + 3] = 255;
    }
    // Dry brush: a few specks beyond the edge.
    for (let k = 0; k < 3; k++) {
      const x = b + Math.floor(Math.random() * 14);
      if (x >= 0 && x < W && Math.random() < 0.5) {
        const i = (y * W + x) * 4;
        d[i] = INK[0]; d[i + 1] = INK[1]; d[i + 2] = INK[2]; d[i + 3] = 230;
      }
    }
  }
  g.putImageData(img, 0, 0);
}

function run(ms: number, frame: (t: number) => void): Promise<void> {
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      frame(t);
      if (t < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

const easeIn = (t: number) => t * t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

/** The stroke sweeps in from the left until the screen is ink. */
export function inkCover(ms = 280): Promise<void> {
  const g = surface();
  canvas!.style.display = "block";
  newEdge();
  return run(ms, (t) => {
    const head = -60 + (W + 120) * easeIn(t);
    paint(g, () => 0, (y) => head + edge[y]);
  });
}

/** The stroke carries on to the right, uncovering the screen behind it. */
export function inkReveal(ms = 300): Promise<void> {
  const g = surface();
  newEdge();
  return run(ms, (t) => {
    const tail = -60 + (W + 120) * easeOut(t);
    paint(g, (y) => tail + edge[y], () => W);
  }).then(() => {
    if (canvas) canvas.style.display = "none";
  });
}
