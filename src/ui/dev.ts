import { spirits } from "../rules/content";
import type { Brain } from "../rules/engine";
import type { BattleSetup } from "../rules/match";

/*
 * ?dev: pick any two spirits, their levels, rare colours, the rival's brain and shouts on or off,
 * and restart at once. The damage sums for each hit show in a corner.
 */

const KEY = "malbeot-dev";

export function readDevSetup(): BattleSetup {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as BattleSetup | null;
    if (saved && spirits[saved.player.id] && spirits[saved.rival.id]) return saved;
  } catch {
    // Fall through to the default.
  }
  return { stage: "rematch", player: { id: "norangi", level: 6 }, rival: { id: "godeungeo", level: 6 }, brain: "proper", shouts: true };
}

export function mountDevPanel(parent: HTMLElement, current: BattleSetup | undefined, restart: (s: BattleSetup) => void): void {
  const s = current ?? readDevSetup();
  const options = (sel: string) => Object.keys(spirits).map((id) => `<option value="${id}"${id === sel ? " selected" : ""}>${spirits[id].ko} (${id})</option>`).join("");
  const box = document.createElement("div");
  box.className = "dev";
  box.innerHTML = `
    <b>you</b><select data-k="pid">${options(s.player.id)}</select>
    <label>lv <input data-k="pl" type="number" min="1" max="100" value="${s.player.level}"></label>
    <label><input data-k="pr" type="checkbox"${s.player.rare ? " checked" : ""}> rare</label>
    <b>him</b><select data-k="rid">${options(s.rival.id)}</select>
    <label>lv <input data-k="rl" type="number" min="1" max="100" value="${s.rival.level}"></label>
    <label><input data-k="rr" type="checkbox"${s.rival.rare ? " checked" : ""}> rare</label>
    <div class="wide">
      <label>brain <select data-k="brain"><option value="proper"${s.brain === "proper" ? " selected" : ""}>proper</option><option value="random"${s.brain === "random" ? " selected" : ""}>random</option></select></label>
      <label><input data-k="shouts" type="checkbox"${s.shouts ? " checked" : ""}> shouts</label>
      <button data-k="go">Restart</button>
    </div>`;
  const get = (k: string) => box.querySelector<HTMLInputElement & HTMLSelectElement>(`[data-k="${k}"]`)!;
  const read = (): BattleSetup => ({
    stage: "rematch",
    player: { id: get("pid").value, level: Number(get("pl").value) || 6, rare: get("pr").checked },
    rival: { id: get("rid").value, level: Number(get("rl").value) || 6, rare: get("rr").checked },
    brain: get("brain").value as Brain,
    shouts: get("shouts").checked,
  });
  get("go").addEventListener("click", () => {
    const setup = read();
    localStorage.setItem(KEY, JSON.stringify(setup));
    restart(setup);
  });
  // Keys typed into the panel must not reach the game.
  box.addEventListener("keydown", (e) => e.stopPropagation());
  parent.append(box);
}
