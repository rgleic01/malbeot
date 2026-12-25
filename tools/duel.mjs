// Balance check. Plays thousands of duels from the content files and prints win rates and lengths.
//   node tools/duel.mjs            the three kittens at level 6 and 12, and the final forms at 45
// Both sides are played by the same simple look-ahead player (it tries each move in short random playouts).
import { readFileSync } from "node:fs";
const load = (f) => JSON.parse(readFileSync(new URL(`../content/battle/${f}.json`, import.meta.url)));
const { types, multiplier } = load("types"), { moves } = load("moves"), { spirits, counterpick } = load("spirits");
let seed = 12345; const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const RULES = { hpMul: 1.3, crit: 1 / 10, critMul: 1.5, step: 1.5, range: { attack: [-1, 2], defence: [-2, 1] }, burn: 1 / 16, roll: [0.78, 1], ambush: 1.8, readMul: 0.5, readBonus: 1.5, bigEvery: 3 };
export function stats(id, L) { const b = spirits[id].base, s = (x) => Math.floor((2 * x * L) / 100) + 5; return { hp: Math.floor(((2 * b.hp * L) / 100 + L + 12) * RULES.hpMul), attack: s(b.attack), defence: s(b.defence), speed: s(b.speed) }; }
export function typeMul(a, d) { return !a ? 1 : types[a].strong.includes(d) ? multiplier.strong : types[d].strong.includes(a) ? multiplier.weak : 1; }
const stepMul = (n) => RULES.step ** n;
export function make(id, L) { const s = stats(id, L); return { id, L, type: spirits[id].type, max: s.hp, hp: s.hp, s, st: { attack: 0, defence: 0 }, burn: false, ambush: false, uses: {} }; }
const copy = (x) => ({ ...x, st: { ...x.st }, uses: { ...x.uses } });
export function damage(a, d, m, { crit = false, roll = 1, scale = 1 } = {}) { const A = a.s.attack * stepMul(a.st.attack), D = d.s.defence * stepMul(d.st.defence); const base = (((2 * a.L) / 5 + 2) * m.power * A) / D / 50 + 2; return Math.max(1, Math.round(base * typeMul(m.type, d.type) * (crit ? RULES.critMul : 1) * roll * scale)); }
const clamp = (k, n) => Math.max(RULES.range[k][0], Math.min(RULES.range[k][1], n));
function act(a, d, id) { const m = moves[id]; a.uses[id] = (a.uses[id] ?? 0) + 1;
  if (m.power) { const crit = rnd() < (m.crit ?? RULES.crit), scale = (a.ambush ? RULES.ambush : 1) * (d.guard ? 0.5 : 1) * (d.read ? RULES.readMul : 1) * (a.read ? RULES.readBonus : 1); a.ambush = false; d.hp -= damage(a, d, m, { crit, scale, roll: RULES.roll[0] + rnd() * (RULES.roll[1] - RULES.roll[0]) }); if (m.burn && !d.burn && d.hp > 0 && rnd() < m.burn) d.burn = true; }
  for (const k in m.self ?? {}) a.st[k] = clamp(k, a.st[k] + m.self[k]); for (const k in m.foe ?? {}) d.st[k] = clamp(k, d.st[k] + m.foe[k]);
  if (m.heal) a.hp = Math.min(a.max, a.hp + Math.round(a.max * m.heal)); if (m.ambush) a.ambush = a.guard = true; }
function round(a, b, ma, mb) { const pr = (x, m) => ((x.ambush && moves[m].power) || moves[m].ambush ? 1 : 0), pa = pr(a, ma), pb = pr(b, mb); const first = pa !== pb ? pa > pb : a.s.speed !== b.s.speed ? a.s.speed > b.s.speed : rnd() < 0.5;
  const o = first ? [[a, b, ma], [b, a, mb]] : [[b, a, mb], [a, b, ma]]; for (const [x, y, m] of o) { if (x.hp <= 0 || y.hp <= 0) break; act(x, y, m); }
  a.guard = b.guard = a.read = b.read = false;
  for (const x of [a, b]) if (x.burn && a.hp > 0 && b.hp > 0) x.hp -= Math.max(1, Math.round(x.max * RULES.burn)); }
const legal = (x) => spirits[x.id].moves.filter((m) => !(x.plain && moves[m].type) && (!moves[m].uses || (x.uses[m] ?? 0) < moves[m].uses));
const quick = (x) => { const l = legal(x), p = l.filter((m) => moves[m].power); return rnd() < 0.8 ? p[Math.floor(rnd() * p.length)] : l[Math.floor(rnd() * l.length)]; };
const greedy = (x, y) => { let b = null, v = -1; for (const m of legal(x)) if (moves[m].power) { const q = damage(x, y, moves[m]); if (q > v) (v = q), (b = m); } return rnd() < 0.85 ? b : quick(x); };
function smart(x, y, n = 24) { let best = null, bv = -1; for (const m of legal(x)) { let w = 0; for (let i = 0; i < n; i++) { const a = copy(x), b = copy(y); round(a, b, m, greedy(b, a)); let t = 0; while (a.hp > 0 && b.hp > 0 && t++ < 40) round(a, b, greedy(a, b), greedy(b, a)); w += a.hp > 0 ? 1 : 0; } if (w > bv) (bv = w), (best = m); } return best; }
export function duel(ia, ib, La, Lb, pa = smart, pb = smart, { plain = false, listen = 0 } = {}) { const a = { ...make(ia, La), plain }, b = { ...make(ib, Lb), plain }; let t = 0; const used = {}; while (a.hp > 0 && b.hp > 0 && t < 60) { t++; const ma = pa(a, b); let mb = pb(b, a); if (listen > 0 && t % RULES.bigEvery === 2) { mb = legal(b).find((m) => moves[m].type) ?? mb; a.read = rnd() < listen; } used[ma] = (used[ma] ?? 0) + 1; used[mb] = (used[mb] ?? 0) + 1; round(a, b, ma, mb); } return { win: a.hp > 0, turns: t, used }; }
const easy = (x) => { const l = legal(x); return l[Math.floor(rnd() * l.length)]; };
if (process.argv[1]?.endsWith("duel.mjs")) {
  const table = (ids, L, n) => { console.log(`\nlevel ${L}`); const used = {}; for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) { let w = 0, t = 0; for (let k = 0; k < n; k++) { const r = duel(ids[i], ids[j], L, L); w += r.win; t += r.turns; for (const m in r.used) used[m] = (used[m] ?? 0) + r.used[m]; } console.log(`  ${spirits[ids[i]].ko} vs ${spirits[ids[j]].ko}: ${((100 * w) / n).toFixed(0)}% wins, ${(t / n).toFixed(1)} turns`); } const s = Object.values(used).reduce((a, b) => a + b, 0); console.log("  moves used: " + Object.entries(used).sort((a, b) => b[1] - a[1]).map(([m, c]) => `${moves[m].ko} ${((100 * c) / s).toFixed(0)}%`).join(", ")); };
  const K = ["norangi", "pulkwaengi", "godeungeo"]; table(K, 6, 300); table(K, 12, 300); table(["horangi", "pyobeom", "haetae"], 45, 300);
  console.log("\nfirst fight (level 5, nobody knows a typed move yet, 정호 plays at random)"); for (const k of K) { let w = 0, t = 0; for (let i = 0; i < 2000; i++) { const r = duel(k, counterpick[k], 5, 5, greedy, easy, { plain: true }); w += r.win; t += r.turns; } console.log(`  ${spirits[k].ko}: ${(w / 20).toFixed(0)}% wins, ${(t / 2000).toFixed(1)} turns`); }
  console.log("\nextra levels needed to win half the time at a bad matchup"); for (const [ids, L] of [[K, 6], [K, 12], [["gaehoju", "salkwaengi", "mulbeom"], 26], [["horangi", "pyobeom", "haetae"], 45]]) { const o = ids.map((id) => { const foe = ids.find((x) => types[spirits[x].type].strong.includes(spirits[id].type)); for (let d = 0; d < 15; d++) { let w = 0; for (let i = 0; i < 120; i++) w += duel(id, foe, L + d, L, greedy, greedy).win; if (w >= 60) return `${spirits[id].ko} +${d}`; } return `${spirits[id].ko} 15+`; }); console.log(`  level ${L}: ${o.join(", ")}`); }
  for (const [label, listen] of [["ignoring the shouts", 0.0001], ["reading two in three", 0.67], ["reading them all", 1]]) { console.log(`\nrematch at a bad matchup, ${label}`); for (const k of K) { let o = `  ${spirits[k].ko}`; for (const d of [0, 1, 2, 3, 4]) { let w = 0; for (let i = 0; i < 300; i++) w += duel(k, counterpick[k], 6 + d, 6, smart, greedy, { listen }).win; o += `  +${d}: ${(w / 3).toFixed(0)}%`; } console.log(o); } }
}
