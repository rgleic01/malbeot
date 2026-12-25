import Phaser from "phaser";
import "@fontsource/noto-sans-kr/500.css";
import "@fontsource/noto-sans-kr/700.css";
import "@fontsource/noto-sans-kr/900.css";
import "./ui/ui.css";
import { ArenaScene } from "./scenes/ArenaScene";
import { ForestScene } from "./scenes/ForestScene";
import { TitleScene } from "./scenes/TitleScene";
import { WildScene } from "./scenes/WildScene";
import { sound } from "./audio/sound";
import { clock } from "./clock";
import { restoreEnglish } from "./ui/lang";

restoreEnglish();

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
  // ?dev, ?test and ?arena go straight to plan 01's battle screen; otherwise (and for ?dev=forest) the title screen.
  scene: ["dev", "test", "arena"].some((k) => new URLSearchParams(location.search).has(k)) && new URLSearchParams(location.search).get("dev") !== "forest" ? [ArenaScene, TitleScene, ForestScene, WildScene] : [TitleScene, ArenaScene, ForestScene, WildScene],
});
window.addEventListener("resize", fit);
fit();

if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;

// Sound starts on the first click or key; holding Space plays a turn at triple speed.
// Dev: ?slow=4 runs the game at quarter speed, for recording frame by frame.
const baseSpeed = 1 / (Number(new URLSearchParams(location.search).get("slow")) || 1);
clock.speed = baseSpeed;
window.addEventListener("pointerdown", () => sound.unlock(), { passive: true });
window.addEventListener("keydown", (e) => {
  sound.unlock();
  if (e.code === "Space") clock.speed = 3 * baseSpeed;
});
window.addEventListener("keyup", (e) => {
  if (e.code === "Space") clock.speed = baseSpeed;
});
window.addEventListener("blur", () => (clock.speed = baseSpeed));
