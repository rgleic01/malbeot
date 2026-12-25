import Phaser from "phaser";
import "@fontsource/noto-sans-kr/500.css";
import "@fontsource/noto-sans-kr/700.css";
import "@fontsource/noto-sans-kr/900.css";
import "./ui/ui.css";
import { ArenaScene } from "./scenes/ArenaScene";

const stage = document.getElementById("stage")!;

/** Fits the 1280×720 stage (canvas and DOM layer together) into the window. */
function fit(): void {
  const k = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${k})`;
  stage.style.left = `${(window.innerWidth - 1280 * k) / 2}px`;
  stage.style.top = `${(window.innerHeight - 720 * k) / 2}px`;
  game.scale.refresh();
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: 1280,
  height: 720,
  pixelArt: true,
  backgroundColor: "#1b2433",
  scale: { mode: Phaser.Scale.NONE },
  audio: { noAudio: true },
  scene: [ArenaScene],
});
window.addEventListener("resize", fit);
fit();

if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
