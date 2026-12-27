/*
 * ?dev=forest: a panel for testing the forest without playing up to the thing you want to see. ` (backquote) shows it.
 * Jump to a patch, force the next spirit (and 별난), set the chain, charms and levels, add a spirit, make every catch
 * work or fail, show what blocks you and what hides in each spot, wipe the save. Plan 03: evening or night, the front
 * spirit's breath, trouble and personality, jump to any goal, show all tips. Nothing here is in a normal game.
 */
import { personalities, spirits } from "../rules/content";
import { GOALS } from "../rules/goals";

export type CatchMode = "normal" | "always" | "never";

export type ForestDevHost = {
  patches: string[];
  jump(patch: string): void;
  force(id: string, level: number, rare: boolean): void;
  set(what: "chain" | "charms" | "levels", n: number): void;
  addSpirit(id: string, level: number): void;
  catchMode(mode: CatchMode): void;
  overlay(on: boolean): void;
  wipe(): void;
  time(t: "evening" | "night"): void;
  front(what: "breath" | "trouble" | "personality", value: string): void;
  goal(id: string): void;
  allTips(): void;
  /** The people on the road: up for a match, never met. */
  resetPeople(): void;
  /** Plan 04: play a story scene here. */
  playScene(id: string): void;
  scenes: string[];
  /** The front spirit one XP short of the next level that teaches a move or grows it up. */
  ready(): void;
  state(): { chain: number; charms: number; level: number; catchMode: CatchMode; overlay: boolean; time: "evening" | "night"; personality: string };
};

export const forestDevOn = () => new URLSearchParams(location.search).get("dev") === "forest";

export function mountForestDev(parent: HTMLElement, h: ForestDevHost, open = false): HTMLElement {
  const st = h.state();
  const wild = Object.keys(spirits).filter((id) => spirits[id].rarity && spirits[id].rarity !== "only");
  const all = Object.keys(spirits);
  const opt = (ids: string[]) => ids.map((id) => `<option value="${id}">${spirits[id].ko} (${id})</option>`).join("");
  const box = document.createElement("div");
  box.className = "dev forest-dev";
  box.hidden = !open;
  box.innerHTML = `
    <b>patch</b><select data-k="patch">${h.patches.map((p) => `<option>${p}</option>`).join("")}</select><button data-k="jump">Jump</button><span></span>
    <b>next</b><select data-k="fid">${opt(wild)}</select><label>lv <input data-k="flv" type="number" min="1" max="100" value="5"></label><label><input data-k="frare" type="checkbox"> 별난</label>
    <span></span><span></span><span></span><button data-k="force">Force next</button>
    <b>chain</b><input data-k="chain" type="number" min="0" max="20" value="${st.chain}"><b>charms</b><input data-k="charms" type="number" min="0" max="99" value="${st.charms}">
    <b>team lv</b><input data-k="levels" type="number" min="1" max="100" value="${st.level}"><span></span><button data-k="set">Set</button>
    <b>add</b><select data-k="aid">${opt(all)}</select><label>lv <input data-k="alv" type="number" min="1" max="100" value="6"></label><button data-k="add">Add</button>
    <b>catch</b><select data-k="catch">${(["normal", "always", "never"] as CatchMode[]).map((m) => `<option${m === st.catchMode ? " selected" : ""}>${m}</option>`).join("")}</select>
    <label class="wide2"><input data-k="overlay" type="checkbox"${st.overlay ? " checked" : ""}> walls + spots</label>
    <b>time</b><select data-k="time">${["evening", "night"].map((t) => `<option${t === st.time ? " selected" : ""}>${t}</option>`).join("")}</select><b>breath</b><input data-k="breath" type="number" min="0" max="15" value="15">
    <b>trouble</b><select data-k="trouble">${["none", "sleepy", "stomach", "numb", "burn"].map((t) => `<option>${t}</option>`).join("")}</select><b>pers.</b><select data-k="pers">${Object.keys(personalities).map((p) => `<option${p === st.personality ? " selected" : ""}>${p}</option>`).join("")}</select>
    <b>goal</b><select data-k="goal">${GOALS.filter((g) => g.at).map((g) => `<option>${g.id}</option>`).join("")}</select><button data-k="goto">Go</button><button data-k="tips">All tips</button>
    <b>front</b><button data-k="ready" class="wide2">Learn / grow on next win</button><span></span>
    <b>people</b><button data-k="people" class="wide2">Reset the people</button><span></span>
    <b>scene</b><select data-k="scene">${h.scenes.map((s) => `<option>${s}</option>`).join("")}</select><button data-k="play">Play</button><span></span>
    <div class="wide"><button data-k="wipe">Wipe save</button><small>\` hides this panel</small></div>`;
  const q = <T extends HTMLElement = HTMLInputElement & HTMLSelectElement>(k: string) => box.querySelector(`[data-k="${k}"]`) as unknown as T & HTMLInputElement & HTMLSelectElement;
  const num = (k: string) => Number(q(k).value) || 0;
  // Keys typed into the panel stay in the panel.
  box.addEventListener("keydown", (e) => e.key !== "`" && e.stopPropagation());
  q("jump").onclick = () => h.jump(q("patch").value);
  q("force").onclick = () => h.force(q("fid").value, num("flv"), q("frare").checked);
  q("set").onclick = () => {
    h.set("chain", num("chain"));
    h.set("charms", num("charms"));
    h.set("levels", num("levels"));
  };
  q("add").onclick = () => h.addSpirit(q("aid").value, num("alv"));
  q("catch").onchange = () => h.catchMode(q("catch").value as CatchMode);
  q("overlay").onchange = () => h.overlay(q("overlay").checked);
  q("time").onchange = () => h.time(q("time").value as "evening" | "night");
  q("breath").onchange = () => h.front("breath", q("breath").value);
  q("trouble").onchange = () => h.front("trouble", q("trouble").value);
  q("pers").onchange = () => h.front("personality", q("pers").value);
  q("goto").onclick = () => h.goal(q("goal").value);
  q("tips").onclick = () => h.allTips();
  q("ready").onclick = () => h.ready();
  q("people").onclick = () => h.resetPeople();
  q("play").onclick = () => h.playScene(q("scene").value);
  q("wipe").onclick = () => confirm("Wipe this save slot?") && h.wipe();
  for (const b of box.querySelectorAll("button")) b.addEventListener("click", () => b.blur());
  parent.append(box);
  return box;
}
