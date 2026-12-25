// Balance check. Plays thousands of duels with the game's own rules engine (src/rules) and prints win rates and lengths.
//   npm run balance            the three kittens at level 6 and 12, and the final forms at 45
// Both sides are played by the same simple look-ahead player (it tries each move in short random playouts).
// The rules live only in src/rules/engine.ts: this file holds the simulated players and the tables.
import { spirits, counterpick, moves, types } from "../src/rules/content.ts";
import { copyFighter, greedyMove, legalMoves, makeFighter, randomMove, round, seeded, shoutMove, RULES } from "../src/rules/engine.ts";

const rnd = seeded(12345);
const greedy = (x, y) => greedyMove(x, y, rnd);
const easy = (x) => randomMove(x, rnd);
function smart(x, y, n = 24) {
  let best = null, bv = -1;
  for (const m of legalMoves(x)) {
    let w = 0;
    for (let i = 0; i < n; i++) {
      const a = copyFighter(x), b = copyFighter(y);
      round(a, b, m, greedy(b, a), rnd);
      let t = 0;
      while (a.hp > 0 && b.hp > 0 && t++ < 40) round(a, b, greedy(a, b), greedy(b, a), rnd);
      w += a.hp > 0 ? 1 : 0;
    }
    if (w > bv) (bv = w), (best = m);
  }
  return best;
}

export function duel(ia, ib, La, Lb, pa = smart, pb = smart, { plain = false, listen = 0, cantLose = false } = {}) {
  const a = makeFighter(ia, La, "player", { plain, cantLose }), b = makeFighter(ib, Lb, "rival", { plain });
  let t = 0;
  const used = {};
  while (a.hp > 0 && b.hp > 0 && t < 60) {
    t++;
    const ma = pa(a, b);
    let mb = pb(b, a);
    if (listen > 0 && t % RULES.shoutEvery === 2) { mb = shoutMove(b) ?? mb; a.read = rnd() < listen; }
    used[ma] = (used[ma] ?? 0) + 1; used[mb] = (used[mb] ?? 0) + 1;
    round(a, b, ma, mb, rnd);
  }
  return { win: a.hp > 0, turns: t, used };
}

if (process.argv[1]?.endsWith("duel.mjs")) {
  const table = (ids, L, n) => { console.log(`\nlevel ${L}`); const used = {}; for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) { let w = 0, t = 0; for (let k = 0; k < n; k++) { const r = duel(ids[i], ids[j], L, L); w += r.win; t += r.turns; for (const m in r.used) used[m] = (used[m] ?? 0) + r.used[m]; } console.log(`  ${spirits[ids[i]].ko} vs ${spirits[ids[j]].ko}: ${((100 * w) / n).toFixed(0)}% wins, ${(t / n).toFixed(1)} turns`); } const s = Object.values(used).reduce((a, b) => a + b, 0); console.log("  moves used: " + Object.entries(used).sort((a, b) => b[1] - a[1]).map(([m, c]) => `${moves[m].ko} ${((100 * c) / s).toFixed(0)}%`).join(", ")); };
  const K = ["norangi", "pulkwaengi", "godeungeo"]; table(K, 6, 300); table(K, 12, 300); table(["horangi", "pyobeom", "haetae"], 45, 300);
  console.log("\nfirst fight (level 5, nobody knows a typed move yet, 정호 plays at random, you can't lose)"); for (const k of K) { let w = 0, t = 0; for (let i = 0; i < 2000; i++) { const r = duel(k, counterpick[k], 5, 5, greedy, easy, { plain: true, cantLose: true }); w += r.win; t += r.turns; } console.log(`  ${spirits[k].ko}: ${(w / 20).toFixed(0)}% wins, ${(t / 2000).toFixed(1)} turns`); }
  console.log("\nextra levels needed to win half the time at a bad matchup"); for (const [ids, L] of [[K, 6], [K, 12], [["gaehoju", "salkwaengi", "mulbeom"], 26], [["horangi", "pyobeom", "haetae"], 45]]) { const o = ids.map((id) => { const foe = ids.find((x) => types[spirits[x].type].strong.includes(spirits[id].type)); for (let d = 0; d < 15; d++) { let w = 0; for (let i = 0; i < 120; i++) w += duel(id, foe, L + d, L, greedy, greedy).win; if (w >= 60) return `${spirits[id].ko} +${d}`; } return `${spirits[id].ko} 15+`; }); console.log(`  level ${L}: ${o.join(", ")}`); }
  for (const [label, listen] of [["ignoring the shouts", 0.0001], ["reading two in three", 0.67], ["reading them all", 1]]) { console.log(`\nrematch at a bad matchup, ${label}`); for (const k of K) { let o = `  ${spirits[k].ko}`; for (const d of [0, 1, 2, 3, 4]) { let w = 0; for (let i = 0; i < 300; i++) w += duel(k, counterpick[k], 6 + d, 6, smart, greedy, { listen }).win; o += `  +${d}: ${(w / 3).toFixed(0)}%`; } console.log(o); } }
  console.log("\nall grown up (level 45, final forms, he plays properly)"); for (const [label, listen] of [["ignoring the shouts", 0.0001], ["reading two in three", 0.67], ["reading them all", 1]]) { let o = `  ${label}:`; for (const k of K) { const me = "horangi pyobeom haetae".split(" ")[K.indexOf(k)], him = "horangi pyobeom haetae".split(" ")[K.indexOf(counterpick[k])]; let w = 0; for (let i = 0; i < 300; i++) w += duel(me, him, 45, 45, smart, greedy, { listen }).win; o += `  ${spirits[me].ko} ${(w / 3).toFixed(0)}%`; } console.log(o); }
}
