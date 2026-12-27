/*
 * Scenes (plan 04): a story scene is data, a list of steps in content/story/sNN.json. This file holds the step kinds,
 * the check that every id in a scene exists, and the runner that plays the steps through a host (the map scene).
 * Plain TypeScript: no Phaser, no DOM. Skipping (Esc on a scene you've seen) runs the rest fast: everything that
 * changes the game still happens, nothing is said or waited for, and every question takes its first answer.
 */
import type { Line, Shout } from "./content";

export type Dir = "up" | "down" | "left" | "right";
/** A tile, or a letter on the map (its first tile). */
export type At = [number, number] | string;
export type Light = "afternoon" | "dusk" | "dark" | "evening" | "night";
export const LIGHTS: Light[] = ["afternoon", "dusk", "dark", "evening", "night"];
export const GIVES = ["riceBalls", "charms", "money"] as const;
export type Give = (typeof GIVES)[number];

export type Option = { line: Line; flag?: string; then?: Step[] };
export type Step =
  /** Somebody says a line (one or two lines of text at a time). `face`: which portrait face, when there are three. */
  | { say: string; line: Line; face?: string }
  /** You answer: two or three things to say. Each may set a flag and has its own reply. Nothing is wrong. */
  | { ask: string | null; options: Option[] }
  | { walk: string; to: At; run?: boolean }
  | { face: string; dir: Dir | string }
  | { show: string; at: At; dir?: Dir }
  | { hide: string }
  | { give: Give; n: number }
  | { flag: string; value?: boolean }
  /** The goal line says this until a later goal step (or the goals in goals.json take over again with null). */
  | { goal: Line | null }
  | { sound: string }
  | { light: Light }
  | { wait: number }
  | { shake: number }
  /** A match like the people's: their spirits, their shouts (or none). Win or lose, the scene goes on its branch. */
  | { fight: string; team: [string, number][]; shouts?: Shout[]; win?: Step[]; lose?: Step[] }
  /** To another place (a map id from the places list), standing at `at`. */
  | { map: string; at: At; dir?: Dir }
  /** On a flag set earlier (an answer, a win): small things change later. */
  | { if: string; then: Step[]; else?: Step[] };

export type Scene = { id: string; $comment?: string; place: string; steps: Step[] };

export const KINDS = ["say", "ask", "walk", "face", "show", "hide", "give", "flag", "goal", "sound", "light", "wait", "shake", "fight", "map", "if"] as const;
export type Kind = (typeof KINDS)[number];

export function kindOf(step: Step): Kind | undefined {
  return KINDS.find((k) => k in step);
}

/** What a scene's ids are checked against. */
export type Known = { cast: Set<string>; sounds: Set<string>; spirits: Set<string>; places: Set<string>; letters?: Set<string> };

const isLine = (l: unknown): l is Line => !!l && typeof (l as Line).ko === "string" && typeof (l as Line).en === "string";

/** Every problem in a scene: unknown kinds, people, sounds, spirits, places, lights; missing lines. Empty if it's fine. */
export function checkScene(scene: Scene, known: Known): string[] {
  const out: string[] = [];
  if (!known.places.has(scene.place)) out.push(`${scene.id}: unknown place ${scene.place}`);
  const who = (id: string, where: string) => {
    if (!known.cast.has(id)) out.push(`${where}: unknown person ${id}`);
  };
  const at = (a: At, where: string) => {
    if (Array.isArray(a)) {
      if (a.length !== 2 || !a.every(Number.isInteger)) out.push(`${where}: bad tile ${JSON.stringify(a)}`);
    } else if (known.letters && !known.letters.has(a)) out.push(`${where}: unknown map letter ${a}`);
  };
  const walk = (steps: Step[], path: string) => {
    if (!Array.isArray(steps)) return void out.push(`${path}: steps must be a list`);
    steps.forEach((s, i) => {
      const where = `${path}[${i}]`;
      const k = kindOf(s);
      if (!k) return void out.push(`${where}: unknown step ${JSON.stringify(s)}`);
      switch (k) {
        case "say": {
          const st = s as Extract<Step, { say: string }>;
          who(st.say, where);
          if (!isLine(st.line)) out.push(`${where}: say needs a line with ko and en`);
          break;
        }
        case "ask": {
          const st = s as Extract<Step, { ask: string | null }>;
          if (st.ask !== null) who(st.ask, where);
          if (!Array.isArray(st.options) || st.options.length < 2 || st.options.length > 3) out.push(`${where}: ask needs two or three options`);
          else st.options.forEach((o, j) => {
            if (!isLine(o.line)) out.push(`${where}.options[${j}]: needs a line`);
            if (o.then) walk(o.then, `${where}.options[${j}].then`);
          });
          break;
        }
        case "walk":
          who((s as { walk: string }).walk, where);
          at((s as { to: At }).to, where);
          break;
        case "face": {
          const st = s as { face: string; dir: string };
          who(st.face, where);
          if (!["up", "down", "left", "right"].includes(st.dir)) who(st.dir, where);
          break;
        }
        case "show":
          who((s as { show: string }).show, where);
          at((s as { at: At }).at, where);
          break;
        case "hide":
          who((s as { hide: string }).hide, where);
          break;
        case "give":
          if (!GIVES.includes((s as { give: Give }).give)) out.push(`${where}: can't give ${(s as { give: string }).give}`);
          break;
        case "flag":
          if (!(s as { flag: string }).flag) out.push(`${where}: empty flag`);
          break;
        case "goal": {
          const g = (s as { goal: Line | null }).goal;
          if (g !== null && !isLine(g)) out.push(`${where}: goal needs a line or null`);
          break;
        }
        case "sound":
          if (!known.sounds.has((s as { sound: string }).sound)) out.push(`${where}: unknown sound ${(s as { sound: string }).sound}`);
          break;
        case "light":
          if (!LIGHTS.includes((s as { light: Light }).light)) out.push(`${where}: unknown light ${(s as { light: string }).light}`);
          break;
        case "wait":
        case "shake":
          if (typeof (s as Record<string, unknown>)[k] !== "number") out.push(`${where}: ${k} needs a number`);
          break;
        case "fight": {
          const st = s as Extract<Step, { fight: string }>;
          who(st.fight, where);
          if (!st.team?.length) out.push(`${where}: a fight needs a team`);
          for (const [id] of st.team ?? []) if (!known.spirits.has(id)) out.push(`${where}: unknown spirit ${id}`);
          if (st.win) walk(st.win, `${where}.win`);
          if (st.lose) walk(st.lose, `${where}.lose`);
          break;
        }
        case "map":
          if (!known.places.has((s as { map: string }).map)) out.push(`${where}: unknown place ${(s as { map: string }).map}`);
          break;
        case "if": {
          const st = s as Extract<Step, { if: string }>;
          walk(st.then, `${where}.then`);
          if (st.else) walk(st.else, `${where}.else`);
          break;
        }
      }
    });
  };
  walk(scene.steps, scene.id);
  return out;
}

/** What plays a scene: the map scene implements each step. `fast`: skipping, so no animation and no waiting. */
export type SceneHost = {
  say(who: string, line: Line, face?: string): Promise<void>;
  /** Returns the index of the answer chosen. */
  ask(who: string | null, options: Line[]): Promise<number>;
  walk(who: string, to: At, run: boolean, fast: boolean): Promise<void>;
  face(who: string, dir: Dir | string): void;
  show(who: string, at: At, dir?: Dir): void;
  hide(who: string): void;
  give(what: Give, n: number): void;
  flag(name: string, value: boolean): void;
  getFlag(name: string): boolean;
  goal(line: Line | null): void;
  sound(name: string): void;
  light(light: Light, fast: boolean): Promise<void>;
  wait(ms: number): Promise<void>;
  shake(amp: number): void;
  /** True if you won. */
  fight(who: string, team: [string, number][], shouts: Shout[] | undefined): Promise<boolean>;
  map(place: string, at: At, dir: Dir | undefined, fast: boolean): Promise<void>;
};

/** Plays a scene's steps in order. `skipping()` is asked before each step: once true, the rest runs fast. */
export async function playScene(scene: Scene, host: SceneHost, skipping: () => boolean = () => false): Promise<void> {
  await run(scene.steps, host, skipping);
}

async function run(steps: Step[], host: SceneHost, skipping: () => boolean): Promise<void> {
  for (const s of steps) {
    const fast = skipping();
    if ("say" in s) {
      if (!fast) await host.say(s.say, s.line, s.face);
    } else if ("ask" in s) {
      const i = fast ? 0 : await host.ask(s.ask, s.options.map((o) => o.line));
      const o = s.options[i] ?? s.options[0];
      if (o.flag) host.flag(o.flag, true);
      if (o.then) await run(o.then, host, skipping);
    } else if ("walk" in s) await host.walk(s.walk, s.to, !!s.run, fast);
    else if ("face" in s) host.face(s.face, s.dir);
    else if ("show" in s) host.show(s.show, s.at, s.dir);
    else if ("hide" in s) host.hide(s.hide);
    else if ("give" in s) host.give(s.give, s.n);
    else if ("flag" in s) host.flag(s.flag, s.value ?? true);
    else if ("goal" in s) host.goal(s.goal);
    else if ("sound" in s) {
      if (!fast) host.sound(s.sound);
    } else if ("light" in s) await host.light(s.light, fast);
    else if ("wait" in s) {
      if (!fast) await host.wait(s.wait);
    } else if ("shake" in s) {
      if (!fast) host.shake(s.shake);
    } else if ("fight" in s) {
      // A fight is never skipped: it's yours to play.
      const won = await host.fight(s.fight, s.team, s.shouts);
      const branch = won ? s.win : s.lose;
      if (branch) await run(branch, host, skipping);
    } else if ("map" in s) await host.map(s.map, s.at, s.dir, fast);
    else if ("if" in s) await run(host.getFlag(s.if) ? s.then : (s.else ?? []), host, skipping);
  }
}
