import Phaser from "phaser";
import { clock } from "../clock";
import { moves, spirits } from "../rules/content";
import { makeFighter } from "../rules/engine";
import { Hud } from "../ui/hud";
import { FighterView, loadSpirit } from "./fighterView";
import { Fx } from "./fx";
import { playMove, type Hit } from "./moveAnims";
import { loadBackdrop, Stage } from "./stage";

export const PLAYER_FEET = { x: 106, y: 187 };
export const RIVAL_FEET = { x: 318, y: 179 };

export class ArenaScene extends Phaser.Scene {
  stage!: Stage;
  hud!: Hud;
  fx!: Fx;

  constructor() {
    super("arena");
  }

  preload(): void {
    loadBackdrop(this, "forest-dusk");
    for (const id of Object.keys(spirits)) loadSpirit(this, id);
  }

  create(): void {
    this.stage = new Stage(this, "forest-dusk");
    this.fx = new Fx(this, this.stage.layers.fx);
    this.hud = new Hud(document.getElementById("ui")!);
    const params = new URLSearchParams(location.search);
    void this.feelTest(params.get("test") ?? "swat");
  }

  /** Dev: one move over and over, in every strength, both ways round. */
  private async feelTest(fxName: string): Promise<void> {
    const pid = new URLSearchParams(location.search).get("p") ?? "norangi";
    const rid = new URLSearchParams(location.search).get("r") ?? "godeungeo";
    const p = makeFighter(pid, 6, "player");
    const r = makeFighter(rid, 6, "rival");
    const pv = new FighterView(this, this.stage.layers.actors, pid, false, true, PLAYER_FEET);
    const rv = new FighterView(this, this.stage.layers.actors, rid, false, false, RIVAL_FEET);
    this.hud.setFighter("player", p.id, p.level, p.max, p.max);
    this.hud.setFighter("rival", r.id, r.level, r.max, r.max);
    this.hud.showPlate(true);
    const variants: Hit[] = [
      { damage: 6, frac: 0.2, crit: false, eff: 1 },
      { damage: 2, frac: 0.05, crit: false, eff: 0.6667 },
      { damage: 10, frac: 0.35, crit: false, eff: 1.5 },
      { damage: 12, frac: 0.4, crit: true, eff: 1 },
    ];
    await clock.wait(600);
    for (let i = 0; ; i++) {
      const hit = variants[(i + Number(new URLSearchParams(location.search).get("v") ?? 0)) % variants.length];
      const playerTurn = Math.floor(i / variants.length) % 2 === 0;
      const [a, d, side, f] = playerTurn ? [pv, rv, "rival", r] as const : [rv, pv, "player", p] as const;
      const move = Object.entries(moves).find(([, m]) => m.fx === fxName)?.[0] ?? "apbal";
      void this.hud.message(moves.apbal.ko ? { ko: `{A}의 {M}!`, en: "{A} used {M}!" } : moves.apbal, { A: spirits[a.id].ko, M: moves[move].ko });
      await clock.wait(450);
      await playMove(fxName, {
        scene: this, stage: this.stage, fx: this.fx, a, d, hit,
        onImpact: () => {
          f.hp = Math.max(1, f.hp - Math.round(f.max * hit.frac));
          void this.hud.setHp(side, f.hp);
        },
      });
      await clock.wait(900);
      if (f.hp < f.max * 0.3) {
        f.hp = f.max;
        void this.hud.setHp(side, f.hp, 300);
      }
    }
  }

  update(_time: number, delta: number): void {
    clock.tick(delta);
    this.tweens.timeScale = clock.speed;
    this.time.timeScale = clock.speed;
    this.stage.update(delta);
  }
}
