import type Phaser from "phaser";
import { playSfx } from "../audio/sfx";
import { sound } from "../audio/sound";
import { hasKoreanVoice, recordingFor, speak, stopSpeaking } from "../audio/speech";
import { clock } from "../clock";
import { moves, script, spirits, type Line, type Stance } from "../rules/content";
import { breathMax, outOfBreath, typeMul, usedUp, type BattleEvent, type DamageCalc, type Rng, type Side } from "../rules/engine";
import { Battle, type BattleSetup } from "../rules/match";
import type { Hud, MoveSlot } from "../ui/hud";
import { bi, enText, escapeHtml, koText, type Vars } from "../ui/lang";
import type { FighterView } from "./fighterView";
import type { Fx } from "./fx";
import { burnFlicker, faint, playMove, springOut, type Hit } from "./moveAnims";
import type { Stage } from "./stage";
import { changeSettings, settings, wordsDelay } from "../ui/settings";

export type Key = { key: string; code: string };

/** What the director needs from the scene. */
export type DirectorHost = {
  scene: Phaser.Scene;
  stage: Stage;
  fx: Fx;
  hud: Hud;
  rng: Rng;
  /** Sets the handler for game keys (everything except T, M, H, R, Esc). */
  setKeys(handler: ((k: Key) => void) | undefined): void;
  /** Dev: shows the damage sum for a hit. */
  showSums?(text: string): void;
};

const MOVE_KEYS: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };
const STANCE_KEYS: Record<string, Stance> = { KeyQ: "block", KeyW: "dodge", KeyE: "counter" };
const CONFIRM = new Set(["Enter", "NumpadEnter", "Space"]);

/** Plays battles and the talk around them. */
export class Director {
  private cursor = 0;
  /** The last line said aloud, for R. */
  private lastSpoken?: { text: string; voice?: string; pitch?: number };
  /** Shouts keep their words hidden until asked: the "when I ask" setting (H switches it). */
  get hardMode(): boolean {
    return settings().words === "ask";
  }
  private revealShout?: () => void;
  private voiceOk?: boolean;

  constructor(private host: DirectorHost) {}

  private get hud(): Hud {
    return this.host.hud;
  }

  // ── talking ──────────────────────────────────────────────────────────────

  /** Says a line aloud (a recording or the ko-KR voice). Never throws; says once if there is no voice. */
  say(text: string, voice?: string, pitch?: number): Promise<void> {
    this.lastSpoken = { text, voice, pitch };
    return speak(text, { voice, pitch }).catch(() => this.noVoice());
  }

  private noVoiceSaid = false;
  private noVoice(): void {
    this.voiceOk = false;
    if (this.noVoiceSaid) return;
    this.noVoiceSaid = true;
    this.host.scene.events.emit("notice", "This browser has no Korean voice, so the game carries on with text only.");
  }

  /** True if this line will be heard: its recording exists, or the browser has a Korean voice. */
  async canSay(text: string, voice: string): Promise<boolean> {
    if (sound.isMuted()) return false;
    if (await recordingFor(text, voice)) return true;
    return this.checkVoice();
  }

  async checkVoice(): Promise<boolean> {
    // Muted: no voice, so the words show at once (and no "no voice" notice).
    if (sound.isMuted()) return false;
    this.voiceOk ??= await hasKoreanVoice();
    if (!this.voiceOk) this.noVoice();
    return this.voiceOk;
  }

  hearAgain(): void {
    if (!this.lastSpoken) return;
    stopSpeaking();
    void this.say(this.lastSpoken.text, this.lastSpoken.voice, this.lastSpoken.pitch);
  }

  /** H: during a hidden shout, shows the words; otherwise switches the hard mode. */
  pressH(): boolean | undefined {
    if (this.revealShout) {
      this.revealShout();
      return undefined;
    }
    changeSettings({ words: this.hardMode ? "second" : "ask" });
    return this.hardMode;
  }

  /** Waits for Enter, Space or a click. */
  advance(): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        window.removeEventListener("pointerdown", click);
        this.host.setKeys(undefined);
        resolve();
      };
      const click = (e: PointerEvent) => {
        if ((e.target as HTMLElement).closest(".dev")) return;
        done();
      };
      window.setTimeout(() => window.addEventListener("pointerdown", click), 0);
      this.host.setKeys((k) => {
        if (CONFIRM.has(k.code) || k.key === "Enter") done();
      });
    });
  }

  /** Who talks and shouts on the other side: 정호 unless a person on the road has the match (plan 03). */
  speaker: { name: Line; voice: string } = { name: script.rival.name, voice: "jeongho" };

  /** 정호 (or whoever has the match) says a line: bubble with the name, voice, wait for Enter. */
  async jeongho(line: Line, vars?: Vars, { wait = true }: { wait?: boolean } = {}): Promise<void> {
    this.hud.bubble(bi(line, vars) + (wait ? `<span class="more">▼</span>` : ""), { who: this.speaker.name });
    playSfx("blip");
    void this.say(koText(line, vars), this.speaker.voice, 0.85);
    if (wait) {
      await clock.wait(250);
      await this.advance();
      this.hud.bubble(null);
    }
  }

  /** A spirit says a word: a small bubble over it, mouth open. */
  async spiritSays(v: FighterView, line: Line): Promise<void> {
    const top = v.sprite.y - v.height - 40;
    this.hud.bubble(bi(line), { x: v.sprite.x - 50, y: Math.max(20, top), small: true });
    v.talk(true);
    playSfx("hop");
    await this.say(line.ko, v.id, 1.6);
    await clock.wait(500);
    v.talk(false);
    this.hud.bubble(null);
  }

  /** A narration line in the panel: typed out, held briefly. */
  async message(line: Line, vars?: Vars, hold = 520): Promise<void> {
    await this.hud.message(line, vars, enVars(vars));
    await clock.wait(hold);
  }

  // ── a battle ─────────────────────────────────────────────────────────────

  /** Runs one battle to the end; returns the winner. */
  async battle(setup: BattleSetup, pv: FighterView, rv: FighterView, giant: boolean): Promise<Side> {
    const b = new Battle(setup);
    this.hud.setWide(false);
    this.hud.setFighter("player", b.player.id, b.player.level, b.player.hp, b.player.max);
    this.hud.setFighter("rival", b.rival.id, b.rival.level, b.rival.hp, b.rival.max);
    this.hud.showPlate(true);
    this.cursor = 0;
    const views = { player: pv, rival: rv };
    // Burned spirits flicker now and then.
    const flicker = clock.onFrame(() => {
      for (const side of ["player", "rival"] as const) if (b.fighter(side).trouble === "burn" && b.fighter(side).hp > 0 && Math.random() < 0.06) burnFlicker(this.host.fx, views[side]);
    });
    let winner: Side | undefined;
    while (!winner) {
      const start = b.begin(this.host.rng);
      const turnStart = performance.now();
      const shout = start.shout !== undefined ? script.shouts[start.shout] : undefined;
      if (shout) await this.shoutIntro(shout);
      const choice = (await this.choose(b, !!shout))!;
      this.endShout();
      const { events, readRight } = b.resolve(choice.move, choice.stance, this.host.rng);
      const resolveStart = performance.now();
      if (readRight) await this.readRight(pv);
      await this.play(events, b, views, giant);
      if (shout) this.hud.log(`${script.rival.name.en}: “${shout.en}”`);
      if (import.meta.env.DEV) console.info(`turn ${b.turn}: played in ${Math.round(performance.now() - resolveStart)} ms (choosing took ${Math.round(resolveStart - turnStart)} ms)`);
      winner = b.winner();
      if (!winner) await clock.wait(150);
    }
    flicker();
    return winner;
  }

  /** 정호 shouts before you choose: the voice first, the words a second later (or when asked). */
  async shoutIntro(shout: Line): Promise<void> {
    this.hud.log(null);
    playSfx("whistle");
    const voice = await this.canSay(shout.ko, this.speaker.voice);
    const veiled = `<span class="veiled">· · ·</span>`;
    const words = bi(shout);
    const showWords = () => this.hud.bubble(words, { who: this.speaker.name, tools: false });
    const hidden = voice && this.hardMode;
    this.hud.bubble(veiled, { who: this.speaker.name, tools: hidden });
    this.hud.showStances(true);
    void this.say(shout.ko, this.speaker.voice, 0.85);
    if (!voice) {
      showWords();
      return;
    }
    if (hidden) {
      this.revealShout = () => {
        this.revealShout = undefined;
        showWords();
      };
      this.hud.onBubbleTool = (tool) => (tool === "show" ? this.revealShout?.() : this.hearAgain());
      return;
    }
    // The words follow the voice: at once or a second later, as the settings say.
    void clock.wait(wordsDelay() ?? 1000).then(() => {
      if (!this.chosen) showWords();
    });
  }

  private chosen = false;
  /** Strong, even or weak by each move: on once you've met the spirit in front before. */
  showMarks = false;

  /** The turn's choice is made: the shout bubble and the stances go away. */
  endShout(): void {
    this.hud.showStances(false);
    this.hud.bubble(null);
    this.revealShout = undefined;
  }

  /** You read the shout right: a little burst and the line that says so. */
  async readRight(pv: FighterView): Promise<void> {
    playSfx("readRight");
    this.host.fx.spray(pv.centre().x, pv.sprite.y - pv.height, 14, { colors: [0xffe08a, 0xffffff], speed: [80, 220], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [300, 600], drag: 3, size: [1, 2] });
    await this.message(script.messages.readRight, undefined, 420);
  }

  /** The player picks a move (and maybe a stance). With `allowBack`, Esc or Backspace gives null: back to the menu before. */
  choose(b: Battle, shoutTurn: boolean, allowBack = false): Promise<{ move: string; stance?: Stance } | null> {
    const p = b.player;
    const ids = p.moves;
    const slots = (): MoveSlot[] => ids.map((id) => ({
      id, line: moves[id], hint: moves[id].hint, state: p.plain && moves[id].type ? "empty" : usedUp(p, id) || outOfBreath(p, id) ? "off" : "ok",
      mark: this.showMarks && moves[id].power ? markFor(moves[id].type, spirits[b.rival.id].type) : undefined,
      breath: p.breath && breathMax(moves[id]) ? [p.breath[id] ?? breathMax(moves[id]), breathMax(moves[id])] : undefined,
    }));
    if (slots()[this.cursor].state === "empty") this.cursor = 0;
    let stance: Stance | undefined;
    this.chosen = false;
    this.hud.showMoves(slots(), this.cursor);
    if (shoutTurn) this.hud.showStances(true);
    return new Promise((resolve) => {
      let busy = false;
      const pick = async (i: number) => {
        if (busy) return;
        const s = slots()[i];
        if (s.state === "empty") return;
        if (s.state === "off") {
          busy = true;
          playSfx("back");
          await this.message(outOfBreath(p, ids[i]) ? script.messages.outOfBreath : script.messages.noMoreUses, undefined, 700);
          this.hud.showMoves(slots(), this.cursor);
          busy = false;
          return;
        }
        this.cursor = i;
        this.chosen = true;
        playSfx("pick");
        this.host.setKeys(undefined);
        this.hud.onMoveClick = this.hud.onMoveHover = this.hud.onStanceClick = undefined;
        resolve({ move: ids[i], stance });
      };
      const move = (dx: number, dy: number) => {
        const col = this.cursor % 2;
        const row = Math.floor(this.cursor / 2);
        let next = ((row + dy + 2) % 2) * 2 + ((col + dx + 2) % 2);
        if (slots()[next].state === "empty") next = this.cursor;
        if (next !== this.cursor) playSfx("move");
        this.cursor = next;
        this.hud.selectMove(next);
      };
      const setStance = (s: Stance) => {
        stance = stance === s ? undefined : s;
        playSfx("move");
        this.hud.showStances(true, stance);
      };
      this.hud.onMoveClick = (i) => void pick(i);
      this.hud.onMoveHover = (i) => {
        if (slots()[i].state !== "empty" && i !== this.cursor) {
          this.cursor = i;
          this.hud.selectMove(i);
        }
      };
      this.hud.onStanceClick = (s) => setStance(s);
      this.host.setKeys((k) => {
        if (busy) return;
        if (shoutTurn && STANCE_KEYS[k.code]) return setStance(STANCE_KEYS[k.code]);
        if (k.code in MOVE_KEYS) return void pick(MOVE_KEYS[k.code]);
        if (k.code === "ArrowLeft" || k.code === "KeyA") return move(-1, 0);
        if (k.code === "ArrowRight" || k.code === "KeyD") return move(1, 0);
        if (k.code === "ArrowUp" || k.code === "KeyW") return move(0, -1);
        if (k.code === "ArrowDown" || k.code === "KeyS") return move(0, 1);
        if (CONFIRM.has(k.code)) return void pick(this.cursor);
        if (allowBack && (k.code === "Escape" || k.code === "Backspace")) {
          playSfx("back");
          this.host.setKeys(undefined);
          this.hud.onMoveClick = this.hud.onMoveHover = this.hud.onStanceClick = undefined;
          resolve(null);
        }
      });
    });
  }

  /** Plays a turn's events: each move's animation, then what it did. */
  async play(events: BattleEvent[], b: Battle, views: Record<Side, FighterView>, giant: boolean): Promise<void> {
    const name = (side: Side) => spirits[b.fighter(side).id].ko;
    const nameEn = (side: Side) => spirits[b.fighter(side).id].en;
    const other = (side: Side): Side => (side === "player" ? "rival" : "player");
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e.k === "use") {
        const group: BattleEvent[] = [];
        while (i + 1 < events.length && !["use", "faint", "tick", "lost", "woke"].includes(events[i + 1].k)) group.push(events[++i]);
        const m = moves[e.move];
        const a = views[e.who];
        const d = views[other(e.who)];
        const vars = { A: name(e.who), B: name(other(e.who)), M: m.ko };
        const en = { A: nameEn(e.who), B: nameEn(other(e.who)), M: m.en };
        if (a.hidden && m.power) {
          await springOut({ fx: this.host.fx, a });
          await this.hud.message(script.messages.ambush, vars, en);
          await clock.wait(250);
        } else if (a.hidden && !m.ambush) {
          a.reset();
        }
        void this.say(m.ko, "move");
        // The animation starts while the move's name is still typing.
        void this.hud.message(script.messages.use, vars, en);
        await clock.wait(220);
        const hitEvent = group.find((g) => g.k === "hit");
        const heal = group.find((g) => g.k === "heal");
        const target = hitEvent?.k === "hit" ? hitEvent.target : undefined;
        const hit: Hit | undefined = hitEvent?.k === "hit"
          ? { damage: hitEvent.damage, frac: hitEvent.damage / b.fighter(hitEvent.target).max, crit: hitEvent.crit, eff: hitEvent.eff }
          : undefined;
        if (hitEvent?.k === "hit") this.host.showSums?.(sums(name(e.who), m.ko, hitEvent.calc, hitEvent.damage));
        await playMove(m.fx, {
          scene: this.host.scene, stage: this.host.stage, fx: this.host.fx, a, d, hit, giant,
          onImpact: () => {
            if (hitEvent?.k === "hit" && target) void this.hud.setHp(target, hitEvent.hp);
            if (heal?.k === "heal") void this.hud.setHp(heal.who, heal.hp, 500);
          },
        });
        // What it did.
        for (const g of group) {
          if (g.k === "hit") {
            if (g.crit) await this.message(script.messages.crit, vars, 340);
            if (g.eff > 1) await this.message(script.messages.strong, vars, 340);
            else if (g.eff < 1) await this.message(script.messages.weak, vars, 340);
          } else if (g.k === "holdOn") {
            playSfx("spring");
            await this.message(script.messages.holdOn, { ...vars, A: name(g.who) }, 700);
          } else if (g.k === "trouble") {
            const line = { burn: script.messages.burned, sleepy: script.messages.gotSleepy, stomach: script.messages.gotStomach, numb: script.messages.gotNumb }[g.trouble];
            await this.message(line, { ...vars, B: name(g.who) }, 420);
          } else if (g.k === "steps" || g.k === "heal" || g.k === "hide") {
            if (g.k === "steps" && !g.changed) await this.message(script.messages.noChange, vars, 420);
            else if (m.text && m.textEn) await this.message({ ko: m.text, en: m.textEn }, vars, 440);
          }
        }
      } else if (e.k === "tick") {
        if (e.trouble === "burn") burnFlicker(this.host.fx, views[e.who]);
        playSfx("burnTick");
        void this.hud.setHp(e.who, e.hp);
        await this.message(e.trouble === "burn" ? script.messages.burnTick : script.messages.stomachTick, { B: name(e.who) }, 380);
      } else if (e.k === "lost") {
        await this.message(e.trouble === "sleepy" ? script.messages.dozing : script.messages.numbLost, { A: name(e.who) }, 520);
      } else if (e.k === "woke") {
        await this.message(script.messages.woke, { A: name(e.who) }, 420);
      } else if (e.k === "faint") {
        await faint(this.host.fx, views[e.who]);
        await this.message(script.messages.faint, { B: name(e.who) }, 600);
      }
    }
  }

  // ── after a battle ───────────────────────────────────────────────────────

  /** The learning moment: level 6 and the typed move, with a small flourish. */
  async learn(pv: FighterView, id: string, level: number, move: string | undefined): Promise<void> {
    const { fx } = this.host;
    playSfx("levelUp");
    pv.reset();
    this.hud.setLevel("player", level);
    fx.spray(pv.centre().x, pv.sprite.y, 26, { colors: [0xffe08a, 0xffffff, 0xff9a3a], speed: [120, 320], angle: [-Math.PI * 0.85, -Math.PI * 0.15], life: [500, 900], gravity: 120, size: [1, 2], spread: 20 });
    void fx.tween(pv.sprite, { y: pv.home.y - 24 }, 140, "Quad.Out", { yoyo: true });
    await this.message(script.messages.levelUp, { A: spirits[id].ko, N: level }, 700);
    if (!move) return;
    const ids = spirits[id].moves;
    const index = ids.indexOf(move);
    this.hud.showMoves(ids.map((m) => ({ id: m, line: moves[m], hint: moves[m].hint, state: "ok" })), index);
    this.hud.flourishMove(index);
    playSfx("learn");
    pv.talk(true);
    void fx.ring(pv.centre().x, pv.centre().y, 30, 220, 600, 0xffe08a, 2);
    fx.spray(pv.centre().x, pv.centre().y, 30, { colors: [0xffe08a, 0xffffff], speed: [100, 360], life: [400, 800], drag: 2.5, size: [1, 2] });
    void this.say(moves[move].ko, "move");
    await clock.wait(1300);
    pv.talk(false);
    await this.message(script.messages.learn, { A: spirits[id].ko, M: moves[move].ko }, 900);
  }
}

function enVars(vars?: Vars): Vars | undefined {
  if (!vars) return undefined;
  // English names for the spirits and moves in a line.
  const out: Vars = { ...vars };
  for (const [k, v] of Object.entries(vars)) {
    const sp = Object.values(spirits).find((s) => s.ko === v);
    const mv = Object.values(moves).find((m) => m.ko === v);
    if (sp) out[k] = sp.en;
    else if (mv) out[k] = mv.en;
  }
  return out;
}

function sums(who: string, move: string, c: DamageCalc, dealt: number): string {
  return `${who} ${move}\n` +
    `base  ${c.base.toFixed(2)}\n` +
    `× type ${c.type} × crit ${c.crit}\n` +
    `× scale ${c.scale.toFixed(2)} × roll ${c.roll.toFixed(3)}\n` +
    `= ${c.damage}${dealt !== c.damage ? `  (dealt ${dealt})` : ""}`;
}

export { escapeHtml, enText };

/** How a move of this type does against a spirit of that type. */
function markFor(moveType: string | null, defender: string): "strong" | "even" | "weak" {
  const m = typeMul(moveType, defender);
  return m > 1 ? "strong" : m < 1 ? "weak" : "even";
}
