import Phaser from "phaser";
import { clock } from "../clock";
import { moves, spirits } from "../rules/content";
import { makeFighter } from "../rules/engine";
import { Hud } from "../ui/hud";
import { FighterView, loadSpirit } from "./fighterView";
import { loadBackdrop, Stage } from "./stage";

export const PLAYER_FEET = { x: 106, y: 187 };
export const RIVAL_FEET = { x: 318, y: 179 };

export class ArenaScene extends Phaser.Scene {
  stage!: Stage;
  hud!: Hud;

  constructor() {
    super("arena");
  }

  preload(): void {
    loadBackdrop(this, "forest-dusk");
    for (const id of Object.keys(spirits)) loadSpirit(this, id);
  }

  create(): void {
    this.stage = new Stage(this, "forest-dusk");
    this.hud = new Hud(document.getElementById("ui")!);
    // Static screen-1 for now.
    const p = makeFighter("norangi", 6, "player");
    const r = makeFighter("godeungeo", 5, "rival");
    new FighterView(this, this.stage.layers.actors, "norangi", false, true, PLAYER_FEET);
    new FighterView(this, this.stage.layers.actors, "godeungeo", false, false, RIVAL_FEET);
    this.hud.setFighter("player", p.id, p.level, Math.round(p.max * 0.8), p.max);
    this.hud.setFighter("rival", r.id, r.level, Math.round(r.max * 0.62), r.max);
    this.hud.showPlate(true);
    const order = ["apbal", "bulssi", "eusdaegi", "keunsori"];
    this.hud.showMoves(order.map((id) => ({ id, line: moves[id], state: "ok" })), 1);
  }

  update(_time: number, delta: number): void {
    clock.tick(delta);
    this.stage.update(delta);
  }
}
