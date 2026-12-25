import Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { FORCED_MUTE, sound } from "../audio/sound";
import { stopSpeaking } from "../audio/speech";
import { clock } from "../clock";
import { eraseSlot, loadSlot, SLOTS, slotSummary } from "../state/save";
import { askName, askYesNo, TitleUi, type SlotView } from "../ui/forestUi";
import { showEnglish } from "../ui/lang";
import { notice } from "../ui/screens";
import { forestScript } from "../world/forestContent";
import { loadBackdrop, Stage } from "./stage";

/** The title screen over the dusk forest: two slots, one per player. A new game starts with picking a kitten. */
export class TitleScene extends Phaser.Scene {
  private ui!: HTMLElement;
  private menu?: TitleUi;
  private busy = false;

  constructor() {
    super("title");
  }

  preload(): void {
    loadBackdrop(this, "forest-dusk");
  }

  create(): void {
    clock.cancelAll();
    stopSpeaking();
    new Stage(this, "forest-dusk");
    this.ui = document.getElementById("ui")!;
    this.ui.replaceChildren();
    this.show();
    const onKey = (e: KeyboardEvent) => this.key(e);
    window.addEventListener("keydown", onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener("keydown", onKey));
  }

  update(_t: number, dt: number): void {
    clock.tick(dt);
  }

  private show(): void {
    this.menu?.destroy();
    const views: SlotView[] = [];
    for (let i = 0; i < SLOTS; i++) {
      const s = loadSlot(i);
      views.push(s ? { name: s.name, ...slotSummary(s) } : null);
    }
    this.menu = new TitleUi(this.ui, views);
    this.menu.onPick = (i) => void this.pick(i);
    this.menu.onErase = (i) => void this.erase(i);
  }

  private key(e: KeyboardEvent): void {
    if (this.busy || !this.menu) return;
    if ((e.target as HTMLElement | null)?.tagName === "INPUT") return;
    switch (e.code) {
      case "ArrowUp": case "KeyW": playSfx("move"); return this.menu.select(this.menu.selected - 1);
      case "ArrowDown": case "KeyS": playSfx("move"); return this.menu.select(this.menu.selected + 1);
      case "Enter": case "Space": case "NumpadEnter": case "KeyE": return void this.pick(this.menu.selected);
      case "Delete": case "Backspace": return void this.erase(this.menu.selected);
      case "KeyT": notice(this.ui, showEnglish() ? "English shown" : "English hidden", 1200); return;
      case "KeyM":
        if (FORCED_MUTE) return notice(this.ui, "Muted by ?mute in the address", 1500);
        sound.setMuted(!sound.isMuted());
        notice(this.ui, sound.isMuted() ? "Sound off" : "Sound on", 1200);
        return;
    }
  }

  private async pick(slot: number): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    playSfx("pick");
    sound.unlock();
    if (loadSlot(slot)) {
      this.scene.start("forest", { slot });
      return;
    }
    const name = await askName(this.ui);
    this.busy = false;
    if (!name) return;
    this.scene.start("arena", { story: { slot, name } });
  }

  private async erase(slot: number): Promise<void> {
    if (this.busy || !loadSlot(slot)) return;
    this.busy = true;
    if (await askYesNo(this.ui, forestScript.menu.eraseSure)) {
      eraseSlot(slot);
      this.show();
    }
    this.busy = false;
  }
}
