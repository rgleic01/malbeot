/*
 * ?dev=forest: a panel for testing the forest without playing up to the thing you want to see. ` (backquote) shows it.
 * Jump to a patch, force the next spirit (and 별난), set the chain, charms and levels, add a spirit, make every catch
 * work or fail, show what blocks you and what hides in each spot, wipe the save. Nothing here is in a normal game.
 */
import { spirits } from "../rules/content";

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
  state(): { chain: number; charms: number; level: number; catchMode: CatchMode; overlay: boolean };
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
  q("wipe").onclick = () => confirm("Wipe this save slot?") && h.wipe();
  for (const b of box.querySelectorAll("button")) b.addEventListener("click", () => b.blur());
  parent.append(box);
  return box;
}
